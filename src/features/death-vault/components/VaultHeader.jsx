"use client";

import { useTranslations } from "next-intl";
import { KeyRound, LockKeyhole, Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export function VaultHeader({
  state,
  stage,
  lockedByReport,
  independentVerifierCount,
  overdueHeartbeat,
  onOpenAccessKey,
  onLockClick,
  onNewItem,
  onHeartbeatCheckIn,
}) {
  const t = useTranslations("DeathVault");

  const stageBadgeClass =
    stage === "frozen"
      ? "bg-destructive/10 text-destructive"
      : stage === "released"
        ? "bg-success-soft text-success"
        : stage === "cooling" || stage === "verifying"
          ? "bg-warning-soft text-warning"
          : "bg-primary-soft text-primary";

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-4 bg-primary-soft/45 px-5 py-5">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${stageBadgeClass}`}
            >
              <ShieldCheck aria-hidden="true" className="size-3" />
              {t(`stages.${stage}.badge`)}
            </span>
            {state.spaceName && (
              <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                {state.spaceName}
              </span>
            )}
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {state.vaultTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenAccessKey}
            className="h-9 gap-1.5 rounded-xl bg-surface text-xs"
          >
            <KeyRound aria-hidden="true" className="size-3.5 text-brand-accent-foreground" />
            <span>{t("accessKey.shortBtn")}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onLockClick}
            className="h-9 gap-1.5 rounded-xl bg-surface text-xs"
          >
            <LockKeyhole aria-hidden="true" className="size-3.5" />
            <span>{state.pin ? t("lockVault") : t("safetyTab.setPinShort")}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={lockedByReport}
            onClick={onNewItem}
            className="h-9 gap-1.5 rounded-xl text-xs"
          >
            <Plus aria-hidden="true" className="size-4" />
            {t("addItem")}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 divide-x divide-y divide-border border-t border-border sm:grid-cols-4 sm:divide-y-0">
        <div className="px-4 py-3">
          <p className="text-[11px] font-medium text-muted-foreground">
            {t("heroStats.items")}
          </p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
            {state.items.length}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-[11px] font-medium text-muted-foreground">
            {t("heroStats.beneficiaries")}
          </p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
            {state.beneficiaryIds.length}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-[11px] font-medium text-muted-foreground">
            {t("heroStats.verifiers")}
          </p>
          <p
            className={`mt-0.5 text-lg font-bold tabular-nums ${
              independentVerifierCount >= 2 ? "text-success" : "text-warning"
            }`}
          >
            {independentVerifierCount} / 2
          </p>
        </div>
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t("heroStats.heartbeat")}
            </p>
            <p className="mt-0.5 truncate text-xs font-semibold text-foreground">
              {state.lastCheckIn || t("safetyTab.neverCheckedIn")}
            </p>
          </div>
          {overdueHeartbeat && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onHeartbeatCheckIn}
              className="h-7 shrink-0 rounded-lg px-2 text-[11px] text-warning"
            >
              {t("heroStats.checkInShort")}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
