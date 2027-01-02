"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Bell,
  Check,
  CircleHelp,
  Database,
  Download,
  Globe2,
  LockKeyhole,
  Palette,
  Shield,
  UserRound,
} from "lucide-react";
import { navigateToLocale } from "@/i18n/changeLocale";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSettingsWorkspace } from "@/features/settings/hooks/useSettingsWorkspace";
import { LocalSecuritySection } from "@/features/settings/components/LocalSecuritySection";

const CATEGORIES = [
  "account",
  "privacy",
  "notifications",
  "appearance",
  "language",
  "data",
  "support",
];

const ICON_MAP = {
  account: UserRound,
  privacy: Shield,
  notifications: Bell,
  appearance: Palette,
  language: Globe2,
  data: Database,
  support: CircleHelp,
};

export function SettingsPage({ initial = "account" }) {
  const t = useTranslations("Settings");
  const locale = useLocale();
  const ws = useSettingsWorkspace();
  const [tab, setTab] = useState(
    CATEGORIES.includes(initial) ? initial : "account"
  );

  function section(title, description, children) {
    return (
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-foreground">{title}</h2>
          {description && (
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          )}
        </div>
        {children}
      </section>
    );
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-4 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-section font-bold tracking-tight text-foreground">
          {t("title")}
        </h1>
        <Button
          size="sm"
          disabled={ws.saving}
          onClick={ws.savePreferences}
          className="h-9 gap-1.5 rounded-xl px-4 text-xs"
        >
          <Check aria-hidden="true" className="size-4" />
          {t("savePreferences")}
        </Button>
      </div>

      <Tabs
        value={tab}
        onValueChange={setTab}
        className="grid items-start gap-5 md:grid-cols-[14.5rem_minmax(0,1fr)]"
      >
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-2xl border border-border bg-card p-1.5 shadow-xs md:sticky md:top-20 md:flex-col md:items-stretch">
          {CATEGORIES.map((key) => {
            const Icon = ICON_MAP[key];
            return (
              <TabsTrigger
                key={key}
                value={key}
                className="justify-start gap-2 rounded-xl px-3 py-2 text-xs font-semibold md:w-full"
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                {t(`categories.${key}`)}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <div className="min-w-0 space-y-4">
          <TabsContent value="account" className="mt-0 space-y-4">
            {section(
              t("categories.account"),
              t("accountDescription"),
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-surface p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("email")}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {ws.email || "—"}
                  </p>
                  <span
                    className={`mt-1 inline-block text-[0.72rem] font-medium ${
                      ws.emailVerified ? "text-success" : "text-warning"
                    }`}
                  >
                    {ws.emailVerified ? t("verifiedEmail") : t("unverifiedEmail")}
                  </span>
                </div>

                {ws.settings.ownedSpaces.length > 0 && (
                  <div className="rounded-xl border border-border bg-secondary-surface/50 p-4">
                    <p className="text-xs font-semibold text-foreground">
                      {t("ownedSpacesTitle")}
                    </p>
                    <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                      {ws.settings.ownedSpaces.map((sp) => (
                        <li key={sp.id}>{sp.name}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="destructive" className="rounded-xl text-xs">
                        {t("deleteAccount")}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          {t("confirmations.delete.title")}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          {t("confirmations.delete.description")}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          onClick={() => void ws.handleDeleteAccount()}
                        >
                          {t("understood")}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            )}
            <LocalSecuritySection />
          </TabsContent>

          <TabsContent value="privacy" className="mt-0">
            {section(
              t("categories.privacy"),
              t("privacyDescription"),
              <p className="flex items-start gap-2 rounded-xl border border-border bg-secondary-surface/50 p-4 text-xs text-muted-foreground">
                <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>{t("privacySummaryNote")}</span>
              </p>
            )}
          </TabsContent>

          <TabsContent value="notifications" className="mt-0">
            {section(
              t("categories.notifications"),
              t("criticalAlertNote"),
              <div className="divide-y divide-border/70">
                <div className="flex min-h-12 items-center justify-between gap-4 py-2.5">
                  <label
                    htmlFor="setting-familyInvitationAlerts"
                    className="cursor-pointer text-xs font-medium text-foreground"
                  >
                    {t("familyInvitationAlerts")}
                  </label>
                  <Switch
                    id="setting-familyInvitationAlerts"
                    checked={ws.settings.familyInvitationAlerts}
                    onCheckedChange={(checked) =>
                      ws.setSettings((curr) => ({
                        ...curr,
                        familyInvitationAlerts: checked,
                      }))
                    }
                  />
                </div>
                <div className="flex min-h-12 items-center justify-between gap-4 py-2.5">
                  <label
                    htmlFor="setting-familyReviewAlerts"
                    className="cursor-pointer text-xs font-medium text-foreground"
                  >
                    {t("familyReviewAlerts")}
                  </label>
                  <Switch
                    id="setting-familyReviewAlerts"
                    checked={ws.settings.familyReviewAlerts}
                    onCheckedChange={(checked) =>
                      ws.setSettings((curr) => ({
                        ...curr,
                        familyReviewAlerts: checked,
                      }))
                    }
                  />
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="appearance" className="mt-0 space-y-4">
            {section(
              t("categories.appearance"),
              t("appearanceDescription"),
              <div className="space-y-4">
                <ThemeSwitcher />
                <div className="flex min-h-12 items-center justify-between gap-4 border-t border-border pt-4">
                  <label
                    htmlFor="setting-comfort-text"
                    className="cursor-pointer text-xs font-medium text-foreground"
                  >
                    {t("controls.largeText")}
                  </label>
                  <Switch
                    id="setting-comfort-text"
                    checked={ws.comfortLarge}
                    onCheckedChange={ws.setComfortLarge}
                  />
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="language" className="mt-0">
            {section(
              t("categories.language"),
              t("languageDescription"),
              <label className="block space-y-1.5 text-xs font-semibold">
                {t("language")}
                <Select
                  value={locale}
                  onValueChange={(value) => {
                    if (value !== locale) navigateToLocale(value, "/settings");
                  }}
                >
                  <SelectTrigger className="w-full rounded-xl sm:w-64">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="bn">বাংলা</SelectItem>
                  </SelectContent>
                </Select>
              </label>
            )}
          </TabsContent>

          <TabsContent value="data" className="mt-0 space-y-4">
            {section(
              t("dataExport"),
              t("dataDescription"),
              <Button
                size="sm"
                variant="outline"
                disabled={ws.exporting}
                className="rounded-xl text-xs"
                onClick={ws.handleExport}
              >
                <Download aria-hidden="true" className="size-3.5" />
                {ws.exporting ? t("exporting") : t("requestExport")}
              </Button>
            )}
          </TabsContent>

          <TabsContent value="support" className="mt-0 space-y-4">
            {section(
              t("categories.support"),
              t("supportDescription"),
              <details className="rounded-xl border border-border bg-surface p-3.5">
                <summary className="cursor-pointer text-xs font-bold text-foreground">
                  {t("faqQuestion")}
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {t("faqAnswer")}
                </p>
              </details>
            )}
          </TabsContent>
        </div>
      </Tabs>
    </main>
  );
}
