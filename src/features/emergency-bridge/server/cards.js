import "server-only";
import { randomBytes } from "node:crypto";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";
import { resolveVisibleUserAvatar } from "@/lib/avatarUrl";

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

function sanitizeContacts(input, fallback) {
  if (!Array.isArray(input)) return fallback;
  const cleaned = input
    .slice(0, 5)
    .map((c, idx) => ({
      id: typeof c?.id === "string" && c.id.trim() ? c.id.trim().slice(0, 40) : `c-${idx + 1}`,
      name: String(c?.name || "").trim().slice(0, 120),
      relation: String(c?.relation || "Family").trim().slice(0, 60),
      phone: String(c?.phone || "").trim().slice(0, 40),
      priority: Number.isFinite(Number(c?.priority)) ? Math.max(1, Math.min(5, Math.round(Number(c.priority)))) : idx + 1,
    }))
    .filter((c) => c.name && c.phone);
  return cleaned.length ? cleaned : fallback;
}

function sanitizeVisibility(input, existing) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return existing;
  const base = existing && typeof existing === "object" ? existing : {};
  return {
    showBloodGroup: input.showBloodGroup !== undefined ? Boolean(input.showBloodGroup) : base.showBloodGroup !== false,
    showAllergies: input.showAllergies !== undefined ? Boolean(input.showAllergies) : base.showAllergies !== false,
    showConditions: input.showConditions !== undefined ? Boolean(input.showConditions) : base.showConditions !== false,
    showMedications: input.showMedications !== undefined ? Boolean(input.showMedications) : base.showMedications !== false,
    showEmergencyContacts: input.showEmergencyContacts !== undefined ? Boolean(input.showEmergencyContacts) : base.showEmergencyContacts !== false,
    notifyFamilyOnScan: input.notifyFamilyOnScan !== undefined ? Boolean(input.notifyFamilyOnScan) : base.notifyFamilyOnScan !== false,
  };
}

function sanitizeAutomation(input, existing) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return existing;
  const base = existing && typeof existing === "object" ? existing : {};
  return {
    autoCaptureGpsOnScan: input.autoCaptureGpsOnScan !== undefined ? Boolean(input.autoCaptureGpsOnScan) : base.autoCaptureGpsOnScan !== false,
    autoNotifyFamilyInApp: input.autoNotifyFamilyInApp !== undefined ? Boolean(input.autoNotifyFamilyInApp) : base.autoNotifyFamilyInApp !== false,
    autoPostEmergencyFeed: input.autoPostEmergencyFeed !== undefined ? Boolean(input.autoPostEmergencyFeed) : base.autoPostEmergencyFeed !== false,
  };
}

export function serializeCard(card, viewerId = null) {
  const defaultContacts = [
    {
      id: "c-primary",
      name: card.emergencyContactName,
      relation: "Family",
      phone: card.emergencyContactPhone,
      priority: 1,
    },
  ];
  return {
    id: card.id,
    spaceId: card.spaceId,
    personName: card.personName,
    personAvatar: resolveVisibleUserAvatar(card.owner, viewerId),
    relationLabel: card.relationLabel,
    age: card.age ?? null,
    token: card.token,
    active: card.active,
    aiPhotoIdEnabled: card.aiPhotoIdEnabled,
    aiPhotoIdConsentDate: card.aiPhotoIdConsentDate || null,
    hasPhotoReference: Boolean(card.photoReferenceStorageKey),
    bloodGroup: card.bloodGroup || "",
    allergies: card.allergies || "",
    conditions: card.conditions || "",
    medications: card.medications || "",
    medicalNotes: card.medicalNotes || "",
    emergencyContactName: card.emergencyContactName,
    emergencyContactPhone: card.emergencyContactPhone,
    contacts: Array.isArray(card.contactsJson) && card.contactsJson.length ? card.contactsJson : defaultContacts,
    visibility: card.visibilityJson || {
      showBloodGroup: true,
      showAllergies: true,
      showConditions: true,
      showMedications: true,
      showEmergencyContacts: true,
      notifyFamilyOnScan: true,
    },
    automation: card.automationJson || {
      autoCaptureGpsOnScan: true,
      autoNotifyFamilyInApp: true,
      autoPostEmergencyFeed: true,
    },
    logs: (card.logs || []).map((l) => ({
      id: l.id,
      eventType: l.eventType,
      source: l.source || "qr_scan",
      situation: l.situation || "",
      locationLabel: l.locationLabel || "",
      latitude: l.latitude,
      longitude: l.longitude,
      accuracyMeters: l.accuracyMeters,
      mapsUrl: l.mapsUrl || null,
      notified: l.notified,
      channels: Array.isArray(l.channelsJson) ? l.channelsJson : [],
      responderNote: l.responderNote || "",
      createdAt: l.createdAt.toISOString(),
    })),
  };
}

export async function listBridgeCards(userId) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);
  if (!spaceIds.length) return { cards: [], currentUserId: userId };

  const cards = await db.emergencyBridgeCard.findMany({
    where: {
      spaceId: { in: spaceIds },
      ownerUserId: userId,
    },
    orderBy: { createdAt: "asc" },
    include: {
      owner: { select: AVATAR_USER_SELECT },
      logs: { orderBy: { createdAt: "desc" }, take: 25 },
    },
  });

  return { currentUserId: userId, cards: cards.map((card) => serializeCard(card, userId)) };
}

export async function mutateBridgeCard(userId, body) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);
  if (!spaceIds.length) throw new HttpError("noSpace", 400);

  const action = String(body.action || "create");

  if (action === "update" && body.id) {
    const existing = await db.emergencyBridgeCard.findFirst({
      where: {
        id: String(body.id),
        spaceId: { in: spaceIds },
        ownerUserId: userId,
      },
    });
    if (!existing) throw new HttpError("notFound", 404);
    const updated = await db.emergencyBridgeCard.update({
      where: { id: existing.id },
      data: {
        active: body.active !== undefined ? Boolean(body.active) : existing.active,
        age: body.age !== undefined ? (Number.isFinite(Number(body.age)) ? Number(body.age) : null) : existing.age,
        aiPhotoIdEnabled: body.aiPhotoIdEnabled !== undefined ? Boolean(body.aiPhotoIdEnabled) : existing.aiPhotoIdEnabled,
        aiPhotoIdConsentDate:
          body.aiPhotoIdConsentDate !== undefined
            ? body.aiPhotoIdConsentDate
              ? String(body.aiPhotoIdConsentDate).slice(0, 20)
              : null
            : existing.aiPhotoIdConsentDate,
        bloodGroup: body.bloodGroup !== undefined ? String(body.bloodGroup).slice(0, 12) : existing.bloodGroup,
        allergies: body.allergies !== undefined ? String(body.allergies).slice(0, 300) : existing.allergies,
        conditions: body.conditions !== undefined ? String(body.conditions).slice(0, 300) : existing.conditions,
        medications: body.medications !== undefined ? String(body.medications).slice(0, 300) : existing.medications,
        medicalNotes: body.medicalNotes !== undefined ? String(body.medicalNotes) : existing.medicalNotes,
        emergencyContactName: body.emergencyContactName ? String(body.emergencyContactName).slice(0, 120) : existing.emergencyContactName,
        emergencyContactPhone: body.emergencyContactPhone ? String(body.emergencyContactPhone).slice(0, 40) : existing.emergencyContactPhone,
        contactsJson: sanitizeContacts(body.contacts, existing.contactsJson),
        visibilityJson: sanitizeVisibility(body.visibility, existing.visibilityJson),
        automationJson: sanitizeAutomation(body.automation, existing.automationJson),
      },
      include: { logs: { orderBy: { createdAt: "desc" }, take: 25 } },
    });
    return { card: serializeCard(updated) };
  }

  if (action === "rotateToken" && body.id) {
    const existing = await db.emergencyBridgeCard.findFirst({
      where: {
        id: String(body.id),
        spaceId: { in: spaceIds },
        ownerUserId: userId,
      },
    });
    if (!existing) throw new HttpError("notFound", 404);
    const token = `eb-${randomBytes(6).toString("hex")}`;
    const updated = await db.emergencyBridgeCard.update({
      where: { id: existing.id },
      data: { token },
      include: { logs: { orderBy: { createdAt: "desc" }, take: 25 } },
    });
    return { card: serializeCard(updated) };
  }

  const personName = String(body.personName || "").trim();
  const emergencyContactName = String(body.emergencyContactName || "").trim();
  const emergencyContactPhone = String(body.emergencyContactPhone || "").trim();
  if (!personName || !emergencyContactName || !emergencyContactPhone) {
    throw new HttpError("invalidInput", 400);
  }

  const token = `eb-${randomBytes(6).toString("hex")}`;
  const created = await db.emergencyBridgeCard.create({
    data: {
      spaceId: spaceIds[0],
      ownerUserId: userId,
      personName: personName.slice(0, 120),
      relationLabel: String(body.relationLabel || "Family Member").slice(0, 60),
      token,
      active: true,
      age: Number.isFinite(Number(body.age)) ? Number(body.age) : null,
      bloodGroup: String(body.bloodGroup || "").slice(0, 12) || null,
      allergies: String(body.allergies || "").slice(0, 300) || null,
      conditions: String(body.conditions || "").slice(0, 300) || null,
      medications: String(body.medications || "").slice(0, 300) || null,
      medicalNotes: String(body.medicalNotes || "") || null,
      emergencyContactName: emergencyContactName.slice(0, 120),
      emergencyContactPhone: emergencyContactPhone.slice(0, 40),
      contactsJson: [
        {
          id: "c-primary",
          name: emergencyContactName.slice(0, 120),
          relation: "Family",
          phone: emergencyContactPhone.slice(0, 40),
          priority: 1,
        },
      ],
      visibilityJson: {
        showBloodGroup: true,
        showAllergies: true,
        showConditions: true,
        showMedications: true,
        showEmergencyContacts: true,
        notifyFamilyOnScan: true,
      },
      automationJson: {
        autoCaptureGpsOnScan: true,
        autoNotifyFamilyInApp: true,
        autoPostEmergencyFeed: true,
      },
    },
    include: { logs: true },
  });

  return { card: serializeCard(created) };
}

export async function getPublicBridgeCard(token, viewerId = null) {
  const db = getPrisma();
  const card = await db.emergencyBridgeCard.findUnique({
    where: { token: String(token || "") },
    include: {
      ...(viewerId ? { owner: { select: AVATAR_USER_SELECT } } : {}),
      logs: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!card || !card.active) return null;
  const vis = card.visibilityJson || {};
  const showContacts = vis.showEmergencyContacts !== false && vis.showContacts !== false;
  const contacts = showContacts
    ? Array.isArray(card.contactsJson) && card.contactsJson.length
      ? card.contactsJson
      : [{ id: "c-primary", name: card.emergencyContactName, relation: "Family", phone: card.emergencyContactPhone, priority: 1 }]
    : [];
  return {
    id: card.id,
    token: card.token,
    active: card.active,
    personName: card.personName,
    personAvatar: viewerId ? resolveVisibleUserAvatar(card.owner, viewerId) : null,
    relationLabel: card.relationLabel,
    age: card.age ?? null,
    bloodGroup: vis.showBloodGroup === false ? null : card.bloodGroup,
    allergies: vis.showAllergies === false ? null : card.allergies,
    conditions: vis.showConditions === false ? null : card.conditions,
    medications: vis.showMedications === false ? null : card.medications,
    medicalNotes: vis.showNotes === false ? null : card.medicalNotes,
    emergencyContactName: showContacts ? card.emergencyContactName : null,
    emergencyContactPhone: showContacts ? card.emergencyContactPhone : null,
    contacts,
    visibility: vis,
  };
}
