"use client";

import Image from "next/image";
import { usePhotoIdentify } from "@/features/emergency-bridge/hooks/usePhotoIdentify";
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
  const {
    cards,
    photoUrl,
    photoLabel,
    targetHintId,
    setTargetHintId,
    situation,
    setSituation,
    locationNote,
    setLocationNote,
    coords,
    gpsLoading,
    phase,
    matchedCard,
    matchMeta,
    blockReason,
    autoDispatch,
    matchedUrl,
    captureGps,
    handleFileChange,
    runIdentification,
  } = usePhotoIdentify(t);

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
