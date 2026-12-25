import "server-only";
import { getPrisma } from "@/lib/prisma";
import { getActiveSpaceIds } from "@/lib/activeSpaces";
import { readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { buildCarePrescriptionReadWhere, buildCareTaskReadWhere } from "@/features/family-care/domain/readAccess";
import { CARE_CATEGORIES, canReadCarePrescription, canReadCareTask, hasCareGrant, normalizedCareCategories } from "@/features/family-care/utils/care";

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
      select: { recipientPersonId: true, recipientName: true, spaceId: true, categoriesJson: true },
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

export function hasAcceptedGrant(context, spaceId, recipientPersonId, recipientName, category) {
  return hasCareGrant(context.acceptedGrants, {
    spaceId, recipientPersonId, recipientName, category,
  });
}

export async function listCareOverview(userId) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);
  if (!spaceIds.length) {
    return { currentUserId: userId, grants: [], tasks: [], prescriptions: [] };
  }
  const careContext = await getAuthorizedCareContext(db, spaceIds, userId);
  const managedSpaceIds = spaceIds.filter((spaceId) => canManageCare(careContext, spaceId));

  const [grants, tasks, prescriptions] = await Promise.all([
    db.careAccessGrant.findMany({
      where: {
        spaceId: { in: spaceIds },
        OR: [
          { caregiverId: userId },
          ...(managedSpaceIds.length ? [{ spaceId: { in: managedSpaceIds } }] : []),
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
  const authorizedTasks = tasks.filter((task) => canReadCareTask(careContext, task));
  const authorizedPrescriptions = prescriptions.filter((rx) =>
    canReadCarePrescription(careContext, rx)
  );

  return {
    currentUserId: userId,
    grants: grants
      .filter((g) =>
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
      medicines: Array.isArray(rx.medicinesJson) ? rx.medicinesJson : [rx.medicine],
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

export async function createCareAction(userId, request) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);
  if (!spaceIds.length) throw new HttpError("noSpace", 400);
  const body = await readJson(request, 12_000);
  const spaceId =
    body.spaceId && spaceIds.includes(String(body.spaceId))
      ? String(body.spaceId)
      : spaceIds[0];
  const careContext = await getAuthorizedCareContext(db, spaceIds, userId);
  if (!careContext.membershipBySpace.has(spaceId)) {
    throw new HttpError("forbidden", 403);
  }
  const action = String(body.action || "createTask");

  if (action === "requestAccess") {
    const recipientName = String(body.recipientName || "").trim();
    const categories = normalizedCareCategories(body.categories);
    if (!recipientName) throw new HttpError("invalidInput", 400);
    if (!categories.length) throw new HttpError("invalidInput", 400);
    if (body.recipientPersonId) {
      const person = await db.person.findFirst({
        where: {
          id: String(body.recipientPersonId),
          spaceId,
          status: "PUBLISHED",
        },
        select: { id: true },
      });
      if (!person) throw new HttpError("invalidRecipient", 400);
    }
    const grant = await db.careAccessGrant.create({
      data: {
        spaceId,
        caregiverId: userId,
        recipientPersonId: body.recipientPersonId ? String(body.recipientPersonId).slice(0, 36) : null,
        recipientName: recipientName.slice(0, 120),
        categoriesJson: categories,
        status: "pending",
      },
    });
    return { grant };
  }

  if (action === "respondAccess" && body.grantId) {
    const status = body.status === "accepted" ? "accepted" : body.status === "revoked" ? "revoked" : "declined";
    const grant = await db.careAccessGrant.findFirst({
      where: { id: String(body.grantId), spaceId: { in: spaceIds } },
    });
    if (!grant) throw new HttpError("notFound", 404);
    const recipientLinked = grant.recipientPersonId
      ? careContext.recipientIds.has(grant.recipientPersonId)
      : false;
    if (
      !recipientLinked &&
      !canManageCare(careContext, grant.spaceId) &&
      !(status === "revoked" && grant.caregiverId === userId)
    ) {
      throw new HttpError("forbidden", 403);
    }
    await db.careAccessGrant.update({
      where: { id: grant.id },
      data: { status },
    });
    return { ok: true, status };
  }

  if (action === "addPrescription") {
    const medicine = String(body.medicine || "").trim();
    const recipientName = String(body.recipientName || "").trim();
    if (!medicine || !recipientName) throw new HttpError("invalidInput", 400);
    const recipientPersonId = body.recipientPersonId
      ? String(body.recipientPersonId).slice(0, 36)
      : null;
    if (recipientPersonId) {
      const person = await db.person.findFirst({
        where: { id: recipientPersonId, spaceId, status: "PUBLISHED" },
        select: { id: true },
      });
      if (!person) throw new HttpError("invalidRecipient", 400);
    }
    if (
      !canManageCare(careContext, spaceId) &&
      !careContext.recipientIds.has(recipientPersonId) &&
      !hasAcceptedGrant(careContext, spaceId, recipientPersonId, recipientName, "medical")
    ) {
      throw new HttpError("forbidden", 403);
    }
    const requestedShares = Array.isArray(body.sharedWith)
      ? [...new Set(body.sharedWith.map((id) => String(id || "").trim()).filter(Boolean))]
      : [];
    let validatedSharedWith = [userId];
    if (requestedShares.length > 0) {
      const activeShareMembers = await db.membership.findMany({
        where: { spaceId, status: "ACTIVE", userId: { in: requestedShares } },
        select: { userId: true },
      });
      const validIds = new Set(activeShareMembers.map((m) => m.userId));
      validatedSharedWith = [
        ...new Set([userId, ...requestedShares.filter((id) => validIds.has(id))]),
      ];
    }
    const rx = await db.carePrescription.create({
      data: {
        spaceId,
        recipientPersonId,
        recipientName: recipientName.slice(0, 120),
        medicine: medicine.slice(0, 200),
        medicinesJson: medicine.split(",").map((m) => m.trim()).filter(Boolean),
        doctor: body.doctor ? String(body.doctor).slice(0, 120) : null,
        prescribedDate: String(body.date || new Date().toISOString().slice(0, 10)).slice(0, 20),
        notes: body.notes ? String(body.notes) : null,
        sharedWithJson: validatedSharedWith,
      },
    });
    return { prescription: rx };
  }

  if (action === "toggleSharePrescription" && body.prescriptionId) {
    const existing = await db.carePrescription.findFirst({
      where: { id: String(body.prescriptionId), spaceId: { in: spaceIds } },
    });
    if (!existing) throw new HttpError("notFound", 404);
    if (
        !canManageCare(careContext, existing.spaceId) &&
        !careContext.recipientIds.has(existing.recipientPersonId)
    ) {
      throw new HttpError("forbidden", 403);
    }
    const targetId = String(body.targetUserId || "").trim();
    if (!targetId) throw new HttpError("invalidInput", 400);
    const current = Array.isArray(existing.sharedWithJson) ? existing.sharedWithJson : [];
    const isRemoving = current.includes(targetId);
    if (!isRemoving) {
      const targetMembership = await db.membership.findUnique({
        where: { spaceId_userId: { spaceId: existing.spaceId, userId: targetId } },
        select: { status: true },
      });
      if (targetMembership?.status !== "ACTIVE") {
        throw new HttpError("invalidRecipient", 400);
      }
    }
    const next = isRemoving ? current.filter((id) => id !== targetId) : [...current, targetId];
    const updated = await db.carePrescription.update({
      where: { id: existing.id },
      data: { sharedWithJson: next },
    });
    return { prescription: updated };
  }

  if (
    (action === "updatePrescription" || action === "deletePrescription") &&
    body.prescriptionId
  ) {
    const existing = await db.carePrescription.findFirst({
      where: {
        id: String(body.prescriptionId),
        spaceId: { in: spaceIds },
      },
    });
    if (!existing) throw new HttpError("notFound", 404);
    if (
      !canManageCare(careContext, existing.spaceId) &&
      !careContext.recipientIds.has(existing.recipientPersonId)
    ) {
      throw new HttpError("forbidden", 403);
    }
    if (action === "deletePrescription") {
      await db.careTask.updateMany({
        where: { prescriptionId: existing.id },
        data: { prescriptionId: null },
      });
      await db.carePrescription.delete({ where: { id: existing.id } });
      return { ok: true, deleted: true };
    }
    const updated = await db.carePrescription.update({
      where: { id: existing.id },
      data: {
        medicine:
          body.medicine !== undefined
            ? String(body.medicine).trim().slice(0, 200)
            : existing.medicine,
        doctor:
          body.doctor !== undefined
            ? String(body.doctor).trim().slice(0, 120)
            : existing.doctor,
        prescribedDate:
          body.date !== undefined
            ? String(body.date).slice(0, 20)
            : existing.prescribedDate,
        notes:
          body.notes !== undefined
            ? String(body.notes)
            : existing.notes,
        reviewRequired:
          body.reviewRequired !== undefined
            ? Boolean(body.reviewRequired)
            : existing.reviewRequired,
      },
    });
    return { prescription: updated };
  }

  // Default: createTask
  const title = String(body.title || "").trim();
  const recipientName = String(body.recipientName || "").trim();
  const category = String(body.category || "daily");
  const times = Array.isArray(body.times) && body.times.length ? body.times : ["09:00"];
  if (!title || !recipientName || !CARE_CATEGORIES.includes(category)) {
    throw new HttpError("invalidInput", 400);
  }
  const recipientPersonId = body.recipientPersonId
    ? String(body.recipientPersonId).slice(0, 36)
    : null;
  if (recipientPersonId) {
    const person = await db.person.findFirst({
      where: { id: recipientPersonId, spaceId, status: "PUBLISHED" },
      select: { id: true },
    });
    if (!person) throw new HttpError("invalidRecipient", 400);
  }
  if (
    !canManageCare(careContext, spaceId) &&
    !careContext.recipientIds.has(recipientPersonId) &&
    !hasAcceptedGrant(careContext, spaceId, recipientPersonId, recipientName, category)
  ) {
    throw new HttpError("forbidden", 403);
  }
  const assignedToUserId = body.assignedToUserId
    ? String(body.assignedToUserId).slice(0, 36)
    : userId;
  const assigneeMembership = await db.membership.findUnique({
    where: {
      spaceId_userId: { spaceId, userId: assignedToUserId },
    },
    select: { status: true },
  });
  if (assigneeMembership?.status !== "ACTIVE") {
    throw new HttpError("invalidAssignee", 400);
  }
  if (body.prescriptionId) {
    const prescription = await db.carePrescription.findFirst({
      where: {
        id: String(body.prescriptionId).slice(0, 36),
        spaceId,
      },
      select: { id: true },
    });
    if (!prescription) throw new HttpError("invalidPrescription", 400);
  }

  const created = await db.careTask.create({
    data: {
      spaceId,
      recipientPersonId,
      recipientName: recipientName.slice(0, 120),
      title: title.slice(0, 160),
      category,
      instructions: body.instructions ? String(body.instructions) : null,
      startDate: String(body.startDate || new Date().toISOString().slice(0, 10)).slice(0, 20),
      endDate: String(body.endDate || new Date().toISOString().slice(0, 10)).slice(0, 20),
      timesJson: times,
      recurrence: String(body.recurrence || "daily").slice(0, 20),
      weekdaysJson: Array.isArray(body.weekdays) ? body.weekdays : [],
      assignedToUserId,
      reminder: String(body.reminder || "atTime").slice(0, 20),
      prescriptionId: body.prescriptionId ? String(body.prescriptionId).slice(0, 36) : null,
    },
    include: {
      assignedTo: { select: { id: true, displayName: true } },
      occurrences: true,
    },
  });

  return { task: serializeTask(created) };
}
