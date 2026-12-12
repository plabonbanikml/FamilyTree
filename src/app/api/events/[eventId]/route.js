import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";

export async function PATCH(request, context) {
  return protectedJson(async (userId) => {
    const { eventId } = await context.params;
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    const existing = await db.familyEvent.findFirst({
      where: { id: eventId, spaceId: { in: spaceIds } },
      include: { guests: true, polls: true },
    });
    if (!existing) throw new HttpError("notFound", 404);

    const body = await readJson(request, 25_000);
    const user = await db.user.findUnique({ where: { id: userId }, select: { displayName: true } });
    const actorName = user?.displayName || "Family member";

    if (body.action === "rsvp") {
      const rsvp = ["going", "maybe", "notGoing", "awaiting"].includes(body.rsvp) ? body.rsvp : "going";
      const existingGuest = existing.guests.find((g) => g.userId === userId);
      if (existingGuest) {
        await db.eventGuest.update({ where: { id: existingGuest.id }, data: { rsvp } });
      } else {
        await db.eventGuest.create({
          data: { eventId, userId, guestName: actorName, rsvp, partySize: 1 },
        });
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
    } else if (body.action === "votePoll") {
      const poll = existing.polls.find((p) => p.id === body.pollId);
      if (!poll || poll.closed) throw new HttpError("invalidTransition", 409);
      const voterIds = Array.isArray(poll.voterIdsJson) ? [...poll.voterIdsJson] : [];
      if (!voterIds.includes(userId)) {
        const options = (Array.isArray(poll.optionsJson) ? poll.optionsJson : []).map((opt) =>
          opt.id === body.optionId ? { ...opt, votes: [...(opt.votes || []), userId] } : opt,
        );
        voterIds.push(userId);
        await db.eventPoll.update({
          where: { id: poll.id },
          data: { optionsJson: options, voterIdsJson: voterIds },
        });
      }
    } else if (body.action === "addPoll") {
      const question = String(body.question || "").trim();
      const options = Array.isArray(body.options) ? body.options.filter(Boolean) : [];
      if (!question || options.length < 2) throw new HttpError("invalidInput", 400);
      await db.eventPoll.create({
        data: {
          eventId,
          question: question.slice(0, 240),
          optionsJson: options.map((label, idx) => ({ id: `opt-${Date.now()}-${idx}`, label: String(label).trim(), votes: [] })),
          voterIdsJson: [],
          closed: false,
        },
      });
    } else if (body.action === "updateBudget") {
      const budget = Math.max(0, Math.round(Number(body.budget || 0)));
      await db.familyEvent.update({ where: { id: eventId }, data: { budget } });
    } else if (body.action === "addPhoto") {
      const src = String(body.src || "").trim();
      const name = String(body.name || "photo").slice(0, 120);
      if (!src) throw new HttpError("invalidInput", 400);
      const currentPhotos = Array.isArray(existing.photosJson) ? existing.photosJson : [];
      await db.familyEvent.update({
        where: { id: eventId },
        data: { photosJson: [...currentPhotos, { src, name }] },
      });
    } else {
      const patch = {};
      if (body.name) patch.name = String(body.name).trim().slice(0, 120);
      if (body.description !== undefined) patch.description = String(body.description || "").trim() || null;
      if (body.location !== undefined) patch.location = String(body.location || "").trim().slice(0, 200) || null;
      if (body.category) patch.category = String(body.category).slice(0, 32);
      if (body.start) patch.startAt = new Date(body.start);
      if (body.end) patch.endAt = new Date(body.end);
      if (Object.keys(patch).length) {
        await db.familyEvent.update({ where: { id: eventId }, data: patch });
      }
    }

    return { ok: true };
  });
}

export async function DELETE(_request, context) {
  return protectedJson(async (userId) => {
    const { eventId } = await context.params;
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    const deleted = await db.familyEvent.deleteMany({
      where: { id: eventId, spaceId: { in: spaceIds } },
    });
    if (deleted.count === 0) throw new HttpError("notFound", 404);
    return { deleted: true };
  });
}
