"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  Camera,
  Loader2,
  MapPin,
  ScanFace,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Upload,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const SITUATIONS = ["accident", "hospital", "unconscious", "elder"];

export function EmergencyPhotoIdentifyClient() {
  const t = useTranslations("EmergencyBridge");

  const [photoUrl, setPhotoUrl] = useState(null);
  const [photoLabel, setPhotoLabel] = useState("");
  const [situation, setSituation] = useState("accident");
  const [locationNote, setLocationNote] = useState("");
  const [coords, setCoords] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const [phase, setPhase] = useState("idle"); // idle | scanning | matched | blocked

  function captureGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setCoords(null);
      return Promise.resolve(null);
    }
    setGpsLoading(true);
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracyMeters: Math.round(pos.coords.accuracy || 18),
            label: `Live GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`,
          };
          setCoords(next);
          setGpsLoading(false);
          resolve(next);
        },
        () => {
          setCoords(null);
          setGpsLoading(false);
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 4000, maximumAge: 10000 },
      );
    });
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    setPhotoUrl(url);
    setPhotoLabel(file.name);
    setPhase("idle");
  }

  function runIdentification() {
    if (!photoUrl) return;
    setPhase("blocked");
  }

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-sm font-bold text-primary">
          <span className="flex size-8 items-center justify-center rounded-xl bg-red-500/12 text-red-600">
            <ScanFace aria-hidden="true" className="size-4" />
          </span>
          FamilyTree · {t("photoId.portalBrand")}
        </span>
        <Link
          href="/emergency-bridge"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          {t("responder.backToApp")}
        </Link>
      </div>

      {/* Hero Header */}
      <header className="rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-red-500/12 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
            <ShieldAlert className="size-3" />
            {t("photoId.emergencyOnlyBadge")}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            <Sparkles className="size-3" />
            {t("photoId.consentFirstBadge")}
          </span>
        </div>
        <h1 className="mt-2.5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {t("photoId.portalTitle")}
        </h1>
        <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted-foreground">
          {t("photoId.portalSubtitle")}
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        {/* LEFT: Upload / Camera + GPS + Situation */}
        <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
          <CardContent className="space-y-4 p-5">
            <h2 className="text-sm font-bold text-foreground">{t("photoId.step1Title")}</h2>

            {/* Upload / Preview Zone */}
            <div className="overflow-hidden rounded-2xl border-2 border-dashed border-primary/25 bg-[#FAF7F2] p-4 text-center">
              {photoUrl ? (
                <div className="space-y-3">
                  <div className="relative mx-auto size-40 overflow-hidden rounded-2xl border-2 border-primary/30 shadow-sm">
                    <Image src={photoUrl} alt={photoLabel} fill sizes="160px" className="object-cover" unoptimized={photoUrl.startsWith("blob:")} />
                    {phase === "scanning" && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-white">
                        <Loader2 className="size-7 animate-spin" />
                        <span className="mt-2 text-[11px] font-semibold">{t("photoId.scanning")}</span>
                      </div>
                    )}
                  </div>
                  <p className="truncate text-xs font-medium text-muted-foreground">{photoLabel}</p>
                </div>
              ) : (
                <div className="py-6">
                  <ScanFace className="mx-auto size-10 text-primary/60" />
                  <p className="mt-2 text-xs font-semibold text-foreground">{t("photoId.dropHint")}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{t("photoId.privacyNotice")}</p>
                </div>
              )}

              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-2xs hover:bg-primary/90">
                  <Camera className="size-3.5" />
                  {t("photoId.takePhoto")}
                  <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={handleFileChange} />
                </label>
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-white px-3.5 text-xs font-semibold text-foreground hover:bg-secondary-surface">
                  <Upload className="size-3.5" />
                  {t("photoId.uploadPhoto")}
                  <input type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
                </label>
              </div>
            </div>

            {/* Situation + GPS */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">{t("photoId.situationLabel")}</label>
                <Select value={situation} onValueChange={setSituation}>
                  <SelectTrigger className="w-full rounded-xl text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SITUATIONS.map((key) => (
                      <SelectItem key={key} value={key}>
                        {t(`photoId.situations.${key}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">{t("photoId.landmarkLabel")}</label>
                <Input
                  value={locationNote}
                  onChange={(e) => setLocationNote(e.target.value)}
                  placeholder={t("gps.notePlaceholder")}
                  className="rounded-xl text-xs"
                />
              </div>
            </div>

            {/* GPS Button */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200/80 bg-sky-50/60 px-3 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-sky-900">
                <MapPin className="size-3.5 text-sky-600" />
                {coords
                  ? `${coords.lat.toFixed(4)}° N, ${coords.lng.toFixed(4)}° E`
                  : t("photoId.autoGpsOnMatch")}
              </span>
              <Button type="button" size="sm" variant="ghost" onClick={captureGps} disabled={gpsLoading} className="h-7 text-xs text-sky-800">
                {gpsLoading ? <Loader2 className="size-3.5 animate-spin" /> : t("gps.captureNow")}
              </Button>
            </div>

            <Button
              type="button"
              variant="destructive"
              disabled={!photoUrl || phase === "scanning"}
              onClick={runIdentification}
              className="h-11 w-full gap-2 rounded-xl text-xs font-bold"
            >
              {phase === "scanning" ? <Loader2 className="size-4 animate-spin" /> : <ScanFace className="size-4" />}
              {phase === "scanning" ? t("photoId.scanning") : t("photoId.identifyAndAlert")}
            </Button>
          </CardContent>
        </Card>

        {/* RIGHT: Match Result -> Unlocked Emergency QR Card + Auto-Dispatched Family Alert */}
        <div className="space-y-4">
          {phase === "blocked" ? (
            <Card className="rounded-2xl border border-amber-300 bg-amber-50/75 shadow-2xs">
              <CardContent className="space-y-3 p-8 text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-800">
                  <ShieldOff className="size-7" />
                </div>
                <h2 className="text-base font-bold text-foreground">{t("photoId.blockedTitle")}</h2>
                <p className="mx-auto max-w-md text-xs leading-relaxed text-muted-foreground">
                  {t("photoId.aiUnavailable")}
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card className="rounded-2xl border border-dashed border-border bg-surface shadow-2xs">
              <CardContent className="space-y-4 p-8 text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                  <ShieldCheck className="size-7" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">{t("photoId.awaitingTitle")}</h2>
                  <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
                    {t("photoId.awaitingDesc")}
                  </p>
                </div>
                <ol className="mx-auto max-w-sm space-y-2 text-left text-xs text-muted-foreground">
                  <li className="rounded-xl bg-secondary-surface/70 px-3 py-2">1. {t("photoId.guard1")}</li>
                  <li className="rounded-xl bg-secondary-surface/70 px-3 py-2">2. {t("photoId.guard2")}</li>
                  <li className="rounded-xl bg-secondary-surface/70 px-3 py-2">3. {t("photoId.guard3")}</li>
                </ol>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </main>
  );
}
