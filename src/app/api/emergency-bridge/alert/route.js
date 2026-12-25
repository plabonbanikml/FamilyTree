import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { readJsonObject } from "@/lib/protectedApi";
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

/**
 * Self-Hosted Emergency Bridge Dispatch Endpoint.
 * Requires an active EmergencyBridgeCard in MariaDB (no mock fallback).
 * Zero external SMS/voice/cloud providers: persists EmergencyBridgeLog,
 * optionally posts an EmergencyAlert, and creates DB-backed in-app notifications
 * for all active FamilySpace members atomically.
 */
export async function POST(request) {
  let body;
  try {
    body = await readJsonObject(request, 8_000);
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { ok: false, error: "invalid_dispatch_payload" },
      { status: 400 }
    );
  }

  try {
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
      return NextResponse.json(
        { ok: false, error: "card_identifier_required" },
        { status: 400 }
      );
    }

    const db = getPrisma();
    const dbCard = await db.emergencyBridgeCard.findFirst({
      where: {
        active: true,
        token: String(token),
      },
    });

    if (!dbCard) {
      return NextResponse.json(
        { ok: false, error: "bridge_card_not_found" },
        { status: 404 }
      );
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
      return NextResponse.json({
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
      });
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
      typeof lat === "number" &&
      Number.isFinite(lat) &&
      lat >= -90 &&
      lat <= 90
        ? lat
        : null;
    const validLng =
      typeof lng === "number" &&
      Number.isFinite(lng) &&
      lng >= -180 &&
      lng <= 180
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

    return NextResponse.json(
      {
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
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: error.status }
      );
    }
    if (error?.code === "P2002") {
      return NextResponse.json(
        { ok: true, dispatch: { persisted: true, duplicate: true, deliveryMode: "idempotent_duplicate" } },
        { status: 200 }
      );
    }
    console.error("Emergency bridge dispatch error", error);
    return NextResponse.json(
      { ok: false, error: "invalid_dispatch_payload" },
      { status: 400 }
    );
  }
}
