"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { VAULT_CATEGORIES, VAULT_TEMPLATES } from "@/features/death-vault/utils";
import { getCategoryMeta } from "@/features/death-vault/components/vaultTheme";
import { VaultItemCard } from "@/features/death-vault/components/VaultItemCard";
import { VaultItemsSidebar } from "@/features/death-vault/components/VaultItemsSidebar";

export function VaultItemsTab({
  state,
  members,
  stage,
  lockedByReport,
  readiness,
  filteredItems,
  categoryCounts,
  query,
  onQueryChange,
  categoryFilter,
  onCategoryFilterChange,
  statusFilter,
  onStatusFilterChange,
  sortBy,
  onSortByChange,
  onNewItem,
  onReadItem,
  onEditItem,
  onRequestDeleteItem,
  onManualOwnerRelease,
}) {
  const t = useTranslations("DeathVault");

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(18.5rem,0.75fr)]">
      <section className="space-y-4">
        {state.items.length > 0 && (
          <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[14rem] flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(e) => onQueryChange(e.target.value)}
                  placeholder={t("search")}
                  aria-label={t("search")}
                  className="h-9 rounded-xl pl-9 text-xs"
                />
              </div>

              <Select value={sortBy} onValueChange={onSortByChange}>
                <SelectTrigger className="h-9 w-[11rem] rounded-xl text-xs" aria-label={t("sort.label")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="updated">{t("sort.updated")}</SelectItem>
                  <SelectItem value="urgency">{t("sort.urgency")}</SelectItem>
                  <SelectItem value="title">{t("sort.title")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("filter")}>
              <button
                type="button"
                onClick={() => onCategoryFilterChange("all")}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  categoryFilter === "all"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                }`}
              >
                {t("allCategories")}
                <span className="opacity-75">({categoryCounts.all})</span>
              </button>
              {VAULT_CATEGORIES.map((key) => {
                const meta = getCategoryMeta(key);
                const Icon = meta.icon;
                const active = categoryFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onCategoryFilterChange(key)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    <Icon aria-hidden="true" className="size-3.5" />
                    {t(`categories.${key}`)}
                    {categoryCounts[key] > 0 && (
                      <span className="opacity-75">({categoryCounts[key]})</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
              {["all", "immediate", "unassigned", "manual"].map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onStatusFilterChange(key)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    statusFilter === key
                      ? "bg-primary-soft text-primary"
                      : "text-muted-foreground hover:bg-secondary-surface hover:text-foreground"
                  }`}
                >
                  {t(`statusFilters.${key}`)}
                </button>
              ))}
            </div>
          </div>
        )}

        {state.items.length === 0 ? (
          <div className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-2xs">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-brand-accent-foreground">
                <Sparkles aria-hidden="true" className="size-3.5" />
                {t("quickStart.eyebrow")}
              </p>
              <h2 className="text-base font-bold text-foreground">{t("emptyTitle")}</h2>
              <p className="text-xs text-muted-foreground">{t("quickStart.subtitle")}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {VAULT_TEMPLATES.map((tpl) => {
                const meta = getCategoryMeta(tpl.category);
                const Icon = meta.icon;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    disabled={lockedByReport}
                    onClick={() => onNewItem(tpl)}
                    className="group flex items-start gap-3 rounded-xl border border-border bg-background/60 p-4 text-left transition-all hover:border-primary/45 hover:bg-primary-soft/25 disabled:opacity-60"
                  >
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${meta.iconBox}`}
                    >
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-foreground group-hover:text-primary">
                        {t(`categories.${tpl.category}`)}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                        {t(tpl.titleKey)}
                      </p>
                    </div>
                    <ArrowRight
                      aria-hidden="true"
                      className="mt-1 size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ) : filteredItems.length ? (
          <div className="grid gap-3.5 md:grid-cols-2">
            {filteredItems.map((item) => (
              <VaultItemCard
                key={item.id}
                item={item}
                members={members}
                stage={stage}
                lockedByReport={lockedByReport}
                onReadItem={onReadItem}
                onEditItem={onEditItem}
                onRequestDeleteItem={onRequestDeleteItem}
                onManualOwnerRelease={onManualOwnerRelease}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
            <Search className="mx-auto size-8 text-muted-foreground/70" />
            <p className="mt-3 text-sm font-semibold text-foreground">
              {t("noFilterMatchesTitle")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("noFilterMatchesDesc")}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                onQueryChange("");
                onCategoryFilterChange("all");
                onStatusFilterChange("all");
              }}
              className="mt-4 rounded-xl"
            >
              {t("clearFiltersBtn")}
            </Button>
          </div>
        )}
      </section>

      <VaultItemsSidebar
        readiness={readiness}
        beneficiaryCount={state.beneficiaryIds.length}
      />
    </div>
  );
}
