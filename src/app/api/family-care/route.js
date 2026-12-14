import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";

function serializeTask(task) {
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

export async function GET() {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    if (!spaceIds.length) {
      return { currentUserId: userId, grants: [], tasks: [], prescriptions: [] };
    }
    const selfPerson = await db.person.findFirst({ where: { spaceId: { in: spaceIds }, linkedUserId: userId, status: "PUBLISHED" }, select: { id: true } });

    const selfPeople = await db.person.findMany({ where: { spaceId: { in: spaceIds }, linkedUserId: userId, status: "PUBLISHED" }, select: { id: true } });
    const selfPersonIds = selfPeople.map((person) => person.id);
    const [grants, tasks, prescriptions] = await Promise.all([
      db.careAccessGrant.findMany({
        where: { spaceId: { in: spaceIds } },
        orderBy: { createdAt: "desc" },
        include: { caregiver: { select: { id: true, displayName: true } } },
      }),
      db.careTask.findMany({
        where: { spaceId: { in: spaceIds }, cancelled: false, OR: [{ assignedToUserId: userId }, { recipientPersonId: { in: selfPersonIds } }] },
        orderBy: { createdAt: "desc" },
        include: {
          assignedTo: { select: { id: true, displayName: true } },
          occurrences: {
            orderBy: { confirmedAt: "desc" },
            include: { actor: { select: { id: true, displayName: true } } },
          },
        },
      }),
      db.carePrescription.findMany({
        where: { spaceId: { in: spaceIds }, OR: [{ recipientPersonId: { in: selfPersonIds } }, { sharedWithJson: { not: null } }] },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return {
      currentUserId: userId,
      currentPersonId: selfPerson?.id || null,
      grants: grants.map((g) => ({
        id: g.id,
        spaceId: g.spaceId,
        caregiverId: g.caregiverId,
        caregiverName: g.caregiver?.displayName || "Family member",
        recipientPersonId: g.recipientPersonId,
        recipientName: g.recipientName,
        categories: Array.isArray(g.categoriesJson) ? g.categoriesJson : [],
        status: g.status,
      })),
      tasks: tasks.map(serializeTask),
      prescriptions: prescriptions.filter((rx) => selfPersonIds.includes(rx.recipientPersonId) || (Array.isArray(rx.sharedWithJson) && rx.sharedWithJson.includes(userId))).map((rx) => ({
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
  });
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    if (!spaceIds.length) throw new HttpError("noSpace", 400);
    const spaceId = spaceIds[0];

    const body = await readJson(request, 12_000);
    const action = String(body.action || "createTask");

    if (action === "requestAccess") {
      const recipientName = String(body.recipientName || "").trim();
      const categories = Array.isArray(body.categories) && body.categories.length ? body.categories : ["daily"];
      if (!recipientName) throw new HttpError("invalidInput", 400);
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
      await db.careAccessGrant.updateMany({
        where: { id: String(body.grantId), spaceId: { in: spaceIds } },
        data: { status },
      });
      return { ok: true, status };
    }

    if (action === "addPrescription") {
      const medicine = String(body.medicine || "").trim();
      const recipientName = String(body.recipientName || "").trim();
      if (!medicine || !recipientName) throw new HttpError("invalidInput", 400);
      const rx = await db.carePrescription.create({
        data: {
          spaceId,
          recipientPersonId: body.recipientPersonId ? String(body.recipientPersonId).slice(0, 36) : null,
          recipientName: recipientName.slice(0, 120),
          medicine: medicine.slice(0, 200),
          medicinesJson: medicine.split(",").map((m) => m.trim()).filter(Boolean),
          doctor: body.doctor ? String(body.doctor).slice(0, 120) : null,
          prescribedDate: String(body.date || new Date().toISOString().slice(0, 10)).slice(0, 20),
          notes: body.notes ? String(body.notes) : null,
          sharedWithJson: Array.isArray(body.sharedWith) ? body.sharedWith : [userId],
        },
      });
      return { prescription: rx };
    }

    if (action === "toggleSharePrescription" && body.prescriptionId) {
      const existing = await db.carePrescription.findFirst({
        where: { id: String(body.prescriptionId), spaceId: { in: spaceIds } },
      });
      if (!existing) throw new HttpError("notFound", 404);
      const targetId = String(body.targetUserId || "").trim();
      if (!targetId) throw new HttpError("invalidInput", 400);
      const current = Array.isArray(existing.sharedWithJson) ? existing.sharedWithJson : [];
      const next = current.includes(targetId) ? current.filter((id) => id !== targetId) : [...current, targetId];
      const updated = await db.carePrescription.update({
        where: { id: existing.id },
        data: { sharedWithJson: next },
      });
      return { prescription: updated };
    }

    // Default: createTask
    const title = String(body.title || "").trim();
    const recipientName = String(body.recipientName || "").trim();
    const times = Array.isArray(body.times) && body.times.length ? body.times : ["09:00"];
    if (!title || !recipientName) throw new HttpError("invalidInput", 400);

    const created = await db.careTask.create({
      data: {
        spaceId,
        recipientPersonId: body.recipientPersonId ? String(body.recipientPersonId).slice(0, 36) : null,
        recipientName: recipientName.slice(0, 120),
        title: title.slice(0, 160),
        category: String(body.category || "daily").slice(0, 32),
        instructions: body.instructions ? String(body.instructions) : null,
        startDate: String(body.startDate || new Date().toISOString().slice(0, 10)).slice(0, 20),
        endDate: String(body.endDate || new Date().toISOString().slice(0, 10)).slice(0, 20),
        timesJson: times,
        recurrence: String(body.recurrence || "daily").slice(0, 20),
        weekdaysJson: Array.isArray(body.weekdays) ? body.weekdays : [],
        assignedToUserId: body.assignedToUserId ? String(body.assignedToUserId).slice(0, 36) : userId,
        reminder: String(body.reminder || "atTime").slice(0, 20),
        prescriptionId: body.prescriptionId ? String(body.prescriptionId).slice(0, 36) : null,
      },
      include: {
        assignedTo: { select: { id: true, displayName: true } },
        occurrences: true,
      },
    });

    return { task: serializeTask(created) };
  });
}
