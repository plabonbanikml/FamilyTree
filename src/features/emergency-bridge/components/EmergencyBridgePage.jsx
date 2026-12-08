"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  Activity,
  BellRing,
  Check,
  Copy,
  ExternalLink,
  PauseCircle,
  PlayCircle,
  QrCode,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  INITIAL_BRIDGE_PROFILES,
  generateBridgeToken,
} from "@/features/emergency-bridge/data/bridgeSeed";
import { QrCodeGraphic } from "@/features/emergency-bridge/components/QrCodeGraphic";
import { ResponderCardPreview } from "@/features/emergency-bridge/components/ResponderCardPreview";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export function EmergencyBridgePage() {
  const t = useTranslations("EmergencyBridge");
  const locale = useLocale();

  const [profiles, setProfiles] = useState(INITIAL_BRIDGE_PROFILES);
  const [selectedId, setSelectedId] = useState(INITIAL_BRIDGE_PROFILES[0].id);
  const [tab, setTab] = useState("card");
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");

  const profile =
    profiles.find((entry) => entry.id === selectedId) || profiles[0];

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const publicPath = `/bridge/${profile.token}`;
  const publicUrl = `${origin}/${locale}${publicPath}`;

  function showNotice(text) {
    setNotice(text);
    setTimeout(() => setNotice(""), 4000);
  }

  function updateProfile(updater) {
    setProfiles((all) =>
      all.map((entry) => (entry.id === profile.id ? updater(entry) : entry))
    );
  }

  function toggleVisibility(field) {
    updateProfile((current) => ({
      ...current,
      visibility: {
        ...current.visibility,
        [field]: !current.visibility[field],
      },
    }));
  }

  function handleRotateToken() {
    const nextToken = generateBridgeToken(profile.id);
    updateProfile((current) => ({ ...current, token: nextToken }));
    showNotice(t("notices.tokenRotated"));
  }

  function handleToggleActive() {
    const nextActive = !profile.active;
    updateProfile((current) => ({ ...current, active: nextActive }));
    showNotice(
      nextActive ? t("notices.cardResumed") : t("notices.cardPaused")
    );
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      showNotice(t("notices.linkCopied"));
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showNotice(publicUrl);
    }
  }

  function handleRecordScan(locationLabel) {
    const timestamp = new Date().toISOString().replace("T", " ").slice(0, 16);
    updateProfile((current) => ({
      ...current,
      scans: [
        {
          id: `sc-${Date.now()}`,
          time: timestamp,
          location: locationLabel || t("scans.simulatedLocation"),
          notified: current.visibility.notifyFamilyOnScan,
        },
        ...current.scans,
      ],
    }));
    showNotice(t("notices.scanLogged"));
  }

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-7xl space-y-6 pb-8">
      {/* Page Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-caption font-semibold text-brand-accent-foreground">
            {t("eyebrow")}
          </p>
          <h1 className="mt-1 text-page font-bold">{t("title")}</h1>
          <p className="mt-2 max-w-2xl text-body text-muted-foreground">
            {t("description")}
          </p>
        </div>

        {/* Family Member Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {profiles.map((member) => (
            <Button
              key={member.id}
              type="button"
              size="sm"
              variant={member.id === profile.id ? "default" : "outline"}
              onClick={() => setSelectedId(member.id)}
            >
              <UserRound aria-hidden="true" className="size-3.5" />
              {member.name}
              <span className="ml-1 opacity-75">
                ({t(member.relationKey)})
              </span>
            </Button>
          ))}
        </div>
      </header>

      {/* Consent Notice */}
      <p className="rounded-xl border border-primary/20 bg-primary-soft/50 px-4 py-3 text-caption text-foreground">
        <ShieldCheck
          aria-hidden="true"
          className="mr-2 inline size-4 text-primary"
        />
        {t("consentBanner")}
      </p>

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-success-soft px-4 py-2.5 text-caption font-medium text-success"
        >
          {notice}
        </p>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <div className="overflow-x-auto">
          <TabsList className="w-max">
            <TabsTrigger value="card">
              <QrCode aria-hidden="true" className="mr-1.5 size-4" />
              {t("tabs.card")}
            </TabsTrigger>
            <TabsTrigger value="settings">
              <SlidersHorizontal aria-hidden="true" className="mr-1.5 size-4" />
              {t("tabs.settings")}
            </TabsTrigger>
            <TabsTrigger value="scans">
              <Activity aria-hidden="true" className="mr-1.5 size-4" />
              {t("tabs.scans", { count: profile.scans.length })}
            </TabsTrigger>
          </TabsList>
        </div>

        {/* TAB 1: QR CARD & LIVE RESPONDER PREVIEW */}
        <TabsContent value="card" className="mt-5">
          <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            {/* Printable QR Card Panel */}
            <section className="space-y-5 rounded-2xl border bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-card-heading font-semibold">
                    {t("card.title")}
                  </h2>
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
                <p className="text-timestamp font-bold tracking-widest uppercase text-primary">
                  {t("card.printBadge")}
                </p>
                <h3 className="mt-1 text-section font-bold">{profile.name}</h3>
                <p className="text-caption text-muted-foreground">
                  {t(profile.relationKey)} · {t("fields.bloodGroup")}:{" "}
                  <strong className="text-emergency">
                    {profile.visibility.showBloodGroup
                      ? profile.bloodGroup
                      : "—"}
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

                <p className="mt-4 max-w-xs text-timestamp text-muted-foreground">
                  {t("card.scanInstruction")}
                </p>
              </div>

              {/* Token & Action Controls */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
                  <code className="min-w-0 flex-1 truncate text-timestamp text-foreground">
                    {publicUrl}
                  </code>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={handleCopyLink}
                  >
                    {copied ? (
                      <Check aria-hidden="true" className="size-3.5 text-success" />
                    ) : (
                      <Copy aria-hidden="true" className="size-3.5" />
                    )}
                    {copied ? t("card.copied") : t("card.copyLink")}
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="default">
                    <Link href={publicPath} target="_blank">
                      <ExternalLink aria-hidden="true" className="size-3.5" />
                      {t("card.openPublicPage")}
                    </Link>
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleToggleActive}
                  >
                    {profile.active ? (
                      <PauseCircle aria-hidden="true" className="size-3.5" />
                    ) : (
                      <PlayCircle aria-hidden="true" className="size-3.5" />
                    )}
                    {profile.active ? t("card.pauseCard") : t("card.resumeCard")}
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleRotateToken}
                  >
                    <RefreshCw aria-hidden="true" className="size-3.5" />
                    {t("card.rotateToken")}
                  </Button>
                </div>
              </div>
            </section>

            {/* Live Responder Phone Preview */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-card-heading font-semibold">
                    {t("responder.previewHeading")}
                  </h2>
                  <p className="text-caption text-muted-foreground">
                    {t("responder.previewSubtitle")}
                  </p>
                </div>
              </div>

              <ResponderCardPreview
                key={profile.id}
                profile={profile}
                onTriggerAlert={() =>
                  handleRecordScan(t("scans.responderButtonLocation"))
                }
              />
            </section>
          </div>
        </TabsContent>

        {/* TAB 2: MEDICAL DETAILS & CONSENT CONTROLS */}
        <TabsContent value="settings" className="mt-5">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Medical Info Form */}
            <section className="space-y-4 rounded-2xl border bg-card p-5">
              <div>
                <h2 className="text-card-heading font-semibold">
                  {t("settings.medicalTitle")}
                </h2>
                <p className="mt-1 text-caption text-muted-foreground">
                  {t("settings.medicalSubtitle")}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-caption font-medium">
                  {t("fields.bloodGroup")}
                  <Select
                    value={profile.bloodGroup}
                    onValueChange={(bloodGroup) =>
                      updateProfile((c) => ({ ...c, bloodGroup }))
                    }
                  >
                    <SelectTrigger className="mt-1.5 w-full">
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
                    className="mt-1.5"
                    type="number"
                    min={1}
                    max={120}
                    value={profile.age}
                    onChange={(e) =>
                      updateProfile((c) => ({
                        ...c,
                        age: Number(e.target.value) || c.age,
                      }))
                    }
                  />
                </label>
              </div>

              <label className="block text-caption font-medium">
                {t("fields.allergies")}
                <Input
                  className="mt-1.5"
                  value={profile.allergies}
                  onChange={(e) =>
                    updateProfile((c) => ({ ...c, allergies: e.target.value }))
                  }
                />
              </label>

              <label className="block text-caption font-medium">
                {t("fields.conditions")}
                <Input
                  className="mt-1.5"
                  value={profile.conditions}
                  onChange={(e) =>
                    updateProfile((c) => ({ ...c, conditions: e.target.value }))
                  }
                />
              </label>

              <label className="block text-caption font-medium">
                {t("fields.medications")}
                <Textarea
                  className="mt-1.5 min-h-20"
                  value={profile.medications}
                  onChange={(e) =>
                    updateProfile((c) => ({
                      ...c,
                      medications: e.target.value,
                    }))
                  }
                />
              </label>

              <label className="block text-caption font-medium">
                {t("fields.doctorNote")}
                <Textarea
                  className="mt-1.5 min-h-16"
                  value={profile.doctorNote}
                  onChange={(e) =>
                    updateProfile((c) => ({ ...c, doctorNote: e.target.value }))
                  }
                />
              </label>
            </section>

            {/* Granular Consent Switches */}
            <section className="space-y-4 rounded-2xl border bg-card p-5">
              <div>
                <h2 className="text-card-heading font-semibold">
                  {t("settings.consentTitle")}
                </h2>
                <p className="mt-1 text-caption text-muted-foreground">
                  {t("settings.consentSubtitle")}
                </p>
              </div>

              <div className="space-y-3">
                {[
                  "showBloodGroup",
                  "showAllergies",
                  "showConditions",
                  "showMedications",
                  "showEmergencyContacts",
                  "notifyFamilyOnScan",
                ].map((key) => (
                  <div
                    key={key}
                    className="flex items-start justify-between gap-4 rounded-xl border p-3.5"
                  >
                    <div>
                      <p className="text-caption font-semibold">
                        {t(`settings.toggles.${key}.label`)}
                      </p>
                      <p className="mt-0.5 text-timestamp text-muted-foreground">
                        {t(`settings.toggles.${key}.desc`)}
                      </p>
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

        {/* TAB 3: SCAN ACTIVITY LOG */}
        <TabsContent value="scans" className="mt-5">
          <section className="space-y-4 rounded-2xl border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-card-heading font-semibold">
                  {t("scans.title")}
                </h2>
                <p className="mt-0.5 text-caption text-muted-foreground">
                  {t("scans.subtitle")}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleRecordScan()}
              >
                <BellRing aria-hidden="true" className="size-3.5" />
                {t("scans.simulateScan")}
              </Button>
            </div>

            {profile.scans.length ? (
              <div className="space-y-2.5">
                {profile.scans.map((scan) => (
                  <div
                    key={scan.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/30 px-4 py-3"
                  >
                    <div>
                      <p className="text-caption font-semibold">
                        {scan.location}
                      </p>
                      <p className="text-timestamp text-muted-foreground">
                        {scan.time}
                      </p>
                    </div>
                    <Badge variant={scan.notified ? "secondary" : "outline"}>
                      {scan.notified
                        ? t("scans.familyAlerted")
                        : t("scans.silentScan")}
                    </Badge>
                  </div>
                ))}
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
