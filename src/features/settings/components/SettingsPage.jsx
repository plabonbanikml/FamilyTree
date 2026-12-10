"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Bell,
  Check,
  CircleHelp,
  Database,
  Globe2,
  LockKeyhole,
  Palette,
  Settings,
  Shield,
  Smartphone,
  UserRound,
} from "lucide-react";

const CATEGORIES = ["account", "privacy", "security", "notifications", "appearance", "language", "data", "support"];
const SWITCHES = {
  privacy: ["profileVisibility", "contactVisibility", "birthdayVisibility", "onlineStatus", "invitationPreferences", "dataSharing"],
  security: ["twoFactor", "securityAlerts", "newDeviceAlerts"],
  notifications: [
    "inApp",
    "email",
    "push",
    "socialFeed",
    "messaging",
    "events",
    "familyCare",
    "emergency",
    "deathVault",
    "quietHours",
    "reminders",
  ],
  appearance: ["reducedMotion", "largeText"],
};

const ICON_MAP = {
  account: UserRound,
  privacy: Shield,
  security: LockKeyhole,
  notifications: Bell,
  appearance: Palette,
  language: Globe2,
  data: Database,
  support: CircleHelp,
};

export function SettingsPage({ initial = "account" }) {
  const t = useTranslations("Settings");
  const locale = useLocale();
  const router = useRouter();
  const [tab, setTab] = useState(initial);
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      Object.values(SWITCHES)
        .flatMap((list) => list.map((key) => [key, ["profileVisibility", "birthdayVisibility", "inApp", "email", "securityAlerts"].includes(key)])),
    ),
  );
  const [dialog, setDialog] = useState("");
  const [blocked, setBlocked] = useState(["FT-MOCK-011 · Sadia Ali"]);
  const [email, setEmail] = useState("sami.hasan@familytree.app");
  const [phone, setPhone] = useState("+880 1711-000101");

  function toggle(key, checked) {
    setValues((all) => ({ ...all, [key]: checked }));
  }

  function save() {
    toast.success(t("saved"));
    setDialog("");
  }

  function switchRows(group) {
    return (
      <div className="divide-y divide-border/70">
        {SWITCHES[group].map((key) => (
          <div key={key} className="flex min-h-12 items-center justify-between gap-4 py-2.5">
            <label htmlFor={`setting-${key}`} className="cursor-pointer text-xs font-medium text-foreground">
              {t(`controls.${key}`)}
            </label>
            <Switch
              id={`setting-${key}`}
              checked={Boolean(values[key])}
              onCheckedChange={(checked) => toggle(key, checked)}
            />
          </div>
        ))}
      </div>
    );
  }

  function section(title, description, children) {
    return (
      <section className="space-y-4 rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
        <div>
          <h2 className="text-base font-bold text-foreground">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
        </div>
        {children}
      </section>
    );
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-5 pb-10">
      {/* Cohesive Single-Row Heirloom Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/80 bg-surface px-5 py-4 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Settings aria-hidden="true" className="size-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">{t("title")}</h1>
            <p className="mt-0.5 text-caption text-muted-foreground">{t("description")}</p>
          </div>
        </div>
        <Button size="sm" onClick={save} className="h-9 gap-1.5 rounded-xl px-4 text-xs">
          <Check aria-hidden="true" className="size-4" />
          {t("savePreferences")}
        </Button>
      </header>

      <Tabs value={tab} onValueChange={setTab} className="grid items-start gap-5 md:grid-cols-[14.5rem_minmax(0,1fr)]">
        <div className="overflow-x-auto md:sticky md:top-20 md:overflow-visible">
          <TabsList className="flex h-auto w-max flex-row rounded-2xl border border-border/80 bg-surface p-1.5 shadow-2xs md:w-full md:flex-col md:items-stretch">
            {CATEGORIES.map((key) => {
              const Icon = ICON_MAP[key];
              return (
                <TabsTrigger
                  key={key}
                  value={key}
                  className="justify-start gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold md:w-full"
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {t(`categories.${key}`)}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </div>

        <div className="min-w-0 space-y-4">
          <TabsContent value="account" className="mt-0 space-y-4">
            {section(
              t("categories.account"),
              t("accountDescription"),
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1.5 text-xs font-semibold text-foreground">
                    {t("email")}
                    <Input className="rounded-xl" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    <span className="block text-[11px] font-medium text-emerald-700">{t("verifiedEmail")}</span>
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-foreground">
                    {t("phone")}
                    <Input className="rounded-xl" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-border/70 pt-4">
                  <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => setDialog("password")}>
                    {t("changePassword")}
                  </Button>
                  <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => setDialog("deactivate")}>
                    {t("deactivate")}
                  </Button>
                  <Button size="sm" variant="destructive" className="rounded-xl text-xs" onClick={() => setDialog("delete")}>
                    {t("deleteAccount")}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">{t("accountWarning")}</p>
              </>,
            )}
          </TabsContent>

          <TabsContent value="privacy" className="mt-0">
            {section(
              t("categories.privacy"),
              t("privacyDescription"),
              <>
                {switchRows("privacy")}
                <div className="space-y-2 border-t border-border/70 pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("blockedMembers")}</h3>
                  {blocked.length ? (
                    blocked.map((name) => (
                      <div key={name} className="flex items-center justify-between gap-2 rounded-xl bg-secondary-surface/70 px-3 py-2">
                        <span className="text-xs font-medium" lang="en">{name}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 rounded-lg text-xs"
                          onClick={() => setBlocked((all) => all.filter((person) => person !== name))}
                        >
                          {t("unblock")}
                        </Button>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground">{t("noBlocked")}</p>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-xl text-xs"
                    onClick={() =>
                      setBlocked((all) => (all.includes("FT-MOCK-011 · Sadia Ali") ? all : [...all, "FT-MOCK-011 · Sadia Ali"]))
                    }
                  >
                    {t("addBlocked")}
                  </Button>
                </div>
              </>,
            )}
          </TabsContent>

          <TabsContent value="security" className="mt-0 space-y-4">
            {section(
              t("categories.security"),
              t("securityDescription"),
              <>
                {switchRows("security")}
                <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => toast.success(t("sessionsEnded"))}>
                  {t("logoutDevices")}
                </Button>
              </>,
            )}
            {section(
              t("activeSessions"),
              null,
              <div className="grid gap-3 sm:grid-cols-2">
                {["currentSession", "mobileSession"].map((key, i) => (
                  <div key={key} className="rounded-xl border border-border/70 bg-secondary-surface/55 p-3.5">
                    <p className="flex items-center gap-2 text-xs font-bold text-foreground">
                      <Smartphone className="size-4 text-primary" />
                      {t(key)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{t(i === 0 ? "currentDevice" : "sampleDevice")}</p>
                  </div>
                ))}
              </div>,
            )}
            {section(t("loginActivity"), null, <p className="text-xs text-muted-foreground">{t("recentLogin")}</p>)}
          </TabsContent>

          <TabsContent value="notifications" className="mt-0">
            {section(
              t("categories.notifications"),
              t("criticalAlertNote"),
              <>
                {switchRows("notifications")}
                <div className="grid gap-3 border-t border-border/70 pt-4 sm:grid-cols-2">
                  <label className="space-y-1 text-xs font-semibold">
                    {t("quietStart")}
                    <Input className="rounded-xl" type="time" defaultValue="22:00" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold">
                    {t("quietEnd")}
                    <Input className="rounded-xl" type="time" defaultValue="07:00" />
                  </label>
                </div>
                <p className="rounded-xl bg-emergency-soft p-3 text-xs text-emergency">{t("criticalAlerts")}</p>
              </>,
            )}
          </TabsContent>

          <TabsContent value="appearance" className="mt-0 space-y-4">
            {section(
              t("categories.appearance"),
              t("appearanceDescription"),
              <>
                <ThemeSwitcher />
                <div className="space-y-2 text-xs font-semibold">
                  {t("textSize")}
                  <Select defaultValue="normal">
                    <SelectTrigger className="w-full rounded-xl sm:w-64">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="normal">{t("normal")}</SelectItem>
                      <SelectItem value="large">{t("large")}</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="pt-2">{switchRows("appearance")}</div>
                </div>
              </>,
            )}
          </TabsContent>

          <TabsContent value="language" className="mt-0">
            {section(
              t("categories.language"),
              t("languageDescription"),
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1.5 text-xs font-semibold">
                    {t("language")}
                    <Select value={locale} onValueChange={(value) => router.replace("/settings", { locale: value })}>
                      <SelectTrigger className="w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="bn">বাংলা</SelectItem>
                      </SelectContent>
                    </Select>
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold">
                    {t("timezone")}
                    <Select defaultValue="Asia/Dhaka">
                      <SelectTrigger className="w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Asia/Dhaka">Asia/Dhaka</SelectItem>
                        <SelectItem value="UTC">UTC</SelectItem>
                      </SelectContent>
                    </Select>
                  </label>
                </div>
                <label className="block space-y-1.5 text-xs font-semibold">
                  {t("dateFormat")}
                  <Select defaultValue="locale">
                    <SelectTrigger className="w-full rounded-xl sm:w-64">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="locale">{t("localeDefault")}</SelectItem>
                      <SelectItem value="iso">YYYY-MM-DD</SelectItem>
                    </SelectContent>
                  </Select>
                </label>
              </>,
            )}
          </TabsContent>

          <TabsContent value="data" className="mt-0 space-y-4">
            {section(
              t("dataExport"),
              t("dataDescription"),
              <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => toast.success(t("exportRequested"))}>
                {t("requestExport")}
              </Button>,
            )}
            {section(
              t("dataConsequences"),
              t("accountWarning"),
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => setDialog("deactivate")}>
                  {t("deactivate")}
                </Button>
                <Button size="sm" variant="destructive" className="rounded-xl text-xs" onClick={() => setDialog("delete")}>
                  {t("deleteAccount")}
                </Button>
              </div>,
            )}
          </TabsContent>

          <TabsContent value="support" className="mt-0 space-y-4">
            {section(
              t("categories.support"),
              t("supportDescription"),
              <>
                <details className="rounded-xl border border-border/80 bg-background/60 p-3.5">
                  <summary className="cursor-pointer text-xs font-bold text-foreground">{t("faqQuestion")}</summary>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t("faqAnswer")}</p>
                </details>
                <label className="block space-y-1.5 text-xs font-semibold">
                  {t("feedback")}
                  <Input className="rounded-xl" placeholder={t("feedbackPlaceholder")} />
                </label>
                <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => toast.success(t("feedbackSent"))}>
                  {t("sendFeedback")}
                </Button>
                <p className="text-xs text-muted-foreground">{t("draftTerms")}</p>
              </>,
            )}
          </TabsContent>
        </div>
      </Tabs>

      {/* Guarded Dialog — prevents MISSING_MESSAGE Settings.confirmations..title when dialog === "" */}
      <Dialog open={Boolean(dialog)} onOpenChange={(open) => { if (!open) setDialog(""); }}>
        {dialog && (
          <DialogContent className="rounded-2xl">
            <DialogHeader>
              <DialogTitle>{t(`confirmations.${dialog}.title`)}</DialogTitle>
              <DialogDescription>{t(`confirmations.${dialog}.description`)}</DialogDescription>
            </DialogHeader>
            {dialog === "password" ? (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  toast.success(t("passwordChanged"));
                  setDialog("");
                }}
              >
                <Input className="rounded-xl" type="password" autoComplete="current-password" placeholder={t("currentPassword")} />
                <Input className="rounded-xl" type="password" autoComplete="new-password" placeholder={t("newPassword")} />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" className="rounded-xl" onClick={() => setDialog("")}>
                    {t("cancel")}
                  </Button>
                  <Button type="submit" className="rounded-xl">{t("save")}</Button>
                </div>
              </form>
            ) : (
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" className="rounded-xl" onClick={() => setDialog("")}>
                  {t("cancel")}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  className="rounded-xl"
                  onClick={() => {
                    toast.success(t(dialog === "delete" ? "deleteDraft" : "deactivateDraft"));
                    setDialog("");
                  }}
                >
                  {t("confirmDemo")}
                </Button>
              </div>
            )}
          </DialogContent>
        )}
      </Dialog>
    </main>
  );
}
