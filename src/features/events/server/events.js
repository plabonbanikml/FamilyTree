import "server-only";
import { getPrisma } from "@/lib/prisma";
import { validateCoOrganizers } from "@/features/events/server/coOrganizers";
import { readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";
import { resolveVisibleUserAvatar } from "@/lib/avatarUrl";
import { EVENT_INCLUDE, serializeEvent } from "@/features/events/server/serialize";
import { canViewEvent } from "@/features/events/domain/visibility";

const AVATAR_USER_SELECT = {
  id: true,
  displayName: true,
  image: true,
  profile: { select: { visibleToFamily: true } },
  profileImages: {
    where: { kind: "avatar" },
    select: { kind: true, updatedAt: true },
  },
};

export async function listEventsOverview(userId) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);
  if (!spaceIds.length) return { events: [], members: [], currentUserId: userId };

  const [events, persons, linkedPeople, memberships] = await Promise.all([
    db.familyEvent.findMany({
      where: { spaceId: { in: spaceIds } },
      orderBy: { startAt: "asc" },
      take: 200,
      include: EVENT_INCLUDE,
    }),
    db.person.findMany({
      where: { spaceId: { in: spaceIds }, status: "PUBLISHED" },
      select: {
        id: true,
        spaceId: true,
        name: true,
        gender: true,
        birthYear: true,
        deathYear: true,
        linkedUserId: true,
        linkedUser: { select: AVATAR_USER_SELECT },
        visibility: true,
      },
      orderBy: { name: "asc" },
    }),
    db.person.findMany({
      where: { spaceId: { in: spaceIds }, linkedUserId: userId },
      select: { id: true },
    }),
    db.membership.findMany({
      where: { spaceId: { in: spaceIds }, userId, status: "ACTIVE" },
      select: { spaceId: true, role: true },
    }),
  ]);
  const adminSpaceIds = new Set(
    memberships
      .filter((m) => ["OWNER", "ADMIN"].includes(m.role))
      .map((m) => m.spaceId)
  );
  const visiblePersons = persons.filter(
    (p) =>
      p.visibility !== "RESTRICTED" ||
      adminSpaceIds.has(p.spaceId) ||
      p.linkedUserId === userId
  );
  const linkedPersonIds = new Set(linkedPeople.map((person) => person.id));
  const visibleEvents = events.filter((event) => canViewEvent(event, userId, linkedPersonIds));

  return {
    currentUserId: userId,
    spaceId: spaceIds[0],
    events: visibleEvents.map(serializeEvent),
    members: visiblePersons.map((p) => ({
      id: p.id,
      userId: p.linkedUserId,
      name: p.name,
      gender: p.gender,
      birthYear: p.birthYear,
      deathYear: p.deathYear,
      avatar: resolveVisibleUserAvatar(p.linkedUser, userId),
      initials: p.name
        .trim()
        .split(/\s+/)
        .map((s) => s[0])
        .slice(0, 2)
        .join("")
        .toUpperCase(),
    })),
  };
}

export async function createEvent(userId, request) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);
  if (!spaceIds.length) throw new HttpError("noSpace", 400);

  const body = await readJson(request, 2_000_000);
  const name = String(body.name || "").trim();
  if (!name || name.length > 120) throw new HttpError("invalidInput", 400);

  const startAt = new Date(body.start);
  const endAt = new Date(body.end);
  if (
    Number.isNaN(startAt.getTime()) ||
    Number.isNaN(endAt.getTime()) ||
    endAt < startAt
  ) {
    throw new HttpError("invalidDateRange", 400);
  }

  const spaceId =
    body.spaceId && spaceIds.includes(body.spaceId) ? body.spaceId : spaceIds[0];
  const guestInputs = Array.isArray(body.guests) ? body.guests : [];
  const personIds = guestInputs.map((g) => g.personId).filter(Boolean);
  const userIds = guestInputs.map((g) => g.userId).filter(Boolean);
  if (personIds.length) {
    const validPersonCount = await db.person.count({
      where: { id: { in: personIds }, spaceId, status: "PUBLISHED" },
    });
    if (validPersonCount !== new Set(personIds).size) {
      throw new HttpError("invalidGuest", 400);
    }
  }
  if (userIds.length) {
    const validUserCount = await db.membership.count({
      where: { spaceId, userId: { in: userIds }, status: "ACTIVE" },
    });
    if (validUserCount !== new Set(userIds).size) {
      throw new HttpError("invalidGuest", 400);
    }
  }

  const coOrganizers = await validateCoOrganizers(
    db, spaceId, userId, body.coOrganizers || []
  );

  const created = await db.familyEvent.create({
    data: {
      spaceId,
      organizerId: userId,
      name,
      category: String(body.category || "gathering").slice(0, 32),
      mode: body.mode === "planned" ? "planned" : "simple",
      description: String(body.description || "").trim() || null,
      startAt,
      endAt,
      location: String(body.location || "").trim().slice(0, 200) || null,
      allDay: Boolean(body.allDay),
      visibility: body.visibility === "invited" ? "invited" : "family",
      reminder: String(body.reminder || "1day").slice(0, 24),
      recurrence: String(body.recurrence || "none").slice(0, 24),
      budget: Number.isFinite(Number(body.budget))
        ? Math.max(0, Math.round(Number(body.budget)))
        : 0,
      coverUrl: body.cover ? String(body.cover) : null,
      photosJson: Array.isArray(body.photos) ? body.photos : [],
      agendaJson: Array.isArray(body.agenda) ? body.agenda : [],
      announcementsJson: Array.isArray(body.announcements) ? body.announcements : [],
      coOrganizersJson: coOrganizers,
      guests: {
        create: guestInputs.map((g) => ({
          personId: g.personId || null,
          userId: g.userId || null,
          guestName: String(g.name || g.guestName || "Guest").slice(0, 120),
          rsvp: String(g.rsvp || "awaiting").slice(0, 16),
          partySize: Number(g.partySize) > 0 ? Number(g.partySize) : 1,
        })),
      },
    },
    include: EVENT_INCLUDE,
  });

  return { event: serializeEvent(created) };
}

export async function duplicateEvent(userId, eventId) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);

  const existing = await db.familyEvent.findFirst({
    where: { id: eventId, spaceId: { in: spaceIds } },
  });
  if (!existing) throw new HttpError("notFound", 404);
  if (
    existing.organizerId !== userId &&
    !(
      Array.isArray(existing.coOrganizersJson) &&
      existing.coOrganizersJson.includes(userId)
    )
  ) {
    throw new HttpError("forbidden", 403);
  }

  const weekMs = 7 * 86400000;
  const copy = await db.familyEvent.create({
    data: {
      spaceId: existing.spaceId,
      organizerId: userId,
      name: `${existing.name} (copy)`.slice(0, 120),
      category: existing.category,
      mode: existing.mode,
      description: existing.description,
      startAt: new Date(existing.startAt.getTime() + weekMs),
      endAt: new Date(existing.endAt.getTime() + weekMs),
      location: existing.location,
      allDay: existing.allDay,
      visibility: existing.visibility,
      reminder: existing.reminder,
      recurrence: existing.recurrence,
      budget: existing.budget,
      coverUrl: existing.coverUrl,
      agendaJson: existing.agendaJson || [],
      announcementsJson: [],
      coOrganizersJson: [],
    },
    include: EVENT_INCLUDE,
  });

  return {
    event: serializeEvent(copy),
    eventId: copy.id,
    name: copy.name,
    start: copy.startAt.toISOString(),
  };
}
