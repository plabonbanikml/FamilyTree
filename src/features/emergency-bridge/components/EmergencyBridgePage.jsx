"use client";

import Image from "next/image";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import {
  Activity,
  ArrowRight,
  BellRing,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  MessageSquare,
  PauseCircle,
  PhoneCall,
  PlayCircle,
  QrCode,
  Radio,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { generateBridgeToken } from "@/features/emergency-bridge/data/bridgeSeed";
import { recordBridgeDispatch, updateBridgeProfiles, useBridgeStore } from "@/features/emergency-bridge/bridgeStore";
import { QrCodeGraphic } from "@/features/emergency-bridge/components/QrCodeGraphic";
import { ResponderCardPreview } from "@/features/emergency-bridge/components/ResponderCardPreview";
import { LiveLocationMap } from "@/features/emergency-bridge/components/LiveLocationMap";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export function EmergencyBridgePage() {
  const t = useTranslations("EmergencyBridge");
  const locale = useLocale();
  const profiles = useBridgeStore();

  const [selectedId, setSelectedId] = useState(profiles[0]?.id || "mariam");
  const [selectedScanId, setSelectedScanId] = useState(null);
  const [tab, setTab] = useState("card");
  const [copied, setCopied] = useState(false);

  const profile = profiles.find((entry) => entry.id === selectedId) || profiles[0];

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const publicPath = `/bridge/${profile.token}`;
  const publicUrl = `${origin}/${locale}${publicPath}`;

  function updateProfile(updater) {
    updateBridgeProfiles((all) => all.map((entry) => (entry.id === profile.id ? updater(entry) : entry)));
  }

  function toggleVisibility(field) {
    updateProfile((current) => ({
      ...current,
      visibility: { ...current.visibility, [field]: !current.visibility[field] },
    }));
  }

  function toggleAutomation(field) {
    updateProfile((current) => ({
      ...current,
      automation: { ...(current.automation || {}), [field]: !current.automation?.[field] },
    }));
    toast.success(t("automation.savedToast"));
  }

  function togglePhotoIdConsent() {
    updateProfile((current) => ({
      ...current,
      photoId: {
        ...(current.photoId || {}),
        enabled: !current.photoId?.enabled,
        consentDate: !current.photoId?.enabled ? new Date().toISOString().slice(0, 10) : null,
      },
    }));
    toast.success(t("automation.savedToast"));
  }

  function handleRotateToken() {
    const nextToken = generateBridgeToken(profile.id);
    updateProfile((current) => ({ ...current, token: nextToken }));
    toast.success(t("notices.tokenRotated"));
  }

  function handleToggleActive() {
    const nextActive = !profile.active;
    updateProfile((current) => ({ ...current, active: nextActive }));
    toast.success(nextActive ? t("notices.cardResumed") : t("notices.cardPaused"));
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      toast.success(t("notices.linkCopied"));
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.info(publicUrl);
    }
  }

  async function handleSimulateAutomatedScan() {
    try {
      const res = await fetch("/api/emergency-bridge/alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId: profile.id,
          token: profile.token,
          source: "qr_scan",
          situation: t("scans.simulatedLocation"),
          locationLabel: "Panthapath / Square Hospital ER, Dhaka",
          lat: 23.7529,
          lng: 90.3816,
          accuracyMeters: 18,
          contacts: profile.contacts,
          automation: profile.automation,
        }),
      });
      const data = await res.json();
      if (data?.ok && data.dispatch) {
        recordBridgeDispatch(profile.id, data.dispatch);
        toast.success(t("notices.scanLogged"));
      }
    } catch {
      toast.error("Could not dispatch test scan.");
    }
  }

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-7xl space-y-5 pb-8">
      {/* Compact Cohesive Heirloom Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/80 bg-surface px-5 py-4 shadow-2xs xl:flex-nowrap">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400">
            <QrCode aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground">{t("title")}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                <ShieldCheck aria-hidden="true" className="size-3" />
                {t("eyebrow")}
              </span>
            </div>
            <p className="mt-0.5 max-w-xl text-caption text-muted-foreground">{t("description")}</p>
          </div>
        </div>

        {/* Family Member Selector */}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {profiles.map((member) => (
            <Button
              key={member.id}
              type="button"
              size="sm"
              variant={member.id === profile.id ? "default" : "outline"}
              onClick={() => setSelectedId(member.id)}
              className="h-8 gap-1.5 rounded-xl px-3 text-xs"
            >
              {member.portrait ? (
                <span className="relative size-4 overflow-hidden rounded-full">
                  <Image src={member.portrait} alt={member.name} fill sizes="16px" className="object-cover" />
                </span>
              ) : (
                <UserRound aria-hidden="true" className="size-3.5" />
              )}
              {member.name}
            </Button>
          ))}
        </div>
      </header>

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="overflow-x-auto">
            <TabsList className="h-auto w-max rounded-xl bg-secondary-surface/80 p-1">
              <TabsTrigger value="card" className="rounded-lg px-3.5 py-1.5 text-xs font-semibold">
                <QrCode aria-hidden="true" className="mr-1.5 size-3.5" />
                {t("tabs.card")}
              </TabsTrigger>
              <TabsTrigger value="automation" className="rounded-lg px-3.5 py-1.5 text-xs font-semibold">
                <ScanFace aria-hidden="true" className="mr-1.5 size-3.5" />
                {t("tabs.automation")}
              </TabsTrigger>
              <TabsTrigger value="settings" className="rounded-lg px-3.5 py-1.5 text-xs font-semibold">
                <SlidersHorizontal aria-hidden="true" className="mr-1.5 size-3.5" />
                {t("tabs.settings")}
              </TabsTrigger>
              <TabsTrigger value="scans" className="rounded-lg px-3.5 py-1.5 text-xs font-semibold">
                <Activity aria-hidden="true" className="mr-1.5 size-3.5" />
                {t("tabs.scans", { count: profile.scans.length })}
              </TabsTrigger>
            </TabsList>
          </div>

          <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 rounded-xl border-rose-200 bg-rose-50/50 text-xs font-semibold text-rose-700 hover:bg-rose-100/60">
            <Link href="/bridge/identify">
              <ScanFace className="size-3.5" />
              {t("photoId.openPortalShort")}
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>

        {/* TAB 1: QR CARD & LIVE RESPONDER PREVIEW */}
        <TabsContent value="card" className="mt-0">
          <div className="grid gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            {/* Printable QR Card Panel */}
            <section className="space-y-4 rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-card-heading font-semibold">{t("card.title")}</h2>
                  <p className="mt-0.5 text-caption text-muted-foreground">
                    {t("card.subtitle", { name: profile.name })}
                  </p>
                </div>
                <Badge variant={profile.active ? "secondary" : "destructive"}>
                  {profile.active ? t("card.active") : t("card.paused")}
                </Badge>
              </div>

              {/* Printable Card Visual */}
              <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-primary/25 bg-gradient-to-b from-primary-soft/40 to-background p-6 text-center">
                <p className="text-timestamp font-bold uppercase tracking-widest text-primary">
                  {t("card.printBadge")}
                </p>
                <h3 className="mt-1 text-section font-bold">{profile.name}</h3>
                <p className="text-caption text-muted-foreground">
                  {t(profile.relationKey)} · {t("fields.bloodGroup")}:{" "}
                  <strong className="text-emergency">
                    {profile.visibility.showBloodGroup ? profile.bloodGroup : "—"}
                  </strong>
                </p>

                <div className="mt-5">
                  <QrCodeGraphic
                    value={publicUrl}
                    label={t("card.qrAlt", { name: profile.name })}
                    downloadLabel={t("card.downloadPng")}
                    fileName={`emergency-qr-${profile.id}`}
                  />
                </div>

                <p className="mt-4 max-w-sm text-timestamp text-muted-foreground">{t("card.scanInstruction")}</p>
              </div>

              {/* Token & Action Controls */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-xl border bg-muted/40 px-3 py-2">
                  <code className="min-w-0 flex-1 truncate text-timestamp text-foreground">{publicUrl}</code>
                  <Button type="button" size="sm" variant="ghost" onClick={handleCopyLink}>
                    {copied ? (
                      <Check aria-hidden="true" className="size-3.5 text-success" />
                    ) : (
                      <Copy aria-hidden="true" className="size-3.5" />
                    )}
                    {copied ? t("card.copied") : t("card.copyLink")}
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="default" className="rounded-xl">
                    <Link href={publicPath} target="_blank">
                      <ExternalLink aria-hidden="true" className="size-3.5" />
                      {t("card.openPublicPage")}
                    </Link>
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="rounded-xl" onClick={handleToggleActive}>
                    {profile.active ? (
                      <>
                        <PauseCircle aria-hidden="true" className="size-3.5" />
                        {t("card.pauseCard")}
                      </>
                    ) : (
                      <>
                        <PlayCircle aria-hidden="true" className="size-3.5" />
                        {t("card.resumeCard")}
                      </>
                    )}
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="rounded-xl" onClick={handleRotateToken}>
                    <RefreshCw aria-hidden="true" className="size-3.5" />
                    {t("card.rotateToken")}
                  </Button>
                </div>
              </div>
            </section>

            {/* Live Responder Phone Preview — symmetrical Heirloom framing */}
            <section className="space-y-4 rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-card-heading font-semibold">{t("responder.previewHeading")}</h2>
                  <p className="mt-0.5 text-caption text-muted-foreground">{t("responder.previewSubtitle")}</p>
                </div>
              </div>

              <ResponderCardPreview
                key={profile.id}
                profile={profile}
                onTriggerAlert={() => toast.success(t("notices.scanLogged"))}
              />
            </section>
          </div>
        </TabsContent>

        {/* TAB 2: AUTOMATED GPS, SMS/CALL DISPATCH & AI PHOTO ID */}
        <TabsContent value="automation" className="mt-0">
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Automated Alert Cascade on QR Scan */}
            <section className="space-y-4 rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-700">
                  <Radio className="size-5" />
                </span>
                <div>
                  <h2 className="text-card-heading font-semibold">{t("automation.title")}</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">{t("automation.subtitle")}</p>
                </div>
              </div>

              <div className="space-y-2.5">
                {["autoCaptureGpsOnScan", "autoSmsContacts", "autoVoiceCallContacts", "autoPostEmergencyFeed"].map((key) => (
                  <div
                    key={key}
                    className="flex items-start justify-between gap-4 rounded-xl border border-border/75 bg-background/60 p-3.5"
                  >
                    <div>
                      <p className="text-xs font-bold text-foreground">{t(`automation.toggles.${key}.label`)}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                        {t(`automation.toggles.${key}.desc`)}
                      </p>
                    </div>
                    <Switch
                      checked={Boolean(profile.automation?.[key])}
                      onCheckedChange={() => toggleAutomation(key)}
                      aria-label={t(`automation.toggles.${key}.label`)}
                    />
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-sky-200/80 bg-sky-50/60 p-3.5 text-xs text-sky-950">
                <p className="font-semibold">{t("automation.cascadeTitle")}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-sky-900/80">{t("automation.cascadeDesc")}</p>
              </div>
            </section>

            {/* Future AI: Consent-First Emergency Photo Identification */}
            <section className="space-y-4 rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600">
                    <ScanFace className="size-5" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-card-heading font-semibold">{t("photoId.cardTitle")}</h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        <Sparkles className="size-2.5" />
                        AI READY
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{t("photoId.cardSubtitle")}</p>
                  </div>
                </div>
              </div>

              {/* Opt-in Toggle Row */}
              <div className="flex items-start justify-between gap-4 rounded-xl border border-primary/25 bg-primary-soft/35 p-4">
                <div>
                  <p className="text-xs font-bold text-foreground">{t("photoId.optInLabel")}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{t("photoId.optInDesc")}</p>
                </div>
                <Switch
                  checked={Boolean(profile.photoId?.enabled)}
                  onCheckedChange={togglePhotoIdConsent}
                  aria-label={t("photoId.optInLabel")}
                />
              </div>

              {/* Enrolled Portrait Card */}
              <div className="flex items-center gap-3.5 rounded-xl border border-border/75 bg-background/70 p-3.5">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-xl ring-2 ring-primary/25">
                  {profile.portrait && (
                    <Image src={profile.portrait} alt={profile.name} fill sizes="56px" className="object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-foreground">{profile.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {profile.photoId?.enabled
                      ? t("photoId.enrolledActive", { date: profile.photoId.consentDate || "2026-12-10" })
                      : t("photoId.enrolledOff")}
                  </p>
                </div>
                <Badge variant={profile.photoId?.enabled ? "secondary" : "outline"} className="shrink-0 text-[11px]">
                  {profile.photoId?.enabled ? t("photoId.enabledBadge") : t("photoId.disabledBadge")}
                </Badge>
              </div>

              <ul className="space-y-1.5 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                  <span>{t("photoId.guard1")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                  <span>{t("photoId.guard2")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                  <span>{t("photoId.guard3")}</span>
                </li>
              </ul>

              <Button asChild className="w-full gap-2 rounded-xl">
                <Link href="/bridge/identify">
                  <ScanFace className="size-4" />
                  {t("photoId.openPortal")}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </section>
          </div>
        </TabsContent>

        {/* TAB 3: MEDICAL DETAILS & CONSENT CONTROLS */}
        <TabsContent value="settings" className="mt-0">
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Medical Info Form */}
            <section className="space-y-4 rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
              <div>
                <h2 className="text-card-heading font-semibold">{t("settings.medicalTitle")}</h2>
                <p className="mt-1 text-caption text-muted-foreground">{t("settings.medicalSubtitle")}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-caption font-medium">
                  {t("fields.bloodGroup")}
                  <Select value={profile.bloodGroup} onValueChange={(bloodGroup) => updateProfile((c) => ({ ...c, bloodGroup }))}>
                    <SelectTrigger className="mt-1.5 w-full rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {BLOOD_GROUPS.map((group) => (
                        <SelectItem key={group} value={group}>
                          {group}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>

                <label className="block text-caption font-medium">
                  {t("fields.age")}
                  <Input
                    className="mt-1.5 rounded-xl"
                    type="number"
                    min={1}
                    max={120}
                    value={profile.age}
                    onChange={(e) => updateProfile((c) => ({ ...c, age: Number(e.target.value) || c.age }))}
                  />
                </label>
              </div>

              <label className="block text-caption font-medium">
                {t("fields.allergies")}
                <Input className="mt-1.5 rounded-xl" value={profile.allergies} onChange={(e) => updateProfile((c) => ({ ...c, allergies: e.target.value }))} />
              </label>

              <label className="block text-caption font-medium">
                {t("fields.conditions")}
                <Input className="mt-1.5 rounded-xl" value={profile.conditions} onChange={(e) => updateProfile((c) => ({ ...c, conditions: e.target.value }))} />
              </label>

              <label className="block text-caption font-medium">
                {t("fields.medications")}
                <Textarea className="mt-1.5 min-h-20 rounded-xl" value={profile.medications} onChange={(e) => updateProfile((c) => ({ ...c, medications: e.target.value }))} />
              </label>

              <label className="block text-caption font-medium">
                {t("fields.doctorNote")}
                <Textarea className="mt-1.5 min-h-16 rounded-xl" value={profile.doctorNote} onChange={(e) => updateProfile((c) => ({ ...c, doctorNote: e.target.value }))} />
              </label>
            </section>

            {/* Granular Consent Switches */}
            <section className="space-y-4 rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
              <div>
                <h2 className="text-card-heading font-semibold">{t("settings.consentTitle")}</h2>
                <p className="mt-1 text-caption text-muted-foreground">{t("settings.consentSubtitle")}</p>
              </div>

              <div className="space-y-3">
                {["showBloodGroup", "showAllergies", "showConditions", "showMedications", "showEmergencyContacts", "notifyFamilyOnScan"].map((key) => (
                  <div key={key} className="flex items-start justify-between gap-4 rounded-xl border border-border/75 bg-background/60 p-3.5">
                    <div>
                      <p className="text-caption font-semibold">{t(`settings.toggles.${key}.label`)}</p>
                      <p className="mt-0.5 text-timestamp text-muted-foreground">{t(`settings.toggles.${key}.desc`)}</p>
                    </div>
                    <Switch
                      checked={Boolean(profile.visibility[key])}
                      onCheckedChange={() => toggleVisibility(key)}
                      aria-label={t(`settings.toggles.${key}.label`)}
                    />
                  </div>
                ))}
              </div>
            </section>
          </div>
        </TabsContent>

        {/* TAB 4: LIVE SCAN & GPS ALERT LOG */}
        <TabsContent value="scans" className="mt-0">
          <section className="space-y-4 rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-card-heading font-semibold">{t("scans.title")}</h2>
                <p className="mt-0.5 text-caption text-muted-foreground">{t("scans.subtitle")}</p>
              </div>
              <Button type="button" size="sm" variant="outline" className="gap-1.5 rounded-xl" onClick={handleSimulateAutomatedScan}>
                <BellRing aria-hidden="true" className="size-3.5" />
                {t("scans.simulateScan")}
              </Button>
            </div>

            {profile.scans.length ? (
              <div className="space-y-4">
                {(() => {
                  const activeScan =
                    profile.scans.find((s) => s.id === selectedScanId && s.lat && s.lng) ||
                    profile.scans.find((s) => s.lat && s.lng);
                  return activeScan ? (
                    <LiveLocationMap
                      lat={activeScan.lat}
                      lng={activeScan.lng}
                      label={`${activeScan.location} · ${activeScan.time}`}
                      accuracyMeters={activeScan.accuracyMeters}
                      openMapLabel={t("gps.openMap")}
                      heightClass="h-56"
                    />
                  ) : null;
                })()}
                <div className="space-y-3">
                  {profile.scans.map((scan) => (
                    <article
                      key={scan.id}
                      onClick={() => scan.lat && scan.lng && setSelectedScanId(scan.id)}
                      className={`cursor-pointer space-y-2.5 rounded-xl border p-4 transition-colors ${
                        selectedScanId === scan.id
                          ? "border-primary bg-primary-soft/25"
                          : "border-border/80 bg-background/60 hover:border-primary/40"
                      }`}
                    >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              scan.source === "ai_photo_id"
                                ? "bg-rose-500/12 text-rose-700"
                                : "bg-primary-soft text-primary"
                            }`}
                          >
                            {scan.source === "ai_photo_id" ? (
                              <>
                                <ScanFace className="size-3" />
                                {t("scans.sourcePhoto")}
                              </>
                            ) : (
                              <>
                                <QrCode className="size-3" />
                                {t("scans.sourceQr")}
                              </>
                            )}
                          </span>
                          <p className="text-xs font-bold text-foreground">{scan.location}</p>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {scan.time}
                          {scan.lat && scan.lng ? ` · ${scan.lat.toFixed(4)}° N, ${scan.lng.toFixed(4)}° E` : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {scan.mapsUrl && (
                          <a
                            href={scan.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-800 hover:bg-sky-100"
                          >
                            <MapPin className="size-3" />
                            {t("gps.openMap")}
                            <ExternalLink className="size-3" />
                          </a>
                        )}
                        <Badge variant={scan.notified ? "secondary" : "outline"}>
                          {scan.notified ? t("scans.familyAlerted") : t("scans.silentScan")}
                        </Badge>
                      </div>
                    </div>

                    {scan.channels?.length > 0 && (
                      <div className="flex flex-wrap gap-2 border-t border-border/60 pt-2.5">
                        {scan.channels.map((ch, idx) => (
                          <span
                            key={`${scan.id}-${idx}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-secondary-surface/80 px-2.5 py-1 text-[11px]"
                          >
                            <span className="font-semibold text-foreground">{ch.contactName}</span>
                            {ch.smsStatus === "sent" && (
                              <span className="inline-flex items-center gap-0.5 text-sky-700">
                                <MessageSquare className="size-3" />
                                SMS
                              </span>
                            )}
                            {ch.callStatus !== "disabled" && (
                              <span className="inline-flex items-center gap-0.5 text-rose-700">
                                <PhoneCall className="size-3" />
                                Call
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed p-8 text-center text-caption text-muted-foreground">
                {t("scans.empty")}
              </div>
            )}
          </section>
        </TabsContent>
      </Tabs>
    </main>
  );
}
