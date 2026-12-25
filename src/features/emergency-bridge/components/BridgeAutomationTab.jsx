"use client";

import { useTranslations } from "next-intl";
import {
  ArrowRight,
  CheckCircle2,
  Radio,
  ScanFace,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { todayIso } from "@/lib/dateUtils";
import { Switch } from "@/components/ui/switch";

const AUTOMATION_KEYS = [
  "autoCaptureGpsOnScan",
  "autoNotifyFamilyInApp",
  "autoPostEmergencyFeed",
];

export function BridgeAutomationTab({
  card,
  saving,
  onUpdateCard,
  onEnrollPhoto,
  onRemovePhoto,
}) {
  const t = useTranslations("EmergencyBridge");

  function handleFilePick(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    onEnrollPhoto?.(file);
  }

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-2">
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Radio aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h2 className="text-card-heading font-semibold text-foreground">
              {t("automation.title")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("automation.subtitle")}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {AUTOMATION_KEYS.map((key) => (
            <div
              key={key}
              className="flex items-start justify-between gap-4 rounded-xl border border-border bg-surface p-3.5"
            >
              <div>
                <p className="text-xs font-bold text-foreground">
                  {t(`automation.toggles.${key}.label`)}
                </p>
                <p className="mt-0.5 text-[0.72rem] leading-relaxed text-muted-foreground">
                  {t(`automation.toggles.${key}.desc`)}
                </p>
              </div>
              <Switch
                checked={Boolean(card.automation?.[key])}
                disabled={saving}
                onCheckedChange={() =>
                  onUpdateCard({
                    automation: {
                      ...(card.automation || {}),
                      [key]: !card.automation?.[key],
                    },
                  })
                }
                aria-label={t(`automation.toggles.${key}.label`)}
              />
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-primary/25 bg-primary-soft/50 p-3.5 text-xs text-foreground">
          <p className="font-semibold text-primary">
            {t("automation.cascadeTitle")}
          </p>
          <p className="mt-1 text-[0.72rem] leading-relaxed text-muted-foreground">
            {t("automation.cascadeDesc")}
          </p>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/12 text-destructive">
            <ScanFace aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h2 className="text-card-heading font-semibold text-foreground">
              {t("photoId.cardTitle")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("photoId.cardSubtitle")}
            </p>
          </div>
        </div>

        <div className="flex items-start justify-between gap-4 rounded-xl border border-primary/25 bg-primary-soft/35 p-4">
          <div>
            <p className="text-xs font-bold text-foreground">
              {t("photoId.optInLabel")}
            </p>
            <p className="mt-0.5 text-[0.72rem] leading-relaxed text-muted-foreground">
              {t("photoId.optInDesc")}
            </p>
          </div>
          <Switch
            checked={Boolean(card.aiPhotoIdEnabled)}
            disabled={saving}
            onCheckedChange={() =>
              onUpdateCard({
                aiPhotoIdEnabled: !card.aiPhotoIdEnabled,
                aiPhotoIdConsentDate: !card.aiPhotoIdEnabled
                  ? todayIso()
                  : null,
              })
            }
            aria-label={t("photoId.optInLabel")}
          />
        </div>

        {/* Local Reference Photo Enrollment */}
        <div className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-foreground">
                {t("photoId.referenceTitle")}
              </p>
              <p className="mt-0.5 text-[0.72rem] text-muted-foreground">
                {card.hasPhotoReference
                  ? t("photoId.referenceEnrolled")
                  : t("photoId.referenceMissing")}
              </p>
            </div>
            {card.hasPhotoReference && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[0.68rem] font-semibold text-success">
                <CheckCircle2 aria-hidden="true" className="size-3" />
                {t("photoId.enrolledBadge")}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <label
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 ${
                saving || !card.aiPhotoIdEnabled
                  ? "pointer-events-none opacity-55"
                  : ""
              }`}
            >
              <Upload aria-hidden="true" className="size-3.5" />
              {card.hasPhotoReference
                ? t("photoId.replaceReference")
                : t("photoId.uploadReference")}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={saving || !card.aiPhotoIdEnabled}
                className="sr-only"
                onChange={handleFilePick}
              />
            </label>
            {!card.aiPhotoIdEnabled && (
              <p className="w-full text-[0.7rem] text-muted-foreground">
                {t("photoId.consentRequiredHint")}
              </p>
            )}
            {card.hasPhotoReference && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={saving}
                className="h-8 gap-1.5 rounded-lg text-xs text-destructive hover:text-destructive"
                onClick={() => onRemovePhoto?.()}
              >
                <Trash2 aria-hidden="true" className="size-3.5" />
                {t("photoId.removeReference")}
              </Button>
            )}
          </div>
        </div>

        <ul className="space-y-1.5 text-xs text-muted-foreground">
          {["guard1", "guard2", "guard3"].map((k) => (
            <li key={k} className="flex items-start gap-2">
              <ShieldCheck
                aria-hidden="true"
                className="mt-0.5 size-3.5 shrink-0 text-success"
              />
              <span>{t(`photoId.${k}`)}</span>
            </li>
          ))}
        </ul>

        <Button asChild className="w-full gap-2 rounded-xl">
          <Link href="/bridge/identify">
            <ScanFace aria-hidden="true" className="size-4" />
            {t("photoId.openPortal")}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Button>
      </section>
    </div>
  );
}
