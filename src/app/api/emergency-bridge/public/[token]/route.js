import { randomUUID } from "node:crypto";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { readJsonObject } from "@/lib/protectedApi";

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
  try {
    body = await readJsonObject(request, 8_000);
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "invalidInput" }, { status: 400 });
  }
  const dispatchKey =
    typeof body.dispatchKey === "string" && body.dispatchKey.trim()
      ? body.dispatchKey.trim().slice(0, 80)
      : randomUUID();
  const existing = await db.emergencyBridgeLog.findUnique({
    where: { dispatchKey },
    select: { id: true },
  }).catch(() => null);
  if (existing) {
    return Response.json({ ok: true, logId: existing.id, duplicate: true });
  }
  const recentCount = await db.emergencyBridgeLog.count({
    where: {
      cardId: card.id,
      createdAt: { gte: new Date(Date.now() - 5 * 60_000) },
    },
  });
  if (recentCount >= 5) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }
  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  const accuracyMeters = Number(body.accuracyMeters);
  const validLatitude =
    Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
      ? latitude
      : null;
  const validLongitude =
    Number.isFinite(longitude) && longitude >= -180 && longitude <= 180
      ? longitude
      : null;
  let log;
  try {
    log = await db.emergencyBridgeLog.create({
      data: {
        cardId: card.id,
        dispatchKey,
        eventType: String(body.eventType || "gps_alert").slice(0, 40),
        latitude: validLatitude,
        longitude: validLongitude,
        accuracyMeters:
          Number.isFinite(accuracyMeters) && accuracyMeters >= 0
            ? Math.round(accuracyMeters)
            : null,
        responderNote: body.responderNote ? String(body.responderNote).slice(0, 300) : null,
      },
    });
  } catch (error) {
    if (error?.code !== "P2002") throw error;
    const duplicate = await db.emergencyBridgeLog.findUnique({
      where: { dispatchKey },
      select: { id: true },
    });
    if (!duplicate) throw error;
    return Response.json({ ok: true, logId: duplicate.id, duplicate: true });
  }
  return Response.json({ ok: true, logId: log.id });
}
