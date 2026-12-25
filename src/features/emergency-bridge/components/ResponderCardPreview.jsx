"use client";

import { useEffect, useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import {
  Droplets,
  Loader2,
  MapPin,
  ShieldAlert,
  ShieldOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { LiveLocationMap } from "@/features/emergency-bridge/components/LiveLocationMap";
import { ResponderMedicalSections } from "@/features/emergency-bridge/components/ResponderMedicalSections";
import { ResponderDispatchPanel } from "@/features/emergency-bridge/components/ResponderDispatchPanel";

export function ResponderCardPreview({
  card,
  publicMode = false,
  source = "qr_scan",
  initialLocation = null,
  initialDispatch = null,
  onDispatched,
}) {
  const t = useTranslations("EmergencyBridge");
  const format = useFormatter();

  const latestLog = Array.isArray(card?.logs) ? card.logs[0] : null;
  const startingCoords =
    initialLocation ||
    (typeof latestLog?.latitude === "number" &&
    typeof latestLog?.longitude === "number"
      ? {
          lat: latestLog.latitude,
          lng: latestLog.longitude,
          accuracyMeters: latestLog.accuracyMeters || 25,
          label: latestLog.locationLabel || "",
        }
      : null);

  const [gpsStatus, setGpsStatus] = useState(
    initialLocation ? "locked" : "ready"
  );
  const [coords, setCoords] = useState(startingCoords);
  const [locationNote, setLocationNote] = useState("");
  const [dispatching, setDispatching] = useState(false);
  const [dispatchResult, setDispatchResult] = useState(initialDispatch);
  const autoTriggeredRef = useRef(false);

  const visibility = card?.visibility || {
    showBloodGroup: true,
    showAllergies: true,
    showConditions: true,
    showMedications: true,
    showEmergencyContacts: true,
    notifyFamilyOnScan: true,
  };
  const automation = card?.automation || {
    autoCaptureGpsOnScan: true,
    autoNotifyFamilyInApp: true,
    autoPostEmergencyFeed: true,
  };
  const contacts = Array.isArray(card?.contacts) ? card.contacts : [];

  async function dispatchAlert(resolvedCoords, noteText = "") {
    if (!card?.token) return;
    setDispatching(true);
    const activeCoords = resolvedCoords || coords;
    const label = noteText.trim() || activeCoords?.label || "";
    if (!activeCoords) setGpsStatus("fallback");
    try {
      const response = await fetch("/api/emergency-bridge/alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: card.token,
          source,
          situation:
            source === "ai_photo_id"
              ? "Emergency AI Photo Match"
              : "Emergency QR Scan",
          locationLabel: label,
          lat: activeCoords?.lat ?? null,
          lng: activeCoords?.lng ?? null,
          accuracyMeters: activeCoords?.accuracyMeters ?? null,
          dispatchKey: globalThis.crypto?.randomUUID?.() || undefined,
        }),
      });
      const data = await response.json();
      if (data?.ok && data.dispatch) {
        setDispatchResult(data.dispatch);
        onDispatched?.(data.dispatch);
      }
    } catch {
      // Quietly fail if offline
    } finally {
      setDispatching(false);
    }
  }

  function requestLiveGps(andAutoDispatch = false) {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setCoords(null);
      setGpsStatus("fallback");
      if (andAutoDispatch) dispatchAlert(null);
      return;
    }
    setGpsStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracyMeters: Math.round(position.coords.accuracy || 20),
          label: `${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`,
        };
        setCoords(nextCoords);
        setGpsStatus("locked");
        if (andAutoDispatch) dispatchAlert(nextCoords);
      },
      () => {
        setCoords(null);
        setGpsStatus("fallback");
        if (andAutoDispatch) dispatchAlert(null);
      },
      { enableHighAccuracy: true, timeout: 4500, maximumAge: 15000 }
    );
  }

  useEffect(() => {
    if (
      !publicMode ||
      !card?.active ||
      autoTriggeredRef.current ||
      initialDispatch
    ) {
      return undefined;
    }
    if (automation.autoCaptureGpsOnScan && visibility.notifyFamilyOnScan) {
      autoTriggeredRef.current = true;
      const timer = setTimeout(() => requestLiveGps(true), 0);
      return () => clearTimeout(timer);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publicMode, card?.id]);

  if (!card?.active) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-secondary-surface/50 p-6 text-center">
        <ShieldOff className="mx-auto size-8 text-muted-foreground" />
        <p className="mt-3 text-nav font-semibold text-foreground">
          {t("responder.pausedTitle")}
        </p>
        <p className="mt-1 text-caption text-muted-foreground">
          {t("responder.pausedDesc")}
        </p>
      </div>
    );
  }

  const showContacts =
    visibility.showEmergencyContacts !== false &&
    visibility.showContacts !== false;

  return (
    <article className="overflow-hidden rounded-2xl border-2 border-destructive/35 bg-card shadow-sm">
      {/* Emergency Header Strip */}
      <div className="bg-destructive px-4 py-3 text-destructive-foreground">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-caption font-bold uppercase tracking-wide">
            <ShieldAlert aria-hidden="true" className="size-4" />
            {t("responder.banner")}
          </span>
          <span className="rounded-full bg-background/20 px-2.5 py-0.5 text-timestamp font-medium">
            {t("responder.noLogin")}
          </span>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Identity + Blood Group */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <MemberAvatar
              person={{ name: card.personName }}
              className="size-12 border-2 border-destructive/25"
              sizes="48px"
            />
            <div>
              <h3 className="text-section font-bold text-foreground">
                {card.personName}
              </h3>
              <p className="text-caption text-muted-foreground">
                {card.age ? `${t("responder.ageLabel", { age: format.number(card.age) })} · ` : ""}
                {card.relationLabel || ""}
              </p>
            </div>
          </div>
          {visibility.showBloodGroup !== false && card.bloodGroup && (
            <div className="flex items-center gap-1.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2 text-destructive">
              <Droplets aria-hidden="true" className="size-4" />
              <span className="text-section font-bold">{card.bloodGroup}</span>
            </div>
          )}
        </div>

        {/* GPS Location Section (semantic Dark-Mode-safe surface) */}
        <div className="space-y-2.5 rounded-xl border border-border bg-secondary-surface/50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
              {gpsStatus === "locating" ? (
                <Loader2 className="size-3.5 animate-spin text-primary" />
              ) : (
                <MapPin className="size-3.5 text-primary" />
              )}
              {gpsStatus === "locating"
                ? t("gps.locating")
                : gpsStatus === "locked"
                  ? t("gps.locked")
                  : gpsStatus === "fallback"
                    ? t("gps.fallback")
                    : t("gps.ready")}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => requestLiveGps(false)}
              className="h-7 rounded-lg px-2.5 text-[0.72rem]"
            >
              {t("gps.refresh")}
            </Button>
          </div>

          {coords ? (
            <LiveLocationMap
              lat={coords.lat}
              lng={coords.lng}
              label={locationNote.trim() || coords.label}
              accuracyMeters={coords.accuracyMeters}
              openMapLabel={t("gps.openMap")}
              heightClass="h-36"
            />
          ) : (
            <p className="rounded-lg border border-dashed border-border px-3 py-2 text-caption text-muted-foreground">
              {t("gps.fallback")}
            </p>
          )}

          <Input
            value={locationNote}
            onChange={(e) => setLocationNote(e.target.value)}
            placeholder={t("gps.notePlaceholder")}
            className="h-9 rounded-lg bg-surface text-xs"
          />
        </div>

        <ResponderMedicalSections
          card={card}
          visibility={visibility}
          contacts={contacts}
          showContacts={showContacts}
        />

        <ResponderDispatchPanel
          dispatchResult={dispatchResult}
          dispatching={dispatching}
          onDispatch={() => dispatchAlert(coords, locationNote)}
        />
      </div>
    </article>
  );
}
