import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";

export async function PATCH(request, context) {
  return protectedJson(async (userId) => {
    const { alertId } = await context.params;
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    const existing = await db.emergencyAlert.findFirst({
      where: { id: alertId, spaceId: { in: spaceIds } },
      include: { slots: true },
    });
    if (!existing) throw new HttpError("notFound", 404);
    const coordinators = Array.isArray(existing.coordinatorsJson)
      ? existing.coordinatorsJson
      : [existing.authorId];
    const isCoordinator =
      existing.authorId === userId || coordinators.includes(userId);
    if (
      existing.visibility === "selected" &&
      !isCoordinator
    ) {
      throw new HttpError("forbidden", 403);
    }

    const body = await readJson(request, 12_000);
    const user = await db.user.findUnique({ where: { id: userId }, select: { displayName: true } });
    const actorName = user?.displayName || "Family member";

    if (body.action === "claimTask") {
      await db.emergencyTask.updateMany({
        where: { id: String(body.taskId || ""), alertId, status: "open" },
        data: { status: "claimed", volunteerId: userId, volunteerName: actorName },
      });
    } else if (body.action === "completeTask") {
      const task = await db.emergencyTask.findFirst({
        where: { id: String(body.taskId || ""), alertId },
        select: { volunteerId: true },
      });
      if (!task || (!isCoordinator && task.volunteerId !== userId)) {
        throw new HttpError("forbidden", 403);
      }
      await db.emergencyTask.updateMany({
        where: { id: String(body.taskId || ""), alertId },
        data: { status: "done", volunteerId: userId, volunteerName: actorName },
      });
    } else if (body.action === "addTask") {
      if (!isCoordinator) throw new HttpError("forbidden", 403);
      const title = String(body.title || "").trim();
      if (!title) throw new HttpError("invalidInput", 400);
      await db.emergencyTask.create({
        data: { alertId, title: title.slice(0, 160), status: "open" },
      });
    } else if (body.action === "createSlot") {
      if (!isCoordinator) throw new HttpError("forbidden", 403);
      const title = String(body.title || "").trim();
      const startAt = new Date(body.start);
      const endAt = new Date(body.end);
      if (!title || Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()) || endAt <= startAt) {
        throw new HttpError("invalidInput", 400);
      }
      await db.emergencySlot.create({
        data: {
          alertId,
          title: title.slice(0, 160),
          startAt,
          endAt,
          location: body.location ? String(body.location).slice(0, 200) : existing.location,
          instructions: body.instructions ? String(body.instructions) : null,
          capacity: Math.max(1, Math.min(20, Number(body.capacity || 1))),
          status: "open",
          volunteersJson: [],
        },
      });
    } else if (body.action === "joinSlot") {
      await db.$transaction(async (tx) => {
        const slot = await tx.emergencySlot.findFirst({
          where: { id: String(body.slotId || ""), alertId },
        });
        if (!slot) throw new HttpError("notFound", 404);
        const volunteers = Array.isArray(slot.volunteersJson)
          ? [...slot.volunteersJson]
          : [];
        if (volunteers.some((v) => v.userId === userId)) return;
        if (volunteers.length >= slot.capacity) {
          throw new HttpError("slotFull", 409);
        }
        volunteers.push({
          userId,
          name: actorName,
          status: "accepted",
          duty: "assigned",
        });
        await tx.emergencySlot.update({
          where: { id: slot.id },
          data: { volunteersJson: volunteers },
        });
      }, { isolationLevel: "Serializable" });
    } else if (body.action === "addUpdate") {
      const text = String(body.text || "").trim();
      if (!text) throw new HttpError("invalidInput", 400);
      await db.emergencyUpdate.create({ data: { alertId, authorId: userId, text } });
    } else if (body.action === "addComment") {
      const text = String(body.text || "").trim();
      if (!text) throw new HttpError("invalidInput", 400);
      await db.emergencyComment.create({ data: { alertId, authorId: userId, text } });
    } else if (body.action === "editComment") {
      const text = String(body.text || "").trim();
      if (!body.commentId || !text) throw new HttpError("invalidInput", 400);
      await db.emergencyComment.updateMany({
        where: { id: String(body.commentId), alertId, authorId: userId },
        data: { text },
      });
    } else if (body.action === "deleteComment") {
      if (!body.commentId) throw new HttpError("invalidInput", 400);
      await db.emergencyComment.deleteMany({
        where: { id: String(body.commentId), alertId, authorId: userId },
      });
    } else if (body.action === "requestAssignment") {
      const targetName = String(body.targetName || "").trim();
      if (!body.itemId || !targetName) throw new HttpError("invalidInput", 400);
      await db.emergencyAssignmentRequest.create({
        data: {
          alertId,
          itemId: String(body.itemId).slice(0, 36),
          kind: body.kind === "slot" ? "slot" : "task",
          targetName: targetName.slice(0, 120),
          status: "pending",
        },
      });
    } else if (body.action === "addCoordinator") {
      if (!isCoordinator) throw new HttpError("forbidden", 403);
      const coordId = String(body.coordinatorId || "").trim();
      if (!coordId) throw new HttpError("invalidInput", 400);
      if (!(await db.membership.findFirst({
        where: { spaceId: existing.spaceId, userId: coordId, status: "ACTIVE" },
        select: { id: true },
      }))) {
        throw new HttpError("invalidCoordinator", 400);
      }
      const current = Array.isArray(existing.coordinatorsJson) ? existing.coordinatorsJson : [existing.authorId];
      if (!current.includes(coordId)) {
        await db.emergencyAlert.update({
          where: { id: alertId },
          data: { coordinatorsJson: [...current, coordId] },
        });
      }
    } else if (body.action === "boostUrgency") {
      if (!isCoordinator) throw new HttpError("forbidden", 403);
      const delta = Number(body.delta) < 0 ? -1 : 1;
      await db.emergencyAlert.update({
        where: { id: alertId },
        data: { urgencyScore: Math.max(0, existing.urgencyScore + delta) },
      });
    } else if (body.action === "resolve" || body.action === "reopen" || body.action === "cancel") {
      if (!isCoordinator) throw new HttpError("forbidden", 403);
      await db.emergencyAlert.update({
        where: { id: alertId },
        data: {
          lifecycle: body.action === "resolve" ? "resolved" : body.action === "cancel" ? "cancelled" : "active",
          resolutionSummary: body.resolutionSummary ? String(body.resolutionSummary).trim() : existing.resolutionSummary,
        },
      });
    }

    return { ok: true };
  });
}
