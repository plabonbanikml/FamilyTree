"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  Camera,
  Loader2,
  MapPin,
  ScanFace,
  ShieldAlert,
  Sparkles,
  Upload,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { PhotoIdentifyResultPanel } from "@/features/emergency-bridge/components/PhotoIdentifyResultPanel";

const SITUATIONS = ["accident", "hospital", "unconscious", "elder"];

export function EmergencyPhotoIdentifyClient() {
  const t = useTranslations("EmergencyBridge");
  const prevUrlRef = useRef(null);

  const [cards, setCards] = useState([]);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoLabel, setPhotoLabel] = useState("");
  const [targetHintId, setTargetHintId] = useState(null);
  const [situation, setSituation] = useState("accident");
  const [locationNote, setLocationNote] = useState("");
  const [coords, setCoords] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const [phase, setPhase] = useState("idle"); // idle | scanning | matched | blocked
  const [matchedCard, setMatchedCard] = useState(null);
  const [matchMeta, setMatchMeta] = useState(null);
  const [blockReason, setBlockReason] = useState(null);
  const [autoDispatch, setAutoDispatch] = useState(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/emergency-bridge", { cache: "no-store" })
      .then(async (res) => {
        if (!alive || !res.ok) return;
        const data = await res.json();
        if (Array.isArray(data?.cards)) setCards(data.cards);
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    };
  }, []);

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
            label: `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`,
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
        { enableHighAccuracy: true, timeout: 4000, maximumAge: 10000 }
      );
    });
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    const url = URL.createObjectURL(file);
    prevUrlRef.current = url;
    setPhotoUrl(url);
    setPhotoFile(file);
    setPhotoLabel(file.name);
    const optedIn = cards.find((c) => c.aiPhotoIdEnabled) || cards[0];
    setTargetHintId((curr) => curr || optedIn?.id || null);
    setPhase("idle");
    setMatchedCard(null);
    setAutoDispatch(null);
  }

  async function runIdentification() {
    if (!photoUrl || !photoFile || !targetHintId) return;
    setPhase("scanning");
    const activeCoords = await captureGps();
    try {
      const formData = new FormData();
      formData.append("cardId", targetHintId);
      formData.append("photo", photoFile);
      const response = await fetch("/api/emergency-bridge/photo-identify", {
        method: "POST",
        body: formData,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.matched) {
        setMatchedCard(null);
        setMatchMeta(data || null);
        setBlockReason(data?.error || (!response.ok ? "service" : "no_match"));
        setAutoDispatch(null);
        setPhase("blocked");
        return;
      }
      const candidate = cards.find((card) => card.id === data.cardId);
      if (!candidate) {
        setMatchedCard(null);
        setMatchMeta(null);
        setBlockReason("no_match");
        setPhase("blocked");
        return;
      }
      setMatchedCard(candidate);
      setMatchMeta({
        similarity:
          typeof data.similarity === "number"
            ? data.similarity
            : (data.confidence ?? null),
        confidence: data.confidence ?? null,
        threshold: data.threshold ?? null,
        model: data.model || "buffalo_l",
        engine: data.engine || "insightface",
        biometric: data.biometric === true,
      });
      setBlockReason(null);
      const dispatchResponse = await fetch("/api/emergency-bridge/alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: candidate.token,
          source: "ai_photo_id",
          situation: t(`photoId.situations.${situation}`),
          locationLabel: locationNote.trim(),
          lat: activeCoords?.lat ?? null,
          lng: activeCoords?.lng ?? null,
          accuracyMeters: activeCoords?.accuracyMeters ?? null,
          dispatchKey: globalThis.crypto?.randomUUID?.() || undefined,
        }),
      });
      const dispatchData = await dispatchResponse.json().catch(() => null);
      setAutoDispatch(
        dispatchData?.ok && dispatchData.dispatch
          ? dispatchData.dispatch
          : null
      );
      setPhase("matched");
    } catch {
      setMatchedCard(null);
      setMatchMeta(null);
      setBlockReason("localPhotoServiceOffline");
      setAutoDispatch(null);
      setPhase("blocked");
    }
  }

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const matchedUrl = matchedCard ? `${origin}/bridge/${matchedCard.token}` : "";

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-sm font-bold text-primary">
          <span className="flex size-8 items-center justify-center rounded-xl bg-destructive/12 text-destructive">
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

      <header className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-destructive/12 px-2.5 py-0.5 text-[0.72rem] font-bold text-destructive">
            <ShieldAlert aria-hidden="true" className="size-3" />
            {t("photoId.emergencyOnlyBadge")}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[0.72rem] font-semibold text-primary">
            <Sparkles aria-hidden="true" className="size-3" />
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
        {/* Form Card — semantic Dark-Mode-safe surfaces */}
        <Card className="rounded-2xl border border-border bg-card shadow-xs">
          <CardContent className="space-y-4 p-5">
            <h2 className="text-sm font-bold text-foreground">
              {t("photoId.step1Title")}
            </h2>

            <div className="overflow-hidden rounded-2xl border-2 border-dashed border-primary/25 bg-secondary-surface/60 p-4 text-center">
              {photoUrl ? (
                <div className="space-y-3">
                  <div className="relative mx-auto size-40 overflow-hidden rounded-2xl border-2 border-primary/30 shadow-sm">
                    <Image
                      src={photoUrl}
                      alt={photoLabel}
                      fill
                      unoptimized
                      sizes="160px"
                      className="object-cover"
                    />
                    {phase === "scanning" && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-foreground/70 text-background">
                        <Loader2 className="size-7 animate-spin" />
                        <span className="mt-2 text-[0.72rem] font-semibold">
                          {t("photoId.scanning")}
                        </span>
                      </div>
                    )}
                  </div>
                  <p className="truncate text-xs font-medium text-muted-foreground">
                    {photoLabel}
                  </p>
                </div>
              ) : (
                <div className="py-6">
                  <ScanFace className="mx-auto size-10 text-primary/65" />
                  <p className="mt-2 text-xs font-semibold text-foreground">
                    {t("photoId.dropHint")}
                  </p>
                  <p className="mt-1 text-[0.72rem] text-muted-foreground">
                    {t("photoId.privacyNotice")}
                  </p>
                </div>
              )}

              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90">
                  <Camera aria-hidden="true" className="size-3.5" />
                  {t("photoId.takePhoto")}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={handleFileChange}
                  />
                </label>
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-foreground hover:bg-secondary-surface">
                  <Upload aria-hidden="true" className="size-3.5" />
                  {t("photoId.uploadPhoto")}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleFileChange}
                  />
                </label>
              </div>
            </div>

            {cards.length > 0 && (
              <div className="space-y-2 rounded-xl border border-border bg-secondary-surface/50 p-3">
                <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("photoId.enrolledMembersTitle")}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {cards.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => setTargetHintId(member.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                        targetHintId === member.id
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-surface text-foreground hover:border-primary/40"
                      }`}
                    >
                      <MemberAvatar
                        person={{ name: member.personName }}
                        className="size-4 text-[0.55rem]"
                        sizes="16px"
                      />
                      <span>{member.personName.split(" ")[0]}</span>
                      {!member.aiPhotoIdEnabled && (
                        <span className="text-[0.65rem] opacity-75">
                          ({t("photoId.optOutTag")})
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  {t("photoId.situationLabel")}
                </label>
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
                <label className="text-xs font-semibold text-foreground">
                  {t("photoId.landmarkLabel")}
                </label>
                <Input
                  value={locationNote}
                  onChange={(e) => setLocationNote(e.target.value)}
                  placeholder={t("gps.notePlaceholder")}
                  className="rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary-surface/60 px-3 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <MapPin aria-hidden="true" className="size-3.5 text-primary" />
                {coords
                  ? `${coords.lat.toFixed(4)}° N, ${coords.lng.toFixed(4)}° E`
                  : t("photoId.autoGpsOnMatch")}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={captureGps}
                disabled={gpsLoading}
                className="h-7 rounded-lg text-xs"
              >
                {gpsLoading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  t("gps.captureNow")
                )}
              </Button>
            </div>

            <Button
              type="button"
              variant="destructive"
              disabled={!photoUrl || phase === "scanning"}
              onClick={runIdentification}
              className="h-11 w-full gap-2 rounded-xl text-xs font-bold"
            >
              {phase === "scanning" ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <ScanFace aria-hidden="true" className="size-4" />
              )}
              {phase === "scanning"
                ? t("photoId.scanning")
                : t("photoId.identifyAndAlert")}
            </Button>
          </CardContent>
        </Card>

        {/* Results Panel */}
        <PhotoIdentifyResultPanel
          phase={phase}
          matchedCard={matchedCard}
          matchedUrl={matchedUrl}
          matchMeta={matchMeta}
          blockReason={blockReason}
          coords={coords}
          autoDispatch={autoDispatch}
        />
      </div>
    </main>
  );
}
