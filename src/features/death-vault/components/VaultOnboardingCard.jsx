"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowRight,
  KeyRound,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  TreeDeciduous,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";

export function VaultOnboardingCard({
  sessionUserId,
  sessionUserName,
  sessionPending,
  loading,
  error,
  onRetry,
  spaces,
  onCreateVault,
}) {
  const t = useTranslations("DeathVault");
  const defaultTitle = sessionUserName ? t("onboarding.defaultTitle", { name: sessionUserName }) : "";

  const [vaultTitle, setVaultTitle] = useState("");
  const [titleTouched, setTitleTouched] = useState(false);
  const [selectedSpaceId, setSelectedSpaceId] = useState("");
  const [heartbeatDays, setHeartbeatDays] = useState("90");
  const [coolingDays, setCoolingDays] = useState("7");
  const [enablePin, setEnablePin] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [requireAccessKey, setRequireAccessKey] = useState(false);

  const resolvedSpaceId =
    selectedSpaceId && spaces.some((sp) => sp.id === selectedSpaceId)
      ? selectedSpaceId
      : spaces[0]?.id || "";
  const resolvedTitle = titleTouched ? vaultTitle : defaultTitle;

  if (sessionPending || loading) {
    return (
      <Card className="mx-auto max-w-2xl rounded-2xl border border-border bg-surface shadow-xs">
        <CardContent className="space-y-4 p-8">
          <Skeleton className="h-12 w-12 rounded-2xl" />
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </CardContent>
      </Card>
    );
  }

  if (!sessionUserId) {
    return (
      <Card className="mx-auto max-w-xl rounded-2xl border border-border bg-surface shadow-xs">
        <CardContent className="space-y-5 p-8 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <LockKeyhole aria-hidden="true" className="size-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-foreground">{t("onboarding.signInTitle")}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{t("onboarding.signInDesc")}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <Button asChild className="gap-1.5 rounded-xl">
              <Link href="/login">
                {t("onboarding.signInBtn")}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="rounded-xl">
              <Link href="/register">{t("onboarding.registerBtn")}</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error && spaces.length === 0) {
    return (
      <Card className="mx-auto max-w-xl rounded-2xl border border-destructive/30 bg-surface shadow-xs">
        <CardContent className="space-y-4 p-8 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <AlertCircle aria-hidden="true" className="size-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-foreground">{t("onboarding.loadErrorTitle")}</h1>
            <p className="text-sm text-muted-foreground">{t("onboarding.loadErrorDesc")}</p>
          </div>
          <Button type="button" variant="outline" onClick={onRetry} className="gap-1.5 rounded-xl">
            <RefreshCw aria-hidden="true" className="size-4" />
            {t("onboarding.retryBtn")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (spaces.length === 0) {
    return (
      <Card className="mx-auto max-w-xl rounded-2xl border border-border bg-surface shadow-xs">
        <CardContent className="space-y-5 p-8 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-accent-soft text-brand-accent-foreground">
            <TreeDeciduous aria-hidden="true" className="size-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-foreground">{t("onboarding.noSpaceTitle")}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{t("onboarding.noSpaceDesc")}</p>
          </div>
          <Button asChild className="gap-1.5 rounded-xl">
            <Link href="/family-tree">
              <Users aria-hidden="true" className="size-4" />
              {t("onboarding.goToFamilyTree")}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  function handleSubmit(event) {
    event.preventDefault();
    const space = spaces.find((item) => item.id === resolvedSpaceId);
    if (!space) return;
    const cleanPin = pin.trim();
    if (enablePin && !/^\d{4,6}$/.test(cleanPin)) {
      setPinError(t("onboarding.pinInvalid"));
      return;
    }
    setPinError("");
    onCreateVault({
      vaultTitle: resolvedTitle.trim() || defaultTitle || t("onboarding.fallbackTitle"),
      spaceId: space.id,
      spaceName: space.name,
      heartbeatDays: Number(heartbeatDays),
      coolingDays: Number(coolingDays),
      pin: enablePin ? cleanPin : null,
      requireAccessKey,
    });
  }

  return (
    <Card className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
      <div className="border-b border-border bg-primary-soft/50 px-6 py-6 sm:px-8">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-2xs">
            <ShieldCheck aria-hidden="true" className="size-6" />
          </span>
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
              {t("onboarding.eyebrow")}
            </p>
            <h1 className="text-xl font-bold text-foreground">{t("onboarding.title")}</h1>
            <p className="text-xs leading-relaxed text-muted-foreground">{t("onboarding.subtitle")}</p>
          </div>
        </div>
      </div>

      <CardContent className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="onboard-vault-title" className="text-xs font-semibold text-foreground">
              {t("onboarding.vaultTitleLabel")}
            </Label>
            <Input
              id="onboard-vault-title"
              value={resolvedTitle}
              onChange={(e) => {
                setTitleTouched(true);
                setVaultTitle(e.target.value);
              }}
              placeholder={defaultTitle || t("onboarding.vaultTitlePlaceholder")}
              maxLength={120}
              className="rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">{t("onboarding.spaceLabel")}</Label>
            <Select value={resolvedSpaceId} onValueChange={setSelectedSpaceId}>
              <SelectTrigger className="w-full rounded-xl">
                <SelectValue placeholder={t("onboarding.spacePlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                {spaces.map((sp) => (
                  <SelectItem key={sp.id} value={sp.id}>
                    {sp.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">{t("onboarding.spaceHint")}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">{t("safetyTab.inactivityWindow")}</Label>
              <Select value={heartbeatDays} onValueChange={setHeartbeatDays}>
                <SelectTrigger className="w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">{t("safetyTab.daysOption", { days: 30 })}</SelectItem>
                  <SelectItem value="90">{t("safetyTab.daysOption", { days: 90 })}</SelectItem>
                  <SelectItem value="180">{t("safetyTab.daysOption", { days: 180 })}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">{t("safetyTab.coolingWindow")}</Label>
              <Select value={coolingDays} onValueChange={setCoolingDays}>
                <SelectTrigger className="w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">{t("safetyTab.coolingOption", { days: 7 })}</SelectItem>
                  <SelectItem value="14">{t("safetyTab.coolingOption", { days: 14 })}</SelectItem>
                  <SelectItem value="30">{t("safetyTab.coolingOption", { days: 30 })}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-secondary-surface/50 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <Label htmlFor="onboard-enable-pin" className="text-xs font-semibold text-foreground">
                  {t("onboarding.enablePinLabel")}
                </Label>
                <p className="text-[11px] text-muted-foreground">{t("onboarding.enablePinDesc")}</p>
              </div>
              <Switch
                id="onboard-enable-pin"
                checked={enablePin}
                onCheckedChange={(checked) => {
                  setEnablePin(checked);
                  if (!checked) setPinError("");
                }}
              />
            </div>

            {enablePin && (
              <div className="space-y-1.5 pt-1">
                <Input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
                    if (pinError) setPinError("");
                  }}
                  placeholder={t("onboarding.pinPlaceholder")}
                  aria-label={t("onboarding.pinPlaceholder")}
                  className="max-w-[14rem] rounded-xl font-mono tracking-[0.25em]"
                />
                {pinError && <p className="text-xs font-medium text-destructive">{pinError}</p>}
              </div>
            )}
          </div>

          <div className="flex items-start justify-between gap-3 rounded-xl border border-border bg-secondary-surface/50 p-4">
            <div className="space-y-0.5">
              <Label htmlFor="onboard-require-key" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <KeyRound aria-hidden="true" className="size-3.5 text-brand-accent-foreground" />
                {t("onboarding.requireKeyLabel")}
              </Label>
              <p className="text-[11px] text-muted-foreground">{t("onboarding.requireKeyDesc")}</p>
            </div>
            <Switch
              id="onboard-require-key"
              checked={requireAccessKey}
              onCheckedChange={setRequireAccessKey}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-[11px] text-muted-foreground">{t("onboarding.localStorageNote")}</p>
            <Button type="submit" className="gap-1.5 rounded-xl">
              <ShieldCheck aria-hidden="true" className="size-4" />
              {t("onboarding.createBtn")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
