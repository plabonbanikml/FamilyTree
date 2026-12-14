import { randomBytes } from "node:crypto";
import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";

function serializeCard(card) {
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
    relationLabel: card.relationLabel,
    age: card.age ?? null,
    token: card.token,
    active: card.active,
    aiPhotoIdEnabled: card.aiPhotoIdEnabled,
    aiPhotoIdConsentDate: card.aiPhotoIdConsentDate || null,
    bloodGroup: card.bloodGroup || "",
    allergies: card.allergies || "",
    conditions: card.conditions || "",
    medications: card.medications || "",
    medicalNotes: card.medicalNotes || "",
    emergencyContactName: card.emergencyContactName,
    emergencyContactPhone: card.emergencyContactPhone,
    contacts: Array.isArray(card.contactsJson) && card.contactsJson.length ? card.contactsJson : defaultContacts,
    visibility: card.visibilityJson || {
      showBloodGroup: false,
      showAllergies: false,
      showConditions: false,
      showMedications: false,
      showEmergencyContacts: false,
      notifyFamilyOnScan: false,
    },
    automation: card.automationJson || {
      autoCaptureGpsOnScan: false,
      autoSmsContacts: false,
      autoVoiceCallContacts: false,
      autoPostEmergencyFeed: false,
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

export async function GET() {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    if (!spaceIds.length) return { cards: [], currentUserId: userId };

    const cards = await db.emergencyBridgeCard.findMany({
      where: { spaceId: { in: spaceIds } },
      orderBy: { createdAt: "asc" },
      include: { logs: { orderBy: { createdAt: "desc" }, take: 25 } },
    });

    return { currentUserId: userId, cards: cards.map(serializeCard) };
  });
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    if (!spaceIds.length) throw new HttpError("noSpace", 400);

    const body = await readJson(request, 12_000);
    const action = String(body.action || "create");

    if (action === "update" && body.id) {
      const existing = await db.emergencyBridgeCard.findFirst({
        where: { id: String(body.id), spaceId: { in: spaceIds } },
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
          contactsJson: Array.isArray(body.contacts) ? body.contacts : existing.contactsJson,
          visibilityJson: body.visibility || existing.visibilityJson,
          automationJson: body.automation || existing.automationJson,
        },
        include: { logs: { orderBy: { createdAt: "desc" }, take: 25 } },
      });
      return { card: serializeCard(updated) };
    }

    if (action === "rotateToken" && body.id) {
      const existing = await db.emergencyBridgeCard.findFirst({
        where: { id: String(body.id), spaceId: { in: spaceIds } },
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
        bloodGroup: String(body.bloodGroup || "").slice(0, 12) || null,
        allergies: String(body.allergies || "").slice(0, 300) || null,
        medications: String(body.medications || "").slice(0, 300) || null,
        medicalNotes: String(body.medicalNotes || "") || null,
        emergencyContactName: emergencyContactName.slice(0, 120),
        emergencyContactPhone: emergencyContactPhone.slice(0, 40),
        visibilityJson: {
          showBloodGroup: false,
          showAllergies: false,
          showConditions: false,
          showMedications: false,
          showNotes: false,
          showContacts: false,
          showEmergencyContacts: false,
        },
        automationJson: {
          autoCaptureGpsOnScan: false,
          autoSmsContacts: false,
          autoVoiceCallContacts: false,
          autoPostEmergencyFeed: false,
        },
      },
      include: { logs: true },
    });

    return { card: serializeCard(created) };
  });
}
