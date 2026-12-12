import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";

export async function PATCH(request, context) {
  return protectedJson(async (userId) => {
    const { taskId } = await context.params;
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);

    const existing = await db.careTask.findFirst({
      where: { id: taskId, spaceId: { in: spaceIds } },
    });
    if (!existing) throw new HttpError("notFound", 404);

    const body = await readJson(request, 8_000);
    const action = String(body.action || "update");

    if (action === "recordOccurrence") {
      const date = String(body.date || "").slice(0, 20);
      const time = String(body.time || "").slice(0, 10);
      const status = String(body.status || "");
      if (!date || !time || !["completed", "snoozed", "skipped", "unconfirmed"].includes(status)) {
        throw new HttpError("invalidInput", 400);
      }
      const occurrence = await db.careOccurrence.upsert({
        where: { taskId_date_time: { taskId, date, time } },
        create: { taskId, date, time, status, actorUserId: userId },
        update: { status, actorUserId: userId, confirmedAt: new Date() },
      });
      return { ok: true, occurrence };
    }

    if (action === "cancel") {
      await db.careTask.update({ where: { id: taskId }, data: { cancelled: true } });
      return { ok: true, cancelled: true };
    }

    if (action === "flagReview") {
      const updated = await db.careTask.update({
        where: { id: taskId },
        data: { reviewRequired: body.reviewRequired !== undefined ? Boolean(body.reviewRequired) : true },
      });
      return { ok: true, reviewRequired: updated.reviewRequired };
    }

    const updated = await db.careTask.update({
      where: { id: taskId },
      data: {
        title: body.title ? String(body.title).slice(0, 160) : existing.title,
        category: body.category ? String(body.category).slice(0, 32) : existing.category,
        instructions: body.instructions !== undefined ? String(body.instructions) : existing.instructions,
        startDate: body.startDate ? String(body.startDate).slice(0, 20) : existing.startDate,
        endDate: body.endDate ? String(body.endDate).slice(0, 20) : existing.endDate,
        timesJson: Array.isArray(body.times) && body.times.length ? body.times : existing.timesJson,
        recurrence: body.recurrence ? String(body.recurrence).slice(0, 20) : existing.recurrence,
        weekdaysJson: Array.isArray(body.weekdays) ? body.weekdays : existing.weekdaysJson,
        reminder: body.reminder ? String(body.reminder).slice(0, 20) : existing.reminder,
      },
    });

    return { ok: true, task: updated };
  });
}

export async function DELETE(_request, context) {
  return protectedJson(async (userId) => {
    const { taskId } = await context.params;
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);

    const existing = await db.careTask.findFirst({
      where: { id: taskId, spaceId: { in: spaceIds } },
    });
    if (!existing) throw new HttpError("notFound", 404);

    await db.careTask.delete({ where: { id: taskId } });
    return { ok: true };
  });
}
