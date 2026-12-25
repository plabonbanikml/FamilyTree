import "server-only";
import { getPrisma } from "@/lib/prisma";
import { getActiveSpaceIds } from "@/lib/activeSpaces";
import {
  buildCarePrescriptionReadWhere,
  buildCareTaskReadWhere,
} from "@/features/family-care/domain/readAccess";
import {
  canReadCarePrescription,
  canReadCareTask,
  hasCareGrant,
} from "@/features/family-care/utils/care";

export function serializeTask(task) {
  return {
    id: task.id,
    spaceId: task.spaceId,
    recipientPersonId: task.recipientPersonId,
    recipientName: task.recipientName,
    title: task.title,
    category: task.category,
    instructions: task.instructions || "",
    startDate: task.startDate,
    endDate: task.endDate,
    times: Array.isArray(task.timesJson) ? task.timesJson : ["09:00"],
    recurrence: task.recurrence,
    weekdays: Array.isArray(task.weekdaysJson) ? task.weekdaysJson : [],
    assignedToUserId: task.assignedToUserId,
    assignedToName: task.assignedTo?.displayName || null,
    reminder: task.reminder,
    prescriptionId: task.prescriptionId,
    reviewRequired: task.reviewRequired,
    cancelled: task.cancelled,
    occurrences: (task.occurrences || []).map((o) => ({
      id: o.id,
      date: o.date,
      time: o.time,
      status: o.status,
      actorUserId: o.actorUserId,
      actorName: o.actor?.displayName || null,
      confirmedAt: o.confirmedAt.toISOString(),
    })),
  };
}

export async function getAuthorizedCareContext(db, spaceIds, userId) {
  const [memberships, people, grants] = await Promise.all([
    db.membership.findMany({
      where: { spaceId: { in: spaceIds }, userId, status: "ACTIVE" },
      select: { spaceId: true, role: true },
    }),
    db.person.findMany({
      where: {
        spaceId: { in: spaceIds },
        linkedUserId: userId,
        status: "PUBLISHED",
      },
      select: { id: true, spaceId: true },
    }),
    db.careAccessGrant.findMany({
      where: {
        spaceId: { in: spaceIds },
        status: "accepted",
        caregiverId: userId,
      },
      select: {
        recipientPersonId: true,
        recipientName: true,
        spaceId: true,
        categoriesJson: true,
      },
    }),
  ]);
  const membershipBySpace = new Map(memberships.map((m) => [m.spaceId, m]));
  const recipientIds = new Set(people.map((p) => p.id));
  return {
    userId,
    membershipBySpace,
    recipientIds,
    acceptedGrants: grants,
  };
}

export function canManageCare(context, spaceId) {
  return ["OWNER", "ADMIN"].includes(context.membershipBySpace.get(spaceId)?.role);
}

export function hasAcceptedGrant(
  context,
  spaceId,
  recipientPersonId,
  recipientName,
  category
) {
  return hasCareGrant(context.acceptedGrants, {
    spaceId,
    recipientPersonId,
    recipientName,
    category,
  });
}

export async function listCareOverview(userId) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);
  if (!spaceIds.length) {
    return { currentUserId: userId, grants: [], tasks: [], prescriptions: [] };
  }
  const careContext = await getAuthorizedCareContext(db, spaceIds, userId);
  const managedSpaceIds = spaceIds.filter((spaceId) =>
    canManageCare(careContext, spaceId)
  );

  const [grants, tasks, prescriptions] = await Promise.all([
    db.careAccessGrant.findMany({
      where: {
        spaceId: { in: spaceIds },
        OR: [
          { caregiverId: userId },
          ...(managedSpaceIds.length
            ? [{ spaceId: { in: managedSpaceIds } }]
            : []),
          ...(careContext.recipientIds.size
            ? [{ recipientPersonId: { in: [...careContext.recipientIds] } }]
            : []),
        ],
      },
      orderBy: { createdAt: "desc" },
      include: { caregiver: { select: { id: true, displayName: true } } },
    }),
    db.careTask.findMany({
      where: buildCareTaskReadWhere(careContext, spaceIds, userId),
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        assignedTo: { select: { id: true, displayName: true } },
        occurrences: {
          orderBy: { confirmedAt: "desc" },
          take: 60,
          include: { actor: { select: { id: true, displayName: true } } },
        },
      },
    }),
    db.carePrescription.findMany({
      where: buildCarePrescriptionReadWhere(careContext, spaceIds, userId),
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
  ]);
  const authorizedTasks = tasks.filter((task) =>
    canReadCareTask(careContext, task)
  );
  const authorizedPrescriptions = prescriptions.filter((rx) =>
    canReadCarePrescription(careContext, rx)
  );

  return {
    currentUserId: userId,
    grants: grants
      .filter(
        (g) =>
          g.caregiverId === userId ||
          careContext.recipientIds.has(g.recipientPersonId) ||
          canManageCare(careContext, g.spaceId)
      )
      .map((g) => ({
        id: g.id,
        spaceId: g.spaceId,
        caregiverId: g.caregiverId,
        caregiverName: g.caregiver?.displayName || "Family member",
        recipientPersonId: g.recipientPersonId,
        recipientName: g.recipientName,
        categories: Array.isArray(g.categoriesJson) ? g.categoriesJson : [],
        status: g.status,
      })),
    tasks: authorizedTasks.map(serializeTask),
    prescriptions: authorizedPrescriptions.map((rx) => ({
      id: rx.id,
      spaceId: rx.spaceId,
      recipientPersonId: rx.recipientPersonId,
      recipientName: rx.recipientName,
      medicine: rx.medicine,
      medicines: Array.isArray(rx.medicinesJson)
        ? rx.medicinesJson
        : [rx.medicine],
      doctor: rx.doctor || "",
      date: rx.prescribedDate,
      notes: rx.notes || "",
      fileName: rx.fileName || "",
      fileUrl: rx.fileUrl || "",
      sharedWith: Array.isArray(rx.sharedWithJson) ? rx.sharedWithJson : [],
      review: rx.reviewRequired,
    })),
  };
}
