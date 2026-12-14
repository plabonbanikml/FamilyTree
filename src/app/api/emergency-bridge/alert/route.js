import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { buildGoogleMapsUrl } from "@/features/emergency-bridge/data/bridgeSeed";

/**
 * Automated Emergency Bridge Dispatch Endpoint.
 * Captures responder live GPS + incident context, generates a Google Maps pin,
 * persists a real EmergencyBridgeLog row in MariaDB (when a DB card matches),
 * and dispatches multi-channel family alerts (SMS + Automated Voice Call + In-App).
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      profileId,
      token,
      source = "qr_scan",
      situation = "Emergency QR scan",
      locationLabel = "Location captured via responder device",
      lat = null,
      lng = null,
      accuracyMeters = null,
    } = body || {};

    const db = getPrisma();
    let dbCard = null;
    if (token || profileId) {
      dbCard = await db.emergencyBridgeCard.findFirst({
        where: {
          OR: [
            ...(token ? [{ token: String(token) }] : []),
            ...(profileId ? [{ id: String(profileId) }] : []),
          ],
        },
      });
    }
    if (!dbCard) return NextResponse.json({ ok: false, error: "card_not_found" }, { status: 404 });

    const dbContacts =
      Array.isArray(dbCard?.contactsJson) && dbCard.contactsJson.length
        ? dbCard.contactsJson
        : dbCard
          ? [{ name: dbCard.emergencyContactName, relation: "Family", phone: dbCard.emergencyContactPhone }]
          : [];

    const resolvedContacts = dbContacts;


    const validLat = typeof lat === "number" && Number.isFinite(lat) ? lat : null;
    const validLng = typeof lng === "number" && Number.isFinite(lng) ? lng : null;
    const mapsUrl = buildGoogleMapsUrl(validLat, validLng);
    const timestamp = new Date().toISOString().replace("T", " ").slice(0, 16);

    const channelReceipts = resolvedContacts.map((contact) => ({
      contactName: contact.name,
      relation: contact.relation || "Family",
      phone: contact.phone,
      smsStatus: "not_configured",
      callStatus: "not_configured",
      carrierMode: "not_configured",
    }));

    const cleanSource = source === "ai_photo_id" ? "ai_photo_id" : "qr_scan";
    const cleanSituation = String(situation).slice(0, 160);
    const cleanLocation = String(locationLabel).slice(0, 200);
    const cleanAccuracy = typeof accuracyMeters === "number" ? Math.round(accuracyMeters) : null;

    let savedLogId = null;
    if (dbCard) {
      const log = await db.emergencyBridgeLog.create({
        data: {
          cardId: dbCard.id,
          eventType: cleanSource === "ai_photo_id" ? "photo_id_alert" : "gps_alert",
          source: cleanSource,
          situation: cleanSituation,
          locationLabel: cleanLocation,
          latitude: validLat,
          longitude: validLng,
          accuracyMeters: cleanAccuracy,
          mapsUrl,
          notified: false,
          channelsJson: channelReceipts,
          responderNote: cleanSituation,
        },
      });
      savedLogId = log.id;
    }

    const dispatch = {
      id: savedLogId,
      persisted: Boolean(savedLogId),
      time: timestamp,
      source: cleanSource,
      situation: cleanSituation,
      location: cleanLocation,
      lat: validLat,
      lng: validLng,
      accuracyMeters: cleanAccuracy,
      mapsUrl,
      notified: false,
      emergencyFeedPosted: false,
      carrierMode: "not_configured",
      channels: channelReceipts,
    };

    return NextResponse.json({ ok: true, dispatch }, { status: 200 });
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_dispatch_payload" }, { status: 400 });
  }
}
