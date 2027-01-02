import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";
import { resolveVisibleUserAvatar } from "@/lib/avatarUrl";
import { createFamilyNotifications } from "@/features/notifications/server";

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

export function serializeAlert(alert, viewerId = null) {
  return {
    id: alert.id,
    spaceId: alert.spaceId,
    authorId: alert.authorId,
    authorName: alert.author?.displayName || "Family member",
    authorAvatar: resolveVisibleUserAvatar(alert.author, viewerId),
    affectedMemberName: alert.affectedMemberName || "",
    title: alert.title,
    category: alert.category,
    priority: alert.priority,
    lifecycle: alert.lifecycle,
    visibility: alert.visibility,
    urgencyScore: alert.urgencyScore,
    description: alert.description,
    resolutionSummary: alert.resolutionSummary || "",
    location: alert.location || "",
    bloodGroup: alert.bloodGroup || "",
    contactPhone: alert.contactPhone || "",
    coordinators: Array.isArray(alert.coordinatorsJson) ? alert.coordinatorsJson : [alert.authorId],
    createdAt: alert.createdAt.toISOString(),
    updatedAt: alert.updatedAt.toISOString(),
    tasks: (alert.tasks || []).map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      volunteerId: t.volunteerId,
      volunteerName: t.volunteerName || "",
    })),
    slots: (alert.slots || []).map((s) => ({
      id: s.id,
      title: s.title,
      start: s.startAt.toISOString(),
      end: s.endAt.toISOString(),
      location: s.location || "",
      instructions: s.instructions || "",
      capacity: s.capacity,
      status: s.status,
      volunteers: Array.isArray(s.volunteersJson) ? s.volunteersJson : [],
    })),
    updates: (alert.updates || []).map((u) => ({
      id: u.id,
      authorId: u.authorId,
      authorName: u.author?.displayName || "Family member",
      text: u.text,
      time: u.createdAt.toISOString(),
    })),
    comments: (alert.comments || []).map((c) => ({
      id: c.id,
      authorId: c.authorId,
      authorName: c.author?.displayName || "Family member",
      text: c.text,
      time: c.createdAt.toISOString(),
    })),
    assignmentRequests: (alert.assignmentRequests || []).map((r) => ({
      id: r.id,
      itemId: r.itemId,
      kind: r.kind,
      targetName: r.targetName,
      status: r.status,
    })),
  };
}

export async function listEmergencyAlerts(userId) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);
  if (!spaceIds.length) return { alerts: [], currentUserId: userId };

  const alerts = await db.emergencyAlert.findMany({
    where: { spaceId: { in: spaceIds } },
    orderBy: [{ lifecycle: "asc" }, { urgencyScore: "desc" }, { createdAt: "desc" }],
    include: {
      author: { select: AVATAR_USER_SELECT },
      tasks: { orderBy: { createdAt: "asc" } },
      slots: { orderBy: { startAt: "asc" } },
      updates: {
        orderBy: { createdAt: "desc" },
        include: { author: { select: { id: true, displayName: true } } },
      },
      comments: {
        orderBy: { createdAt: "asc" },
        include: { author: { select: { id: true, displayName: true } } },
      },
      assignmentRequests: { orderBy: { createdAt: "desc" } },
    },
  });
  const visible = alerts.filter(
    (alert) =>
      alert.visibility !== "selected" ||
      alert.authorId === userId ||
      (Array.isArray(alert.coordinatorsJson) &&
        alert.coordinatorsJson.includes(userId))
  );

  return { currentUserId: userId, alerts: visible.map((alert) => serializeAlert(alert, userId)) };
}

export async function createEmergencyAlert(userId, body) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);
  if (!spaceIds.length) throw new HttpError("noSpace", 400);

  const title = String(body.title || "").trim();
  const description = String(body.description || "").trim();
  if (!title || !description) throw new HttpError("invalidInput", 400);

  const tasksInput = Array.isArray(body.tasks) ? body.tasks.filter(Boolean) : [];
  const visibility = body.visibility === "selected" ? "selected" : "family";
  const created = await db.$transaction(async (tx) => {
    const alert = await tx.emergencyAlert.create({
      data: {
        spaceId: spaceIds[0],
        authorId: userId,
        affectedMemberName: body.affectedMemberName
          ? String(body.affectedMemberName).trim().slice(0, 120)
          : null,
        title: title.slice(0, 180),
        category: String(body.category || "hospital").slice(0, 32),
        priority: String(body.priority || "urgent").slice(0, 16),
        lifecycle: "active",
        visibility,
        urgencyScore:
          body.priority === "critical" ? 20 : body.priority === "urgent" ? 15 : 10,
        description,
        location: String(body.location || "").trim().slice(0, 200) || null,
        bloodGroup: String(body.bloodGroup || "").trim().slice(0, 12) || null,
        contactPhone: String(body.contactPhone || "").trim().slice(0, 40) || null,
        coordinatorsJson: [userId],
        tasks: {
          create: tasksInput.map((taskTitle) => ({
            title: String(taskTitle).trim().slice(0, 160),
            status: "open",
          })),
        },
      },
      include: {
        author: { select: AVATAR_USER_SELECT },
        tasks: true,
        slots: true,
        updates: { include: { author: { select: { id: true, displayName: true } } } },
        comments: { include: { author: { select: { id: true, displayName: true } } } },
        assignmentRequests: true,
      },
    });
    if (visibility === "family") {
      const members = await tx.membership.findMany({
        where: { spaceId: spaceIds[0], status: "ACTIVE", userId: { not: userId } },
        select: { userId: true },
      });
      if (members.length) {
        await createFamilyNotifications(tx, {
          recipientIds: members.map((m) => m.userId),
          spaceId: spaceIds[0],
          kind: "EMERGENCY_ALERT_CREATED",
          subjectId: alert.id,
          actionRequired: true,
        });
      }
    }
    return alert;
  });

  return { alert: serializeAlert(created, userId) };
}

export async function updateEmergencyAlert(userId, alertId, body) {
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
  if (existing.visibility === "selected" && !isCoordinator) {
    throw new HttpError("forbidden", 403);
  }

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
}
