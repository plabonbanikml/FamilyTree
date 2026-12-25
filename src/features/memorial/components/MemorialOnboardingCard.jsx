"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowRight,
  BookHeart,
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
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

export function MemorialOnboardingCard({
  sessionUserId,
  sessionUserName,
  sessionPending,
  loading,
  error,
  onRetry,
  spaces,
  onCreateArchive,
}) {
  const t = useTranslations("Memorial");
  const [displayName, setDisplayName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [selectedSpaceId, setSelectedSpaceId] = useState("");
  const [epitaph, setEpitaph] = useState("");
  const [coolingDays, setCoolingDays] = useState("7");

  const resolvedSpaceId =
    selectedSpaceId && spaces.some((sp) => sp.id === selectedSpaceId)
      ? selectedSpaceId
      : spaces[0]?.id || "";
  const resolvedName = nameTouched ? displayName : sessionUserName || "";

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
            <h2 className="text-xl font-bold text-foreground">{t("onboarding.signInTitle")}</h2>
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
            <h2 className="text-lg font-bold text-foreground">{t("onboarding.loadErrorTitle")}</h2>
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
            <h2 className="text-xl font-bold text-foreground">{t("onboarding.noSpaceTitle")}</h2>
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
    onCreateArchive({
      displayName: resolvedName.trim() || sessionUserName || t("onboarding.fallbackName"),
      spaceId: space.id,
      spaceName: space.name,
      epitaph: epitaph.trim(),
      coolingDays: Number(coolingDays),
    });
  }

  return (
    <Card className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
      <div className="border-b border-border bg-primary-soft/50 px-6 py-6 sm:px-8">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-2xs">
            <BookHeart aria-hidden="true" className="size-6" />
          </span>
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
              {t("onboarding.eyebrow")}
            </p>
            <h2 className="text-xl font-bold text-foreground">{t("onboarding.title")}</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">{t("onboarding.subtitle")}</p>
          </div>
        </div>
      </div>

      <CardContent className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="memorial-display-name" className="text-xs font-semibold text-foreground">
              {t("onboarding.displayNameLabel")}
            </Label>
            <Input
              id="memorial-display-name"
              value={resolvedName}
              onChange={(e) => {
                setNameTouched(true);
                setDisplayName(e.target.value);
              }}
              placeholder={sessionUserName || t("onboarding.displayNamePlaceholder")}
              maxLength={80}
              className="rounded-xl"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="memorial-space-select" className="text-xs font-semibold text-foreground">
                {t("onboarding.spaceLabel")}
              </Label>
              <Select value={resolvedSpaceId} onValueChange={setSelectedSpaceId}>
                <SelectTrigger id="memorial-space-select" className="w-full rounded-xl">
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
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="memorial-cooling-select" className="text-xs font-semibold text-foreground">
                {t("onboarding.coolingLabel")}
              </Label>
              <Select value={coolingDays} onValueChange={setCoolingDays}>
                <SelectTrigger id="memorial-cooling-select" className="w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">{t("consent.coolingOption", { days: 7 })}</SelectItem>
                  <SelectItem value="14">{t("consent.coolingOption", { days: 14 })}</SelectItem>
                  <SelectItem value="30">{t("consent.coolingOption", { days: 30 })}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="memorial-epitaph" className="text-xs font-semibold text-foreground">
              {t("onboarding.epitaphLabel")}
            </Label>
            <Textarea
              id="memorial-epitaph"
              rows={2}
              value={epitaph}
              onChange={(e) => setEpitaph(e.target.value)}
              placeholder={t("onboarding.epitaphPlaceholder")}
              maxLength={220}
              className="rounded-xl"
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary-soft/45 p-3.5 text-xs leading-relaxed text-foreground">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            <p>{t("onboarding.optInNotice")}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-[11px] text-muted-foreground">{t("onboarding.localStorageNote")}</p>
            <Button type="submit" className="gap-1.5 rounded-xl">
              <BookHeart aria-hidden="true" className="size-4" />
              {t("onboarding.createBtn")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
