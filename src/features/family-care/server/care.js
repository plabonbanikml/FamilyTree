import "server-only";
import { getPrisma } from "@/lib/prisma";
import { getActiveSpaceIds, isActiveSpaceMember } from "@/lib/activeSpaces";
import { todayIso } from "@/lib/dateUtils";
import { readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { CARE_CATEGORIES, normalizedCareCategories } from "@/features/family-care/utils/care";
import {
  serializeTask,
  getAuthorizedCareContext,
  canManageCare,
  hasAcceptedGrant,
  listCareOverview,
} from "@/features/family-care/server/carePolicy";

export {
  serializeTask,
  getAuthorizedCareContext,
  canManageCare,
  hasAcceptedGrant,
  listCareOverview,
};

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
        prescribedDate: String(body.date || todayIso()).slice(0, 20),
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
      if (!(await isActiveSpaceMember(db, existing.spaceId, targetId))) {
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
  if (!(await isActiveSpaceMember(db, spaceId, assignedToUserId))) {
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
      startDate: String(body.startDate || todayIso()).slice(0, 20),
      endDate: String(body.endDate || todayIso()).slice(0, 20),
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
