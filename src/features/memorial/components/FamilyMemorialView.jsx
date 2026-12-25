"use client";

import { useMemo } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  Award,
  BookOpen,
  FileText,
  FileVideo,
  Flame,
  Image as ImageIcon,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  buildAiBiography,
  formatNumber,
  formatYear,
  normalizeEntryMedia,
  sortTimelineChronologically,
} from "@/features/memorial/utils";
import { MemorialMemberAvatar } from "@/features/memorial/components/MemorialMemberAvatar";
import { MemorialAiCompanionCard } from "@/features/memorial/components/MemorialAiCompanionCard";
import { MemorialTributeWall } from "@/features/memorial/components/MemorialTributeWall";

const CATEGORY_ICONS = {
  notes: FileText,
  photos: ImageIcon,
  videos: Video,
  achievements: Award,
  chapters: BookOpen,
};

export function FamilyMemorialView({
  memorial,
  sessionUserId,
  sessionUserName,
  canModerate = false,
  onToggleCandle,
  onAddTribute,
  onDeleteTribute,
}) {
  const t = useTranslations("Memorial");
  const locale = useLocale();

  const consentedDataset = useMemo(
    () =>
      sortTimelineChronologically(
        (memorial.items || []).filter((item) => item.visibility === "memorial"),
      ),
    [memorial.items],
  );

  const biography = useMemo(
    () => (memorial.consent?.allowAiCompanion ? buildAiBiography(consentedDataset, locale) : null),
    [memorial.consent?.allowAiCompanion, consentedDataset, locale],
  );

  const candleUserKey = sessionUserId || "guest";
  const hasLitCandle = Boolean(memorial.candlesByUser?.[candleUserKey]);
  const candleCount = Object.values(memorial.candlesByUser || {}).filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Heirloom Memorial Hero */}
      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xs">
        <div className="grid gap-6 bg-primary-soft/35 p-5 sm:p-6 md:grid-cols-[auto_1fr] md:items-center">
          <MemorialMemberAvatar
            person={{ name: memorial.displayName, portrait: memorial.portrait }}
            sizeClass="size-24 rounded-2xl text-2xl sm:size-28"
            sizes="112px"
            className="ring-2 ring-primary/20"
          />

          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-primary ring-1 ring-border">
                <ShieldCheck aria-hidden="true" className="size-3.5" />
                {t("family.systemPublishedBadge")}
              </span>
              {memorial.consent?.allowAiCompanion && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  <Sparkles aria-hidden="true" className="size-3.5" />
                  {t("family.aiConsentedBadge")}
                </span>
              )}
              {memorial.protocol?.publishedAt && (
                <span className="text-[11px] text-muted-foreground">
                  {t("family.publishedOn", { date: memorial.protocol.publishedAt })}
                </span>
              )}
            </div>

            <div>
              <h2 className="text-section font-bold text-foreground">{memorial.displayName}</h2>
              {memorial.spaceName && (
                <p className="text-xs font-medium text-muted-foreground">{memorial.spaceName}</p>
              )}
            </div>

            {(memorial.epitaph || memorial.consent?.farewellHeadline) && (
              <p className="max-w-2xl text-sm italic leading-relaxed text-foreground/90">
                “{memorial.epitaph || memorial.consent.farewellHeadline}”
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                type="button"
                size="sm"
                variant={hasLitCandle ? "secondary" : "default"}
                onClick={onToggleCandle}
                className="gap-1.5 rounded-xl"
              >
                <Flame aria-hidden="true" className={`size-4 ${hasLitCandle ? "text-brand-accent-foreground" : ""}`} />
                {hasLitCandle
                  ? t("family.candleLit", { count: formatNumber(candleCount, locale) })
                  : t("family.lightCandle", { count: formatNumber(candleCount, locale) })}
              </Button>
              <span className="text-xs text-muted-foreground">
                {t("family.datasetCount", { count: formatNumber(consentedDataset.length, locale) })}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(19rem,0.75fr)]">
        {/* Left: Read-Only Chronological Life Archive */}
        <div className="space-y-5">
          {biography && (
            <section className="rounded-2xl border border-primary/20 bg-primary-soft/35 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-card-heading font-semibold text-foreground">
                  <Sparkles aria-hidden="true" className="size-4 text-primary" />
                  {t("ai.biographyTitle")}
                </h3>
                <span className="text-[11px] text-muted-foreground">
                  {t("ai.groundedSources", { count: formatNumber(biography.sourceCount, locale) })}
                </span>
              </div>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-foreground/90">
                {biography.paragraphs.map((para, index) => (
                  <p key={index}>{para}</p>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-card-heading font-semibold text-foreground">
                {t("family.preservedDatasetHeading")}
              </h3>
              <span className="rounded-full bg-secondary-surface px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                {t("family.readOnlyBadge")}
              </span>
            </div>

            {consentedDataset.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                {t("family.emptyDataset")}
              </p>
            ) : (
              <div className="space-y-3">
                {consentedDataset.map((item) => {
                  const Icon = CATEGORY_ICONS[item.category] || FileText;
                  const media = normalizeEntryMedia(item);
                  return (
                    <article key={item.id} className="rounded-xl border border-border bg-background/60 p-4">
                      <div className="flex items-start gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                          <Icon aria-hidden="true" className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-semibold text-primary">
                              {t(`categories.${item.category}`)}
                            </span>
                            {item.year && (
                              <span className="text-[11px] text-muted-foreground">
                                · {formatYear(item.year, locale)}
                              </span>
                            )}
                          </div>
                          <h4 className="mt-0.5 text-sm font-bold text-foreground">{item.title}</h4>
                          <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">
                            {item.summary}
                          </p>
                          {media.length > 0 && (
                            <div className="mt-3 grid gap-2 sm:grid-cols-2">
                              {media.map((entry) =>
                                entry.kind === "image" && entry.url ? (
                                  <div key={entry.id} className="relative h-44 w-full overflow-hidden rounded-lg border border-border">
                                    <Image
                                      src={entry.url}
                                      alt={entry.name}
                                      fill
                                      sizes="360px"
                                      unoptimized
                                      className="object-cover"
                                    />
                                  </div>
                                ) : (
                                  <div
                                    key={entry.id}
                                    className="flex items-center gap-2 rounded-lg border border-border bg-secondary-surface/60 px-3 py-2 text-xs text-foreground"
                                  >
                                    <FileVideo className="size-4 shrink-0 text-primary" />
                                    <span className="truncate">{entry.name}</span>
                                  </div>
                                ),
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right: Grounded AI Companion + Tribute Wall */}
        <aside className="space-y-5">
          {memorial.consent?.allowAiCompanion && consentedDataset.some((i) => i.allowAi) && (
            <MemorialAiCompanionCard consentedDataset={consentedDataset} />
          )}

          <MemorialTributeWall
            tributes={memorial.tributes}
            sessionUserId={sessionUserId}
            sessionUserName={sessionUserName}
            canModerate={canModerate}
            onAddTribute={onAddTribute}
            onDeleteTribute={onDeleteTribute}
          />
        </aside>
      </div>
    </div>
  );
}
