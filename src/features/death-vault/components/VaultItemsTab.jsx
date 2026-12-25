"use client";

import { useTranslations } from "next-intl";
import {
  ArrowRight,
  BookHeart,
  CheckCircle2,
  Circle,
  Eye,
  KeyRound,
  Paperclip,
  Pencil,
  Search,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  VAULT_CATEGORIES,
  VAULT_TEMPLATES,
  getPersonFromMembers,
  getShortName,
  normalizeAttachments,
} from "@/features/death-vault/utils";
import { getCategoryMeta } from "@/features/death-vault/components/vaultTheme";
import { VaultMemberAvatar } from "@/features/death-vault/components/VaultMemberAvatar";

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
            {filteredItems.map((item) => {
              const meta = getCategoryMeta(item.category);
              const Icon = meta.icon;
              const attachments = normalizeAttachments(item);
              const assignedIds = Array.isArray(item.beneficiaries)
                ? item.beneficiaries
                : [];
              const isUnassigned =
                item.rule !== "never" && assignedIds.length === 0;

              return (
                <article
                  key={item.id}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-2xs transition-all hover:border-primary/40 hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                        >
                          <Icon aria-hidden="true" className="size-3" />
                          {t(`categories.${item.category}`)}
                        </span>
                        {item.priority === "immediate" && (
                          <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-bold text-warning">
                            {t("priorities.immediateShort")}
                          </span>
                        )}
                        {isUnassigned && (
                          <span className="rounded-full bg-brand-accent-soft px-2 py-0.5 text-[10px] font-semibold text-brand-accent-foreground">
                            {t("unassignedBadge")}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={t("readItem", { title: item.title })}
                          onClick={() => onReadItem(item)}
                          className="text-muted-foreground hover:text-primary"
                        >
                          <Eye className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={lockedByReport}
                          aria-label={t("editItem", { title: item.title })}
                          onClick={() => onEditItem(item)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={lockedByReport}
                          aria-label={t("deleteItem", { title: item.title })}
                          onClick={() => onRequestDeleteItem(item)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onReadItem(item)}
                      className="mt-2.5 block w-full text-left focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <h3 className="text-sm font-bold leading-snug text-foreground group-hover:text-primary">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                        {item.note || t("emptyNoteFallback")}
                      </p>
                    </button>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {attachments.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary-surface px-2.5 py-1 text-[11px] font-medium text-foreground">
                          <Paperclip aria-hidden="true" className="size-3 shrink-0 text-primary" />
                          {t("attachmentsCount", { count: attachments.length })}
                        </span>
                      )}
                      {item.rule === "manual" &&
                        !item.manualReleasedAt &&
                        stage === "active" &&
                        assignedIds.length > 0 && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onManualOwnerRelease(item.id)}
                            className="h-7 gap-1 rounded-lg px-2.5 text-[11px]"
                          >
                            <Send aria-hidden="true" className="size-3" />
                            {t("releaseManualNowBtn")}
                          </Button>
                        )}
                      {item.manualReleasedAt && (
                        <span className="rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-semibold text-success">
                          {t("simTab.ownerReleasedBadge")}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                    <div className="flex min-w-0 items-center">
                      {assignedIds.length > 0 ? (
                        <>
                          <div className="flex items-center -space-x-1.5">
                            {assignedIds.slice(0, 3).map((id) => {
                              const person = getPersonFromMembers(members, id);
                              return (
                                <VaultMemberAvatar
                                  key={id}
                                  person={person || { name: "?" }}
                                  sizeClass="size-6"
                                  sizes="24px"
                                  className="ring-2 ring-surface"
                                />
                              );
                            })}
                          </div>
                          <span className="truncate pl-2 text-[11px] font-medium text-muted-foreground">
                            {assignedIds
                              .map((id) =>
                                getShortName(
                                  getPersonFromMembers(members, id)?.name || ""
                                )
                              )
                              .filter(Boolean)
                              .join(", ") ||
                              t("assignedCountShort", {
                                count: assignedIds.length,
                              })}
                          </span>
                        </>
                      ) : (
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {item.rule === "never"
                            ? t("ownerOnlyBadge")
                            : t("unassignedBadge")}
                        </span>
                      )}
                    </div>

                    <span className="shrink-0 rounded-md bg-secondary-surface px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      {t(`ruleShort.${item.rule}`)}
                    </span>
                  </div>
                </article>
              );
            })}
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

      <aside className="space-y-4">
        <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground">
                {t("readinessTitle")}
              </h2>
              <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary">
                {readiness.percent}%
              </span>
            </div>
            <Progress value={readiness.percent} className="h-2" />
            <ul className="space-y-2.5">
              {readiness.checks.map((check) => (
                <li key={check.key} className="flex items-center gap-2.5 text-xs">
                  {check.done ? (
                    <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-success" />
                  ) : (
                    <Circle aria-hidden="true" className="size-4 shrink-0 text-muted-foreground/50" />
                  )}
                  <span
                    className={check.done ? "text-foreground" : "text-muted-foreground"}
                  >
                    {t(`readinessChecks.${check.key}`)}
                  </span>
                </li>
              ))}
            </ul>
            {readiness.unassignedCount > 0 && (
              <p className="rounded-xl bg-brand-accent-soft/75 px-3 py-2 text-[11px] font-medium text-brand-accent-foreground">
                {t("unassignedReminder", { count: readiness.unassignedCount })}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
          <CardContent className="space-y-3 p-5">
            <h2 className="text-sm font-bold text-foreground">
              {t("ecosystem.title")}
            </h2>
            <Link
              href="/beneficiary-access"
              className="flex items-center gap-3 rounded-xl border border-border bg-background/70 p-3 transition-colors hover:border-primary/40 hover:bg-primary-soft/25"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
                <KeyRound className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-foreground">
                  {t("ecosystem.beneficiaryTitle")}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {t("ecosystem.beneficiaryDesc", {
                    count: state.beneficiaryIds.length,
                  })}
                </p>
              </div>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>

            <Link
              href="/memorial"
              className="flex items-center gap-3 rounded-xl border border-border bg-background/70 p-3 transition-colors hover:border-primary/40 hover:bg-primary-soft/25"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <BookHeart className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-foreground">
                  {t("ecosystem.memorialTitle")}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {t("ecosystem.memorialDesc")}
                </p>
              </div>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
