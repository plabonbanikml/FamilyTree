import { getPrisma } from "@/lib/prisma";

export async function GET(_request, context) {
  const { token } = await context.params;
  const db = getPrisma();
  const card = await db.emergencyBridgeCard.findUnique({
    where: { token: String(token || "") },
    include: { logs: { orderBy: { createdAt: "desc" }, take: 10 } },
  });
  if (!card || !card.active) {
    return Response.json({ error: "notFound" }, { status: 404 });
  }
  const vis = card.visibilityJson || {};
  const showContacts = vis.showEmergencyContacts !== false && vis.showContacts !== false;
  const contacts = showContacts
    ? Array.isArray(card.contactsJson) && card.contactsJson.length
      ? card.contactsJson
      : [{ id: "c-primary", name: card.emergencyContactName, relation: "Family", phone: card.emergencyContactPhone, priority: 1 }]
    : [];
  return Response.json({
    id: card.id,
    token: card.token,
    active: card.active,
    personName: card.personName,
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
    automation: card.automationJson || {
      autoCaptureGpsOnScan: false,
      autoSmsContacts: false,
      autoVoiceCallContacts: false,
      autoPostEmergencyFeed: false,
    },
  });
}

export async function POST(request, context) {
  const { token } = await context.params;
  const db = getPrisma();
  const card = await db.emergencyBridgeCard.findUnique({ where: { token: String(token || "") } });
  if (!card || !card.active) {
    return Response.json({ error: "notFound" }, { status: 404 });
  }
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  const log = await db.emergencyBridgeLog.create({
    data: {
      cardId: card.id,
      eventType: String(body.eventType || "gps_alert").slice(0, 40),
      latitude: Number.isFinite(Number(body.latitude)) ? Number(body.latitude) : null,
      longitude: Number.isFinite(Number(body.longitude)) ? Number(body.longitude) : null,
      accuracyMeters: Number.isFinite(Number(body.accuracyMeters)) ? Number(body.accuracyMeters) : null,
      responderNote: body.responderNote ? String(body.responderNote).slice(0, 300) : null,
    },
  });
  return Response.json({ ok: true, logId: log.id });
}
