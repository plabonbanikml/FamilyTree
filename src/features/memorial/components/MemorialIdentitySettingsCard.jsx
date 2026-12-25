"use client";

import { useTranslations } from "next-intl";
import {
  AlertCircle,
  Copy,
  ImagePlus,
  Link2,
  RefreshCw,
  Save,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ALLOWED_IMAGE_ACCEPT } from "@/features/memorial/utils";
import { MemorialMemberAvatar } from "@/features/memorial/components/MemorialMemberAvatar";

export function MemorialIdentitySettingsCard({
  state,
  isLocked,
  portraitError,
  invitePreviewUrl,
  onPortraitUpload,
  onRemovePortrait,
  onUpdateDisplayName,
  onUpdateEpitaph,
  onPatchConsent,
  onAudienceChange,
  onCopyInviteLink,
  onRotateInviteLink,
  onSaveSettings,
}) {
  const t = useTranslations("Memorial");
  const { consent } = state;

  return (
    <>
      <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
        <CardContent className="space-y-4 p-5">
          <div>
            <h2 className="text-card-heading font-semibold text-foreground">
              {t("consent.identityTitle")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("consent.identitySubtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <MemorialMemberAvatar
              person={{ name: state.displayName, portrait: state.portrait }}
              sizeClass="size-16 rounded-2xl text-lg"
              sizes="64px"
              className="ring-2 ring-border"
            />
            <div className="flex flex-wrap items-center gap-2">
              <label
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed px-3 py-2 text-xs font-medium transition-colors ${
                  isLocked
                    ? "cursor-not-allowed border-border bg-muted text-muted-foreground opacity-60"
                    : "border-primary/40 bg-secondary-surface/50 text-foreground hover:bg-primary-soft/40"
                }`}
              >
                <ImagePlus aria-hidden="true" className="size-3.5 text-primary" />
                {t("consent.uploadPortraitBtn")}
                <input
                  type="file"
                  accept={ALLOWED_IMAGE_ACCEPT}
                  disabled={isLocked}
                  className="sr-only"
                  onChange={onPortraitUpload}
                />
              </label>
              {state.portrait && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={isLocked}
                  onClick={onRemovePortrait}
                  className="h-9 rounded-xl text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  {t("consent.removePortraitBtn")}
                </Button>
              )}
            </div>
          </div>
          {portraitError && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
              <AlertCircle className="size-3.5 shrink-0" />
              {portraitError}
            </p>
          )}

          <div className="space-y-1.5">
            <Label
              htmlFor="consent-display-name"
              className="text-xs font-semibold text-foreground"
            >
              {t("onboarding.displayNameLabel")}
            </Label>
            <Input
              id="consent-display-name"
              disabled={isLocked}
              value={state.displayName || ""}
              onChange={(e) => onUpdateDisplayName(e.target.value)}
              placeholder={t("onboarding.displayNamePlaceholder")}
              maxLength={80}
              className="rounded-xl"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
        <CardContent className="space-y-5 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-card-heading font-semibold text-foreground">
                {t("consent.title")}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("consent.subtitle")}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              disabled={isLocked}
              onClick={onSaveSettings}
              className="gap-1.5 rounded-xl text-xs"
            >
              <Save aria-hidden="true" className="size-3.5" />
              {t("consent.saveBtn")}
            </Button>
          </div>

          <div className="space-y-3">
            <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background/60 p-3.5">
              <div>
                <Label htmlFor="consent-publish" className="text-xs font-semibold text-foreground">
                  {t("consent.publishLabel")}
                </Label>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {t("consent.publishDesc")}
                </p>
              </div>
              <Switch
                id="consent-publish"
                disabled={isLocked}
                checked={consent.publishMemorial}
                onCheckedChange={(checked) => {
                  onPatchConsent({
                    publishMemorial: checked,
                    ...(!checked
                      ? { autoPostToFamily: false, allowAiCompanion: false }
                      : {}),
                  });
                }}
              />
            </div>

            <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background/60 p-3.5">
              <div>
                <Label htmlFor="consent-autopost" className="text-xs font-semibold text-foreground">
                  {t("consent.autoPostLabel")}
                </Label>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {t("consent.autoPostDesc")}
                </p>
              </div>
              <Switch
                id="consent-autopost"
                disabled={isLocked || !consent.publishMemorial}
                checked={consent.publishMemorial && consent.autoPostToFamily}
                onCheckedChange={(checked) =>
                  onPatchConsent({ autoPostToFamily: checked })
                }
              />
            </div>

            <div className="flex items-start justify-between gap-4 rounded-xl border border-primary/25 bg-primary-soft/35 p-3.5">
              <div>
                <Label
                  htmlFor="consent-ai"
                  className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
                >
                  <Sparkles aria-hidden="true" className="size-3.5 text-primary" />
                  {t("consent.aiLabel")}
                </Label>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {t("consent.aiDesc")}
                </p>
              </div>
              <Switch
                id="consent-ai"
                disabled={isLocked || !consent.publishMemorial}
                checked={consent.publishMemorial && consent.allowAiCompanion}
                onCheckedChange={(checked) =>
                  onPatchConsent({ allowAiCompanion: checked })
                }
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="consent-audience" className="text-xs font-semibold text-foreground">
                  {t("consent.audienceLabel")}
                </Label>
                <Select
                  value={consent.audience}
                  disabled={isLocked}
                  onValueChange={onAudienceChange}
                >
                  <SelectTrigger id="consent-audience" className="w-full rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="immediate">
                      {t("consent.audiences.immediate")}
                    </SelectItem>
                    <SelectItem value="family">
                      {t("consent.audiences.family")}
                    </SelectItem>
                    <SelectItem value="invite">
                      {t("consent.audiences.invite")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="consent-cooling" className="text-xs font-semibold text-foreground">
                  {t("onboarding.coolingLabel")}
                </Label>
                <Select
                  value={String(consent.coolingDays || 7)}
                  disabled={isLocked}
                  onValueChange={(val) =>
                    onPatchConsent({ coolingDays: Number(val) })
                  }
                >
                  <SelectTrigger id="consent-cooling" className="w-full rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">
                      {t("consent.coolingOption", { days: 7 })}
                    </SelectItem>
                    <SelectItem value="14">
                      {t("consent.coolingOption", { days: 14 })}
                    </SelectItem>
                    <SelectItem value="30">
                      {t("consent.coolingOption", { days: 30 })}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {consent.audience === "invite" && (
              <div className="space-y-2 rounded-xl border border-primary/25 bg-primary-soft/35 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Link2 aria-hidden="true" className="size-3.5 text-primary" />
                  {t("consent.inviteLinkLabel")}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-lg border border-border bg-surface px-3 py-1.5 font-mono text-[11px] text-foreground">
                    {invitePreviewUrl}
                  </code>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={onCopyInviteLink}
                    className="h-8 gap-1 rounded-lg text-[11px]"
                  >
                    <Copy className="size-3" />
                    {t("consent.copyInviteBtn")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={isLocked}
                    onClick={onRotateInviteLink}
                    className="h-8 gap-1 rounded-lg text-[11px]"
                  >
                    <RefreshCw className="size-3" />
                    {t("consent.rotateInviteBtn")}
                  </Button>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="consent-epitaph" className="text-xs font-semibold text-foreground">
                {t("onboarding.epitaphLabel")}
              </Label>
              <Textarea
                id="consent-epitaph"
                rows={2}
                disabled={isLocked}
                value={state.epitaph || ""}
                onChange={(e) => onUpdateEpitaph(e.target.value)}
                placeholder={t("onboarding.epitaphPlaceholder")}
                maxLength={220}
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="consent-headline" className="text-xs font-semibold text-foreground">
                {t("consent.farewellHeadlineLabel")}
              </Label>
              <Input
                id="consent-headline"
                disabled={isLocked}
                value={consent.farewellHeadline || ""}
                onChange={(e) =>
                  onPatchConsent({ farewellHeadline: e.target.value })
                }
                placeholder={t("consent.farewellPlaceholder")}
                maxLength={140}
                className="rounded-xl"
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
