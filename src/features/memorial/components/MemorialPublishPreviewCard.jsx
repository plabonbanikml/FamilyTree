"use client";

import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatNumber } from "@/features/memorial/utils";

export function MemorialPublishPreviewCard({
  state,
  stage,
  canAutoPublish,
  consentedItemsCount,
  aiBioPreview,
}) {
  const t = useTranslations("Memorial");
  const locale = useLocale();
  const { consent } = state;

  return (
    <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
      <CardContent className="space-y-4 p-5">
        <div>
          <h2 className="text-card-heading font-semibold text-foreground">
            {t("preview.title")}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("preview.subtitle")}
          </p>
        </div>

        {!canAutoPublish ? (
          <div className="rounded-xl border border-dashed border-border bg-secondary-surface/50 p-5 text-center text-xs leading-relaxed text-muted-foreground">
            {t("preview.requirementsNotMet")}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl border border-primary/25 bg-background p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-[11px] font-semibold text-success">
                  <CheckCircle2 className="size-3" />
                  {stage === "published"
                    ? t("preview.simulatedLiveBadge")
                    : t("preview.scheduledBadge")}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {t(`consent.audiences.${consent.audience}`)}
                </span>
              </div>

              <p className="mt-3 text-sm font-bold text-foreground">
                {state.displayName} — {t("preview.autoPostHeading")}
              </p>
              {(consent.farewellHeadline || state.epitaph) && (
                <p className="mt-1 text-xs italic text-foreground/85">
                  “{consent.farewellHeadline || state.epitaph}”
                </p>
              )}

              <p className="mt-2.5 text-[11px] text-muted-foreground">
                {t("preview.datasetSummary", {
                  count: formatNumber(consentedItemsCount, locale),
                })}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-primary-soft/35 p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Sparkles className="size-3.5 text-primary" />
                {t("ai.previewHeading")}
              </h3>
              {consent.allowAiCompanion && aiBioPreview ? (
                <div className="mt-2 space-y-1.5 text-xs leading-relaxed text-foreground/90">
                  {aiBioPreview.paragraphs.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                  <p className="pt-1 text-[11px] text-muted-foreground">
                    {t("ai.groundedSources", {
                      count: formatNumber(aiBioPreview.sourceCount, locale),
                    })}
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">
                  {t("ai.disabledByConsent")}
                </p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
