"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  Award,
  BookHeart,
  BookOpen,
  Eye,
  FileText,
  FileVideo,
  Image as ImageIcon,
  Lock,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DATASET_CATEGORIES,
  GUIDED_PROMPTS,
  formatNumber,
  formatYear,
  normalizeEntryMedia,
} from "@/features/memorial/utils";

const CATEGORY_ICONS = {
  notes: FileText,
  photos: ImageIcon,
  videos: Video,
  achievements: Award,
  chapters: BookOpen,
};

export function MemorialArchiveTab({
  state,
  stats,
  isLocked,
  filteredItems,
  query,
  onQueryChange,
  categoryFilter,
  onCategoryFilterChange,
  visibilityFilter,
  onVisibilityFilterChange,
  sortBy,
  onSortByChange,
  onOpenPrompt,
  onAddMemory,
  onReadItem,
  onEditItem,
  onRequestDeleteItem,
  onToggleMemorial,
  onToggleAi,
}) {
  const t = useTranslations("Memorial");
  const locale = useLocale();

  return (
    <div className="space-y-5">
      {isLocked && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-secondary-surface px-4 py-3 text-xs text-muted-foreground">
          <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>{t("archive.readOnlyNotice")}</p>
        </div>
      )}

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-card-heading font-semibold text-foreground">
              {t("archive.readinessTitle")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("archive.readinessSubtitle", {
                memorialCount: formatNumber(stats.memorialCount, locale),
                aiCount: formatNumber(stats.aiCount, locale),
              })}
            </p>
          </div>
          <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
            {t("archive.readinessScore", {
              percent: formatNumber(stats.readiness, locale),
            })}
          </span>
        </div>

        <Progress value={stats.readiness} className="mt-3 h-2" />

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {DATASET_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat] || FileText;
            return (
              <button
                key={cat}
                type="button"
                onClick={() =>
                  onCategoryFilterChange((c) => (c === cat ? "all" : cat))
                }
                className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                  categoryFilter === cat
                    ? "border-primary bg-primary-soft/60"
                    : "border-border bg-background/60 hover:border-primary/40"
                }`}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold tabular-nums text-foreground">
                    {formatNumber(stats.byCategory[cat], locale)}
                  </p>
                  <p className="text-[11px] leading-tight text-muted-foreground">
                    {t(`categories.${cat}`)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-2xs">
        <div className="flex items-center gap-2">
          <Sparkles aria-hidden="true" className="size-4 text-primary" />
          <h2 className="text-card-heading font-semibold text-foreground">
            {t("archive.promptsTitle")}
          </h2>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {GUIDED_PROMPTS.map((prompt) => (
            <button
              key={prompt.id}
              type="button"
              disabled={isLocked}
              onClick={() => onOpenPrompt(prompt)}
              className="rounded-xl border border-dashed border-border bg-background/60 p-3.5 text-left transition hover:border-primary hover:bg-primary-soft/35 disabled:opacity-60"
            >
              <span className="text-[11px] font-semibold text-primary">
                {t(`categories.${prompt.category}`)}
              </span>
              <p className="mt-1 text-xs font-medium leading-snug text-foreground">
                {t(`prompts.${prompt.id}.question`)}
              </p>
            </button>
          ))}
        </div>
      </section>

      {state.items.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-2xs">
          <div className="flex flex-wrap gap-2.5">
            <div className="relative min-w-[14rem] flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                className="h-9 rounded-xl pl-9 text-xs"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder={t("archive.searchPlaceholder")}
                aria-label={t("archive.searchPlaceholder")}
              />
            </div>
            <Select value={categoryFilter} onValueChange={onCategoryFilterChange}>
              <SelectTrigger
                className="h-9 w-full rounded-xl text-xs sm:w-48"
                aria-label={t("archive.filterLabel")}
              >
                <SelectValue placeholder={t("archive.allCategories")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("archive.allCategories")}</SelectItem>
                {DATASET_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {t(`categories.${cat}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={onSortByChange}>
              <SelectTrigger
                className="h-9 w-full rounded-xl text-xs sm:w-44"
                aria-label={t("archive.sortLabel")}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">
                  {t("archive.sortOptions.newest")}
                </SelectItem>
                <SelectItem value="chronological">
                  {t("archive.sortOptions.chronological")}
                </SelectItem>
                <SelectItem value="title">
                  {t("archive.sortOptions.title")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
            {["all", "private", "memorial", "ai"].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => onVisibilityFilterChange(key)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  visibilityFilter === key
                    ? "bg-primary-soft text-primary"
                    : "text-muted-foreground hover:bg-secondary-surface hover:text-foreground"
                }`}
              >
                {t(`archive.visibilityFilters.${key}`)}
              </button>
            ))}
          </div>
        </div>
      )}

      {filteredItems.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredItems.map((item) => {
            const Icon = CATEGORY_ICONS[item.category] || FileText;
            const inMemorial = item.visibility === "memorial";
            const media = normalizeEntryMedia(item);
            const firstImage = media.find((m) => m.kind === "image" && m.url);
            const videoItem = media.find((m) => m.kind === "video");

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-2xs transition hover:border-primary/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <div>
                        <span className="text-[11px] font-semibold text-primary">
                          {t(`categories.${item.category}`)}
                        </span>
                        {item.year && (
                          <span className="ml-1.5 text-[11px] text-muted-foreground">
                            · {formatYear(item.year, locale)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("actions.readItem", { title: item.title })}
                        onClick={() => onReadItem(item)}
                      >
                        <Eye className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={isLocked}
                        aria-label={t("actions.editItem", { title: item.title })}
                        onClick={() => onEditItem(item)}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={isLocked}
                        aria-label={t("actions.deleteItem", { title: item.title })}
                        onClick={() => onRequestDeleteItem(item)}
                        className="hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onReadItem(item)}
                    className="mt-3 block w-full text-left"
                  >
                    <h3 className="text-sm font-bold text-foreground hover:text-primary">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                      {item.summary}
                    </p>
                  </button>

                  {firstImage && (
                    <div className="relative mt-3 h-40 w-full overflow-hidden rounded-xl border border-border">
                      <Image
                        src={firstImage.url}
                        alt={firstImage.name}
                        fill
                        sizes="420px"
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  )}

                  {videoItem && (
                    <div className="mt-3 flex items-center gap-2 rounded-lg border border-border bg-secondary-surface/60 px-3 py-2 text-[11px] text-muted-foreground">
                      <FileVideo aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                      <span className="truncate">{videoItem.name}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => onToggleMemorial(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-50 ${
                      inMemorial
                        ? "bg-success-soft text-success"
                        : "bg-secondary-surface text-muted-foreground"
                    }`}
                  >
                    {inMemorial ? <Eye className="size-3" /> : <Lock className="size-3" />}
                    {inMemorial
                      ? t("archive.includedInMemorial")
                      : t("archive.privateDraft")}
                  </button>

                  <button
                    type="button"
                    disabled={!inMemorial || isLocked}
                    onClick={() => onToggleAi(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-45 ${
                      inMemorial && item.allowAi
                        ? "bg-primary-soft text-primary"
                        : "bg-secondary-surface text-muted-foreground"
                    }`}
                  >
                    <Sparkles className="size-3" />
                    {inMemorial && item.allowAi
                      ? t("archive.aiEnabled")
                      : t("archive.aiOff")}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : state.items.length > 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <Search className="mx-auto size-8 text-muted-foreground/70" />
          <p className="mt-3 text-sm font-semibold text-foreground">
            {t("archive.noMatchesTitle")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("archive.noMatchesDesc")}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              onQueryChange("");
              onCategoryFilterChange("all");
              onVisibilityFilterChange("all");
            }}
            className="mt-4 rounded-xl"
          >
            {t("archive.clearFiltersBtn")}
          </Button>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <BookHeart className="mx-auto size-8 text-muted-foreground/70" />
          <p className="mt-3 text-sm font-semibold text-foreground">
            {t("archive.emptyTitle")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("archive.emptyDescription")}
          </p>
          {!isLocked && (
            <Button
              type="button"
              size="sm"
              onClick={onAddMemory}
              className="mt-4 gap-1.5 rounded-xl"
            >
              <Plus className="size-4" />
              {t("actions.addMemory")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
