import "server-only";
import { getPrisma } from "@/lib/prisma";
import { readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";
import { EVENT_INCLUDE, serializeEvent } from "@/features/events/server/serialize";
import { canViewEvent, isEventManager } from "@/features/events/domain/visibility";
import { validateCoOrganizers } from "@/features/events/server/coOrganizers";

const MAX_POLL_VOTE_RETRIES = 6;

function isSerializableRetryError(error) {
  if (error?.code === "P2034") return true;
  const driverCode = Number(error?.meta?.driverAdapterError?.cause?.errno ?? error?.meta?.code);
  return driverCode === 1213 || driverCode === 1205;
}

async function getLinkedGuestPersonIds(db, event, userId) {
  const personIds = event.guests.map((guest) => guest.personId).filter(Boolean);
  if (!personIds.length) return new Set();
  const linked = await db.person.findMany({
    where: { id: { in: personIds }, spaceId: event.spaceId, linkedUserId: userId },
    select: { id: true },
  });
  return new Set(linked.map((person) => person.id));
}

export async function updateEvent(userId, eventId, request) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);
  const existing = await db.familyEvent.findFirst({
    where: { id: eventId, spaceId: { in: spaceIds } },
    include: { guests: true, polls: true },
  });
  if (!existing) throw new HttpError("notFound", 404);
  const linkedPersonIds = await getLinkedGuestPersonIds(db, existing, userId);
  if (!canViewEvent(existing, userId, linkedPersonIds)) {
    throw new HttpError("forbidden", 403);
  }

  const body = await readJson(request, 2_000_000);
  const managerAction = [
    "addTask",
    "toggleTask",
    "addAgendaItem",
    "addExpense",
    "addContribution",
    "closePoll",
    "addPoll",
    "addCoOrganizer",
    "updateBudget",
    "addPhoto",
  ].includes(body.action);
  if (
    managerAction &&
    !isEventManager(existing, userId)
  ) {
    throw new HttpError("forbidden", 403);
  }
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { displayName: true },
  });
  const actorName = user?.displayName || "Family member";

  if (body.action === "rsvp") {
    const rsvp = ["going", "maybe", "notGoing", "awaiting"].includes(body.rsvp)
      ? body.rsvp
      : "going";
    for (let attempt = 1; attempt <= MAX_POLL_VOTE_RETRIES; attempt++) {
      try {
        await db.$transaction(async (tx) => {
          const guests = await tx.eventGuest.findMany({
            where: { eventId, userId },
            orderBy: { updatedAt: "desc" },
          });
          if (guests[0]) {
            await tx.eventGuest.update({
              where: { id: guests[0].id },
              data: { rsvp, partySize: Number(body.partySize) > 0 ? Number(body.partySize) : guests[0].partySize },
            });
            if (guests.length > 1) {
              await tx.eventGuest.deleteMany({
                where: { eventId, userId, id: { not: guests[0].id } },
              });
            }
          } else {
            await tx.eventGuest.create({
              data: {
                eventId,
                userId,
                guestName: actorName,
                rsvp,
                partySize: Number(body.partySize) > 0 ? Number(body.partySize) : 1,
              },
            });
          }
        }, { isolationLevel: "Serializable" });
        break;
      } catch (error) {
        if (!(isSerializableRetryError(error) || error?.code === "P2002") || attempt === MAX_POLL_VOTE_RETRIES) {
          throw error;
        }
        const delayMs = 20 + Math.floor(Math.random() * 40) * attempt;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  } else if (body.action === "addTask") {
    const title = String(body.title || "").trim();
    if (!title) throw new HttpError("invalidInput", 400);
    await db.eventTask.create({
      data: {
        eventId,
        title: title.slice(0, 200),
        assigneeName: String(body.assignee || actorName).slice(0, 120),
        dueDate: body.due ? String(body.due).slice(0, 16) : null,
        priority: String(body.priority || "medium").slice(0, 16),
        done: false,
      },
    });
  } else if (body.action === "toggleTask") {
    await db.eventTask.updateMany({
      where: { id: String(body.taskId || ""), eventId },
      data: { done: Boolean(body.done) },
    });
  } else if (body.action === "addAgendaItem") {
    const title = String(body.title || "").trim();
    const time = String(body.time || "").trim();
    if (!title || !time) throw new HttpError("invalidInput", 400);
    const currentAgenda = Array.isArray(existing.agendaJson)
      ? existing.agendaJson
      : [];
    const nextAgenda = [
      ...currentAgenda,
      { id: `agenda-${Date.now()}`, time: time.slice(0, 10), title: title.slice(0, 200) },
    ].sort((a, b) => String(a.time || "").localeCompare(String(b.time || "")));
    await db.familyEvent.update({
      where: { id: eventId },
      data: { agendaJson: nextAgenda },
    });
  } else if (body.action === "addExpense") {
    const name = String(body.name || "").trim();
    const amount = Math.round(Number(body.amount || 0));
    if (!name || amount <= 0) throw new HttpError("invalidInput", 400);
    await db.eventExpense.create({
      data: {
        eventId,
        name: name.slice(0, 160),
        category: String(body.category || "other").slice(0, 32),
        amount,
        paidByName: actorName,
        status: "pending",
      },
    });
  } else if (body.action === "addContribution") {
    const amount = Math.round(Number(body.amount || 0));
    if (amount <= 0) throw new HttpError("invalidInput", 400);
    await db.eventContribution.create({
      data: { eventId, memberName: actorName, amount, status: "paid" },
    });
  } else if (body.action === "addComment") {
    const text = String(body.text || "").trim();
    if (!text) throw new HttpError("invalidInput", 400);
    await db.eventComment.create({
      data: { eventId, authorId: userId, text },
    });
  } else if (body.action === "editComment") {
    const commentId = String(body.commentId || "").trim();
    const text = String(body.text || "").trim();
    if (!commentId || !text) throw new HttpError("invalidInput", 400);
    await db.eventComment.updateMany({
      where: { id: commentId, eventId, authorId: userId },
      data: { text },
    });
  } else if (body.action === "deleteComment") {
    const commentId = String(body.commentId || "").trim();
    if (!commentId) throw new HttpError("invalidInput", 400);
    await db.eventComment.deleteMany({
      where: { id: commentId, eventId, authorId: userId },
    });
  } else if (body.action === "votePoll") {
    for (let attempt = 1; attempt <= MAX_POLL_VOTE_RETRIES; attempt++) {
      try {
        await db.$transaction(async (tx) => {
          const poll = await tx.eventPoll.findFirst({
            where: { id: String(body.pollId || ""), eventId },
          });
          if (!poll || poll.closed) throw new HttpError("invalidTransition", 409);
          const voterIds = Array.isArray(poll.voterIdsJson)
            ? [...poll.voterIdsJson]
            : [];
          if (!voterIds.includes(userId)) {
            const options = (Array.isArray(poll.optionsJson) ? poll.optionsJson : []).map(
              (opt) =>
                opt.id === body.optionId
                  ? {
                      ...opt,
                      votes: [
                        ...((opt.votes || []).filter((id) => id !== userId)),
                        userId,
                      ],
                    }
                  : {
                      ...opt,
                      votes: (opt.votes || []).filter((id) => id !== userId),
                    }
            );
            voterIds.push(userId);
            await tx.eventPoll.update({
              where: { id: poll.id },
              data: { optionsJson: options, voterIdsJson: voterIds },
            });
          }
        }, { isolationLevel: "Serializable" });
        break;
      } catch (error) {
        if (!isSerializableRetryError(error) || attempt === MAX_POLL_VOTE_RETRIES) {
          throw error;
        }
        const delayMs = 20 + Math.floor(Math.random() * 40) * attempt;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  } else if (body.action === "closePoll") {
    const pollId = String(body.pollId || "").trim();
    if (!pollId) throw new HttpError("invalidInput", 400);
    await db.eventPoll.updateMany({
      where: { id: pollId, eventId },
      data: { closed: true },
    });
  } else if (body.action === "addPoll") {
    const question = String(body.question || "").trim();
    const options = Array.isArray(body.options)
      ? body.options.filter(Boolean)
      : [];
    if (!question || options.length < 2) throw new HttpError("invalidInput", 400);
    await db.eventPoll.create({
      data: {
        eventId,
        question: question.slice(0, 240),
        optionsJson: options.map((label, idx) => ({
          id: `opt-${Date.now()}-${idx}`,
          label: String(label).trim(),
          votes: [],
        })),
        voterIdsJson: [],
        closed: false,
      },
    });
  } else if (body.action === "addCoOrganizer") {
    const coOrgId = String(body.coOrganizerId || "").trim();
    if (!coOrgId) throw new HttpError("invalidInput", 400);
    if (
      coOrgId === existing.organizerId ||
      !(await db.membership.findFirst({
        where: { spaceId: existing.spaceId, userId: coOrgId, status: "ACTIVE" },
        select: { id: true },
      }))
    ) {
      throw new HttpError("invalidCoOrganizer", 400);
    }
    const current = Array.isArray(existing.coOrganizersJson)
      ? existing.coOrganizersJson
      : [];
    if (!current.includes(coOrgId)) {
      await db.familyEvent.update({
        where: { id: eventId },
        data: { coOrganizersJson: [...current, coOrgId] },
      });
    }
  } else if (body.action === "updateBudget") {
    const budget = Math.max(0, Math.round(Number(body.budget || 0)));
    await db.familyEvent.update({ where: { id: eventId }, data: { budget } });
  } else if (body.action === "addPhoto") {
    const incoming = Array.isArray(body.photos)
      ? body.photos.filter((p) => p?.src)
      : body.src
        ? [{ src: String(body.src).trim(), name: String(body.name || "photo").slice(0, 120) }]
        : [];
    if (!incoming.length) throw new HttpError("invalidInput", 400);
    const currentPhotos = Array.isArray(existing.photosJson)
      ? existing.photosJson
      : [];
    await db.familyEvent.update({
      where: { id: eventId },
      data: { photosJson: [...currentPhotos, ...incoming] },
    });
  } else {
    if (!isEventManager(existing, userId)) {
      throw new HttpError("forbidden", 403);
    }
    const patch = {};
    if (body.name) patch.name = String(body.name).trim().slice(0, 120);
    if (body.description !== undefined) {
      patch.description = String(body.description || "").trim() || null;
    }
    if (body.location !== undefined) {
      patch.location = String(body.location || "").trim().slice(0, 200) || null;
    }
    if (body.category) patch.category = String(body.category).slice(0, 32);
    if (body.mode === "planned" || body.mode === "simple") patch.mode = body.mode;
    if (body.allDay !== undefined) patch.allDay = Boolean(body.allDay);
    if (body.visibility === "invited" || body.visibility === "family") {
      patch.visibility = body.visibility;
    }
    if (body.reminder) patch.reminder = String(body.reminder).slice(0, 24);
    if (body.recurrence) patch.recurrence = String(body.recurrence).slice(0, 24);
    if (body.cover !== undefined) {
      patch.coverUrl = body.cover ? String(body.cover) : null;
    }
    if (Array.isArray(body.coOrganizers)) {
      patch.coOrganizersJson = await validateCoOrganizers(
        db, existing.spaceId, existing.organizerId, body.coOrganizers
      );
    }
    if (body.start) {
      const startAt = new Date(body.start);
      if (Number.isNaN(startAt.getTime())) throw new HttpError("invalidDateRange", 400);
      patch.startAt = startAt;
    }
    if (body.end) {
      const endAt = new Date(body.end);
      if (Number.isNaN(endAt.getTime())) throw new HttpError("invalidDateRange", 400);
      patch.endAt = endAt;
    }
    if (Object.keys(patch).length) {
      await db.familyEvent.update({ where: { id: eventId }, data: patch });
    }
  }

  const refreshed = await db.familyEvent.findUnique({
    where: { id: eventId },
    include: EVENT_INCLUDE,
  });

  return { ok: true, event: refreshed ? serializeEvent(refreshed) : null };
}

export async function deleteEvent(userId, eventId) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);
  const event = await db.familyEvent.findFirst({
    where: { id: eventId, spaceId: { in: spaceIds } },
  });
  if (
    !event ||
    !isEventManager(event, userId)
  ) {
    throw new HttpError("notFound", 404);
  }
  const deleted = await db.familyEvent.deleteMany({
    where: { id: eventId, spaceId: { in: spaceIds } },
  });
  if (deleted.count === 0) throw new HttpError("notFound", 404);
  return { deleted: true };
}
