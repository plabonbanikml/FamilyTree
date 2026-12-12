import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";

function serializeEvent(ev) {
  return {
    id: ev.id,
    spaceId: ev.spaceId,
    name: ev.name,
    category: ev.category,
    mode: ev.mode,
    description: ev.description || "",
    start: ev.startAt.toISOString().slice(0, 16),
    end: ev.endAt.toISOString().slice(0, 16),
    location: ev.location || "",
    allDay: ev.allDay,
    visibility: ev.visibility,
    reminder: ev.reminder,
    recurrence: ev.recurrence,
    budget: ev.budget,
    cover: ev.coverUrl || null,
    photos: Array.isArray(ev.photosJson) ? ev.photosJson : [],
    organizerId: ev.organizerId,
    organizerName: ev.organizer?.displayName || "Family member",
    agenda: Array.isArray(ev.agendaJson) ? ev.agendaJson : [],
    announcements: Array.isArray(ev.announcementsJson) ? ev.announcementsJson : [],
    guests: (ev.guests || []).map((g) => ({
      id: g.id,
      personId: g.personId,
      userId: g.userId,
      name: g.guestName,
      rsvp: g.rsvp,
      partySize: g.partySize,
    })),
    tasks: (ev.tasks || []).map((task) => ({
      id: task.id,
      title: task.title,
      assignee: task.assigneeName,
      due: task.dueDate || "",
      priority: task.priority,
      done: task.done,
    })),
    expenses: (ev.expenses || []).map((ex) => ({
      id: ex.id,
      name: ex.name,
      category: ex.category,
      amount: ex.amount,
      paidBy: ex.paidByName,
      status: ex.status,
    })),
    contributions: (ev.contributions || []).map((c) => ({
      id: c.id,
      memberName: c.memberName,
      amount: c.amount,
      status: c.status,
    })),
    polls: (ev.polls || []).map((p) => ({
      id: p.id,
      question: p.question,
      options: Array.isArray(p.optionsJson) ? p.optionsJson : [],
      voterIds: Array.isArray(p.voterIdsJson) ? p.voterIdsJson : [],
      closed: p.closed,
    })),
    comments: (ev.comments || []).map((c) => ({
      id: c.id,
      authorId: c.authorId,
      authorName: c.author?.displayName || "Family member",
      text: c.text,
      time: c.createdAt.toISOString(),
    })),
  };
}

export async function GET() {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    if (!spaceIds.length) return { events: [], members: [], currentUserId: userId };

    const [events, persons] = await Promise.all([
      db.familyEvent.findMany({
        where: { spaceId: { in: spaceIds } },
        orderBy: { startAt: "asc" },
        include: {
          organizer: { select: { id: true, displayName: true } },
          guests: true,
          tasks: { orderBy: { createdAt: "asc" } },
          expenses: { orderBy: { createdAt: "asc" } },
          contributions: { orderBy: { createdAt: "asc" } },
          polls: { orderBy: { createdAt: "asc" } },
          comments: {
            orderBy: { createdAt: "asc" },
            include: { author: { select: { id: true, displayName: true } } },
          },
        },
      }),
      db.person.findMany({
        where: { spaceId: { in: spaceIds }, status: "PUBLISHED" },
        select: { id: true, name: true, gender: true, birthYear: true, deathYear: true, linkedUserId: true },
        orderBy: { name: "asc" },
      }),
    ]);

    return {
      currentUserId: userId,
      spaceId: spaceIds[0],
      events: events.map(serializeEvent),
      members: persons.map((p) => ({
        id: p.id,
        userId: p.linkedUserId,
        name: p.name,
        gender: p.gender,
        birthYear: p.birthYear,
        deathYear: p.deathYear,
        initials: p.name.trim().split(/\s+/).map((s) => s[0]).slice(0, 2).join("").toUpperCase(),
      })),
    };
  });
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    if (!spaceIds.length) throw new HttpError("noSpace", 400);

    const body = await readJson(request, 25_000);
    const name = String(body.name || "").trim();
    if (!name || name.length > 120) throw new HttpError("invalidInput", 400);

    const startAt = new Date(body.start);
    const endAt = new Date(body.end);
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()) || endAt < startAt) {
      throw new HttpError("invalidDateRange", 400);
    }

    const spaceId = body.spaceId && spaceIds.includes(body.spaceId) ? body.spaceId : spaceIds[0];
    const guestInputs = Array.isArray(body.guests) ? body.guests : [];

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
        budget: Number.isFinite(Number(body.budget)) ? Math.max(0, Math.round(Number(body.budget))) : 0,
        coverUrl: body.cover ? String(body.cover) : null,
        photosJson: Array.isArray(body.photos) ? body.photos : [],
        agendaJson: Array.isArray(body.agenda) ? body.agenda : [],
        announcementsJson: Array.isArray(body.announcements) ? body.announcements : [],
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
      include: {
        organizer: { select: { id: true, displayName: true } },
        guests: true,
        tasks: true,
        expenses: true,
        contributions: true,
        polls: true,
        comments: { include: { author: { select: { id: true, displayName: true } } } },
      },
    });

    return { event: serializeEvent(created) };
  });
}
