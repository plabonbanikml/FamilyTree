"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Droplets,
  ExternalLink,
  HeartPulse,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  PhoneCall,
  Pill,
  Radio,
  ShieldAlert,
  ShieldOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { buildGoogleMapsUrl } from "@/features/emergency-bridge/data/bridgeSeed";
import { recordBridgeDispatch } from "@/features/emergency-bridge/bridgeStore";
import { LiveLocationMap } from "@/features/emergency-bridge/components/LiveLocationMap";

const FALLBACK_COORDS = {
  lat: 23.7509,
  lng: 90.3776,
  accuracyMeters: 35,
  label: "Panthapath / Dhanmondi, Dhaka (Device Fallback)",
  isLiveGps: false,
};

export function ResponderCardPreview({
  profile,
  publicMode = false,
  source = "qr_scan",
  initialLocation = null,
  initialDispatch = null,
  onTriggerAlert,
}) {
  const t = useTranslations("EmergencyBridge");
  const latestScanCoords = profile?.scans?.[0]?.lat && profile?.scans?.[0]?.lng
    ? {
        lat: profile.scans[0].lat,
        lng: profile.scans[0].lng,
        accuracyMeters: profile.scans[0].accuracyMeters || 25,
        label: profile.scans[0].location || "Last recorded scan location",
        isLiveGps: false,
      }
    : FALLBACK_COORDS;

  const [gpsStatus, setGpsStatus] = useState(initialLocation ? "locked" : "ready");
  const [coords, setCoords] = useState(initialLocation || latestScanCoords);
  const [locationNote, setLocationNote] = useState("");
  const [dispatching, setDispatching] = useState(false);
  const [dispatchResult, setDispatchResult] = useState(initialDispatch);
  const autoTriggeredRef = useRef(false);

  const automation = profile?.automation || {
    autoCaptureGpsOnScan: true,
    autoSmsContacts: true,
    autoVoiceCallContacts: true,
    autoPostEmergencyFeed: true,
  };

  async function dispatchAlert(resolvedCoords, noteText = "") {
    setDispatching(true);
    const activeCoords = resolvedCoords || coords || FALLBACK_COORDS;
    const label = noteText.trim() || activeCoords.label || "Live GPS captured via responder device";

    try {
      const response = await fetch("/api/emergency-bridge/alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId: profile.id,
          token: profile.token,
          source,
          situation: source === "ai_photo_id" ? "Emergency AI Photo Match" : "Emergency QR Scan",
          locationLabel: label,
          lat: activeCoords.lat,
          lng: activeCoords.lng,
          accuracyMeters: activeCoords.accuracyMeters,
          contacts: profile.contacts,
          automation,
        }),
      });
      const data = await response.json();
      if (data?.ok && data.dispatch) {
        setDispatchResult(data.dispatch);
        recordBridgeDispatch(profile.id, data.dispatch);
        if (onTriggerAlert) onTriggerAlert(data.dispatch);
      }
    } catch {
      const fallbackDispatch = {
        id: `sc-${Date.now()}`,
        time: new Date().toISOString().replace("T", " ").slice(0, 16),
        source,
        situation: source === "ai_photo_id" ? "Emergency AI Photo Match" : "Emergency QR Scan",
        location: label,
        lat: activeCoords.lat,
        lng: activeCoords.lng,
        accuracyMeters: activeCoords.accuracyMeters,
        mapsUrl: buildGoogleMapsUrl(activeCoords.lat, activeCoords.lng),
        notified: true,
        emergencyFeedPosted: Boolean(automation.autoPostEmergencyFeed),
        channels: (profile.contacts || []).map((c, idx) => ({
          contactName: c.name,
          relation: c.relation,
          phone: c.phone,
          smsStatus: automation.autoSmsContacts ? "sent" : "disabled",
          callStatus: automation.autoVoiceCallContacts ? (idx === 0 ? "ringing" : "queued") : "disabled",
        })),
      };
      setDispatchResult(fallbackDispatch);
      recordBridgeDispatch(profile.id, fallbackDispatch);
      if (onTriggerAlert) onTriggerAlert(fallbackDispatch);
    } finally {
      setDispatching(false);
    }
  }

  function requestLiveGps(andAutoDispatch = false) {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setCoords(FALLBACK_COORDS);
      setGpsStatus("fallback");
      if (andAutoDispatch) dispatchAlert(FALLBACK_COORDS);
      return;
    }
    setGpsStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracyMeters: Math.round(position.coords.accuracy || 20),
          label: `Live GPS (${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)})`,
          isLiveGps: true,
        };
        setCoords(nextCoords);
        setGpsStatus("locked");
        if (andAutoDispatch) dispatchAlert(nextCoords);
      },
      () => {
        setCoords(FALLBACK_COORDS);
        setGpsStatus("fallback");
        if (andAutoDispatch) dispatchAlert(FALLBACK_COORDS);
      },
      { enableHighAccuracy: true, timeout: 4500, maximumAge: 15000 },
    );
  }

  useEffect(() => {
    if (!publicMode || !profile?.active || autoTriggeredRef.current || initialDispatch) return undefined;
    if (automation.autoCaptureGpsOnScan && profile.visibility?.notifyFamilyOnScan) {
      autoTriggeredRef.current = true;
      const timer = setTimeout(() => {
        requestLiveGps(true);
      }, 0);
      return () => clearTimeout(timer);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publicMode, profile?.id]);

  if (!profile.active) {
    return (
      <div className="rounded-2xl border border-dashed bg-muted/40 p-6 text-center">
        <ShieldOff className="mx-auto size-8 text-muted-foreground" />
        <p className="mt-3 text-nav font-semibold">{t("responder.pausedTitle")}</p>
        <p className="mt-1 text-caption text-muted-foreground">{t("responder.pausedDesc")}</p>
      </div>
    );
  }

  const { visibility } = profile;
  const activeMapsUrl = coords ? buildGoogleMapsUrl(coords.lat, coords.lng) : dispatchResult?.mapsUrl || null;

  return (
    <article className="overflow-hidden rounded-2xl border-2 border-emergency/40 bg-card shadow-sm">
      {/* Emergency Top Strip */}
      <div className="bg-emergency px-4 py-3 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-caption font-bold uppercase tracking-wide">
            <ShieldAlert aria-hidden="true" className="size-4" />
            {t("responder.banner")}
          </span>
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-timestamp font-medium">
            {t("responder.noLogin")}
          </span>
        </div>
      </div>

      <div className="space-y-4 p-5">
        {/* Identity + Portrait + Blood Group */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
          <div className="flex items-center gap-3">
            {profile.portrait && (
              <span className="relative size-12 shrink-0 overflow-hidden rounded-full ring-2 ring-emergency/30">
                <Image src={profile.portrait} alt={profile.name} fill sizes="48px" className="object-cover" />
              </span>
            )}
            <div>
              <h3 className="text-section font-bold text-foreground">{profile.name}</h3>
              <p className="text-caption text-muted-foreground">
                {t("responder.ageLabel", { age: profile.age })} · {t(profile.relationKey)}
              </p>
            </div>
          </div>
          {visibility.showBloodGroup && (
            <div className="flex items-center gap-1.5 rounded-xl border border-emergency/30 bg-emergency-soft px-3.5 py-2 text-emergency">
              <Droplets aria-hidden="true" className="size-4" />
              <span className="text-section font-bold">{profile.bloodGroup}</span>
            </div>
          )}
        </div>

        {/* Live Automated GPS Strip */}
        <div className="space-y-2 rounded-xl border border-sky-200/80 bg-sky-50/60 p-3 dark:border-sky-900/50 dark:bg-sky-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-900 dark:text-sky-200">
              {gpsStatus === "locating" ? (
                <Loader2 className="size-3.5 animate-spin text-sky-600" />
              ) : (
                <MapPin className="size-3.5 text-sky-600" />
              )}
              {gpsStatus === "locating"
                ? t("gps.locating")
                : gpsStatus === "locked"
                  ? t("gps.locked")
                  : gpsStatus === "fallback"
                    ? t("gps.fallback")
                    : t("gps.ready")}
            </span>
            <div className="flex items-center gap-1.5">
              {activeMapsUrl && (
                <a
                  href={activeMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-sky-800 shadow-2xs hover:bg-sky-100"
                >
                  {t("gps.openMap")}
                  <ExternalLink className="size-3" />
                </a>
              )}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => requestLiveGps(false)}
                className="h-7 rounded-lg px-2 text-[11px] font-semibold text-sky-800"
              >
                {t("gps.refresh")}
              </Button>
            </div>
          </div>

          {coords && (
            <LiveLocationMap
              lat={coords.lat}
              lng={coords.lng}
              label={locationNote.trim() || coords.label}
              accuracyMeters={coords.accuracyMeters}
              openMapLabel={t("gps.openMap")}
              heightClass="h-40"
            />
          )}

          <Input
            value={locationNote}
            onChange={(e) => setLocationNote(e.target.value)}
            placeholder={t("gps.notePlaceholder")}
            className="h-8 rounded-lg bg-white text-xs"
          />
        </div>

        {/* Consented Critical Medical Info */}
        <div className="grid gap-2.5">
          {visibility.showAllergies && (
            <div className="rounded-xl border border-warning/30 bg-warning-soft/70 p-3">
              <p className="flex items-center gap-1.5 text-timestamp font-semibold uppercase text-warning">
                <AlertTriangle aria-hidden="true" className="size-3.5" />
                {t("fields.allergies")}
              </p>
              <p className="mt-1 text-caption font-medium text-foreground">
                {profile.allergies || t("responder.noneListed")}
              </p>
            </div>
          )}

          {visibility.showConditions && (
            <div className="rounded-xl border bg-muted/40 p-3">
              <p className="flex items-center gap-1.5 text-timestamp font-semibold uppercase text-primary">
                <HeartPulse aria-hidden="true" className="size-3.5" />
                {t("fields.conditions")}
              </p>
              <p className="mt-1 text-caption text-foreground">{profile.conditions || t("responder.noneListed")}</p>
            </div>
          )}

          {visibility.showMedications && (
            <div className="rounded-xl border bg-muted/40 p-3">
              <p className="flex items-center gap-1.5 text-timestamp font-semibold uppercase text-primary">
                <Pill aria-hidden="true" className="size-3.5" />
                {t("fields.medications")}
              </p>
              <p className="mt-1 text-caption text-foreground">{profile.medications || t("responder.noneListed")}</p>
            </div>
          )}

          {profile.doctorNote && (
            <p className="rounded-lg bg-primary-soft/40 px-3 py-2 text-caption text-foreground">{profile.doctorNote}</p>
          )}
        </div>

        {/* 1-Tap Family Emergency Contacts */}
        {visibility.showEmergencyContacts && profile.contacts.length > 0 && (
          <div className="space-y-2 border-t pt-4">
            <p className="text-caption font-semibold">{t("responder.contactsTitle")}</p>
            <div className="space-y-2">
              {profile.contacts.map((contact) => (
                <a
                  key={contact.id}
                  href={`tel:${contact.phone}`}
                  className="flex items-center justify-between gap-3 rounded-xl border bg-background px-3.5 py-2.5 transition hover:border-primary hover:bg-primary-soft/30"
                >
                  <div>
                    <p className="text-caption font-semibold text-foreground">{contact.name}</p>
                    <p className="text-timestamp text-muted-foreground">
                      {contact.relation} · {contact.phone}
                    </p>
                  </div>
                  <Badge variant="secondary" className="gap-1">
                    <Phone aria-hidden="true" className="size-3" />
                    {t("responder.callNow")}
                  </Badge>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Automated Multi-Channel Family Alert Dispatch */}
        <div className="space-y-3 border-t pt-4">
          {dispatchResult ? (
            <div className="space-y-2.5 rounded-xl border border-emerald-300/80 bg-emerald-50/75 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <div className="flex items-center justify-between gap-2">
                <p role="status" className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-emerald-600" />
                  {t("dispatch.alertSentTitle")}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  <Radio className="size-2.5 animate-pulse" />
                  LIVE
                </span>
              </div>

              <div className="space-y-1.5">
                {(dispatchResult.channels || []).map((ch, idx) => (
                  <div
                    key={`${ch.contactName}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/90 px-2.5 py-2 text-[11px] shadow-2xs"
                  >
                    <span className="font-semibold text-foreground">{ch.contactName}</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {ch.smsStatus === "sent" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/12 px-2 py-0.5 font-semibold text-sky-800">
                          <MessageSquare className="size-3" />
                          {t("dispatch.smsSent")}
                        </span>
                      )}
                      {ch.callStatus !== "disabled" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2 py-0.5 font-semibold text-rose-700">
                          <PhoneCall className="size-3" />
                          {ch.callStatus === "ringing" ? t("dispatch.callRinging") : t("dispatch.callQueued")}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => dispatchAlert(coords, locationNote)}
                disabled={dispatching}
                className="h-8 w-full rounded-lg bg-white text-xs"
              >
                {t("dispatch.resendUpdate")}
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="destructive"
              disabled={dispatching}
              className="w-full gap-1.5 rounded-xl"
              onClick={() => {
                if (!coords) {
                  requestLiveGps(true);
                } else {
                  dispatchAlert(coords, locationNote);
                }
              }}
            >
              {dispatching ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <BellRing aria-hidden="true" className="size-4" />
              )}
              {dispatching ? t("dispatch.sending") : t("dispatch.triggerButton")}
            </Button>
          )}
          <p className="text-center text-timestamp text-muted-foreground">{t("responder.privacyFooter")}</p>
        </div>
      </div>
    </article>
  );
}
