import "server-only";
import { randomUUID } from "node:crypto";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { createFamilyNotifications } from "@/features/notifications/server";

function buildSelfHostedLocationUri(lat, lng) {
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const latStr = lat.toFixed(6);
  const lngStr = lng.toFixed(6);
  const template = process.env.NEXT_PUBLIC_SELF_HOSTED_MAP_URL || "";
  if (template && template.includes("{lat}") && template.includes("{lng}")) {
    return template
      .replaceAll("{lat}", encodeURIComponent(latStr))
      .replaceAll("{lng}", encodeURIComponent(lngStr));
  }
  return `geo:${latStr},${lngStr}?q=${latStr},${lngStr}`;
}

export async function dispatchBridgeAlert(body) {
  const {
    token,
    source = "qr_scan",
    situation = "Emergency QR scan",
    locationLabel = "",
    lat = null,
    lng = null,
    accuracyMeters = null,
    dispatchKey,
  } = body;

  if (!token) {
    return { status: 400, payload: { ok: false, error: "card_identifier_required" } };
  }

  const db = getPrisma();
  const dbCard = await db.emergencyBridgeCard.findFirst({
    where: { active: true, token: String(token) },
  });

  if (!dbCard) {
    return { status: 404, payload: { ok: false, error: "bridge_card_not_found" } };
  }

  const cleanDispatchKey =
    typeof dispatchKey === "string" && dispatchKey.trim()
      ? dispatchKey.trim().slice(0, 80)
      : randomUUID();

  const existingLog = await db.emergencyBridgeLog
    .findUnique({
      where: { dispatchKey: cleanDispatchKey },
      select: {
        id: true,
        channelsJson: true,
        createdAt: true,
        source: true,
        situation: true,
        locationLabel: true,
        latitude: true,
        longitude: true,
        accuracyMeters: true,
        mapsUrl: true,
        notified: true,
      },
    })
    .catch(() => null);

  if (existingLog) {
    return {
      status: 200,
      payload: {
        ok: true,
        dispatch: {
          id: existingLog.id,
          persisted: true,
          duplicate: true,
          emergencyAlertId: null,
          time: existingLog.createdAt.toISOString(),
          source: existingLog.source,
          situation: existingLog.situation || "",
          location: existingLog.locationLabel || "",
          lat: existingLog.latitude,
          lng: existingLog.longitude,
          accuracyMeters: existingLog.accuracyMeters,
          mapsUrl: existingLog.mapsUrl,
          notified: existingLog.notified,
          emergencyFeedPosted: false,
          deliveryMode: "idempotent_duplicate",
          channels: Array.isArray(existingLog.channelsJson)
            ? existingLog.channelsJson
            : [],
        },
      },
    };
  }

  const dbContacts =
    Array.isArray(dbCard.contactsJson) && dbCard.contactsJson.length
      ? dbCard.contactsJson
      : [
          {
            name: dbCard.emergencyContactName,
            relation: "Family",
            phone: dbCard.emergencyContactPhone,
          },
        ];

  const resolvedAutomation = dbCard.automationJson || {
    autoCaptureGpsOnScan: true,
    autoNotifyFamilyInApp: true,
    autoPostEmergencyFeed: true,
  };
  const resolvedVisibility = dbCard.visibilityJson || {
    notifyFamilyOnScan: true,
  };

  const notifyInApp =
    resolvedVisibility.notifyFamilyOnScan !== false &&
    resolvedAutomation.autoNotifyFamilyInApp !== false;
  const postFeed = resolvedAutomation.autoPostEmergencyFeed !== false;

  const validLat =
    typeof lat === "number" && Number.isFinite(lat) && lat >= -90 && lat <= 90
      ? lat
      : null;
  const validLng =
    typeof lng === "number" && Number.isFinite(lng) && lng >= -180 && lng <= 180
      ? lng
      : null;
  const locationUri = buildSelfHostedLocationUri(validLat, validLng);
  const cleanSource = source === "ai_photo_id" ? "ai_photo_id" : "qr_scan";
  const cleanSituation = String(situation || "Emergency QR scan").slice(0, 160);
  const cleanLocation = String(
    locationLabel || (validLat !== null ? `${validLat.toFixed(4)}, ${validLng.toFixed(4)}` : "Location unavailable")
  ).slice(0, 200);
  const cleanAccuracy =
    typeof accuracyMeters === "number" && Number.isFinite(accuracyMeters)
      ? Math.max(0, Math.round(accuracyMeters))
      : null;

  const outcome = await db.$transaction(async (tx) => {
    const recentCount = await tx.emergencyBridgeLog.count({
      where: {
        cardId: dbCard.id,
        createdAt: { gte: new Date(Date.now() - 5 * 60_000) },
      },
    });
    if (recentCount >= 5) {
      throw new HttpError("rate_limited", 429);
    }

    const memberships = await tx.membership.findMany({
      where: { spaceId: dbCard.spaceId, status: "ACTIVE" },
      select: { userId: true },
    });
    const activeMemberIds = memberships.map((m) => m.userId);
    const inAppCount = notifyInApp ? activeMemberIds.length : 0;

    const channelReceipts = dbContacts.map((contact) => ({
      contactName: contact.name,
      relation: contact.relation || "Family",
      phone: contact.phone,
      inAppStatus: notifyInApp && activeMemberIds.length > 0 ? "delivered" : "disabled",
      externalSms: "not_supported_self_hosted",
      externalPhoneCall: "manual_device_dialer_only",
      deliveryMode: "self_hosted_in_app",
    }));

    const log = await tx.emergencyBridgeLog.create({
      data: {
        cardId: dbCard.id,
        dispatchKey: cleanDispatchKey,
        eventType: cleanSource === "ai_photo_id" ? "photo_id_alert" : "gps_alert",
        source: cleanSource,
        situation: cleanSituation,
        locationLabel: cleanLocation,
        latitude: validLat,
        longitude: validLng,
        accuracyMeters: cleanAccuracy,
        mapsUrl: locationUri,
        notified: inAppCount > 0,
        channelsJson: channelReceipts,
        responderNote: cleanSituation,
      },
    });

    let emergencyAlertId = null;
    if (postFeed) {
      const alert = await tx.emergencyAlert.create({
        data: {
          spaceId: dbCard.spaceId,
          authorId: dbCard.ownerUserId,
          affectedMemberName: dbCard.personName,
          title: `${dbCard.personName}: ${cleanSituation}`.slice(0, 180),
          category: cleanSource === "ai_photo_id" ? "accident" : "hospital",
          priority: "critical",
          lifecycle: "active",
          visibility: "family",
          urgencyScore: 20,
          description: locationUri
            ? `${cleanSituation} — ${cleanLocation} (${locationUri})`
            : `${cleanSituation} — ${cleanLocation}`,
          location: cleanLocation,
          bloodGroup: dbCard.bloodGroup || null,
          contactPhone: dbCard.emergencyContactPhone || null,
          coordinatorsJson: [dbCard.ownerUserId],
        },
        select: { id: true },
      });
      emergencyAlertId = alert.id;
    }

    if (notifyInApp && activeMemberIds.length > 0) {
      await createFamilyNotifications(tx, {
        recipientIds: activeMemberIds,
        spaceId: dbCard.spaceId,
        kind: "EMERGENCY_BRIDGE_ALERT",
        subjectId: log.id,
        actionRequired: true,
      });
    }

    return { log, emergencyAlertId, channelReceipts, inAppCount };
  });

  return {
    status: 200,
    payload: {
      ok: true,
      dispatch: {
        id: outcome.log.id,
        persisted: true,
        emergencyAlertId: outcome.emergencyAlertId,
        inAppRecipientsCount: outcome.inAppCount,
        time: outcome.log.createdAt.toISOString(),
        source: cleanSource,
        situation: cleanSituation,
        location: cleanLocation,
        lat: validLat,
        lng: validLng,
        accuracyMeters: cleanAccuracy,
        mapsUrl: locationUri,
        notified: outcome.log.notified,
        emergencyFeedPosted: Boolean(outcome.emergencyAlertId),
        deliveryMode: "self_hosted_in_app",
        channels: outcome.channelReceipts,
      },
    },
  };
}

export async function logPublicBridgeScan(token, body) {
  const db = getPrisma();
  const card = await db.emergencyBridgeCard.findUnique({ where: { token: String(token || "") } });
  if (!card || !card.active) {
    return { status: 404, payload: { error: "notFound" } };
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
    return { status: 200, payload: { ok: true, logId: existing.id, duplicate: true } };
  }
  const recentCount = await db.emergencyBridgeLog.count({
    where: {
      cardId: card.id,
      createdAt: { gte: new Date(Date.now() - 5 * 60_000) },
    },
  });
  if (recentCount >= 5) {
    return { status: 429, payload: { error: "rate_limited" } };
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
    return { status: 200, payload: { ok: true, logId: duplicate.id, duplicate: true } };
  }
  return { status: 200, payload: { ok: true, logId: log.id } };
}
