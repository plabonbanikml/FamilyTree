import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";
import { createFamilyNotifications } from "@/features/notifications/server";

function serializeAlert(alert) {
  return {
    id: alert.id,
    spaceId: alert.spaceId,
    authorId: alert.authorId,
    authorName: alert.author?.displayName || "Family member",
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

export async function GET() {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    if (!spaceIds.length) return { alerts: [], currentUserId: userId };

    const alerts = await db.emergencyAlert.findMany({
      where: { spaceId: { in: spaceIds } },
      orderBy: [{ lifecycle: "asc" }, { urgencyScore: "desc" }, { createdAt: "desc" }],
      include: {
        author: { select: { id: true, displayName: true } },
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

    return { currentUserId: userId, alerts: visible.map(serializeAlert) };
  });
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    if (!spaceIds.length) throw new HttpError("noSpace", 400);

    const body = await readJson(request, 12_000);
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
          author: { select: { id: true, displayName: true } },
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

    return { alert: serializeAlert(created) };
  });
}
