"use client";

import { useTranslations } from "next-intl";
import {
  CheckCircle2,
  Clock3,
  HeartPulse,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getProtocolStage } from "@/features/death-vault/utils";

const STAGES = [
  { key: "active", icon: HeartPulse },
  { key: "verifying", icon: Users },
  { key: "cooling", icon: Clock3 },
  { key: "released", icon: ShieldCheck },
];

export function VaultSafetyTab({
  state,
  onHeartbeatCheckIn,
  onChangeHeartbeatDays,
  onChangeCoolingDays,
  onToggleFreeze,
  onOpenAccessKey,
}) {
  const t = useTranslations("DeathVault");
  const stage = getProtocolStage(state);
  const stageOrder = ["active", "verifying", "cooling", "released"];
  const currentIdx = stage === "frozen" ? 0 : stageOrder.indexOf(stage);

  return (
    <div className="space-y-5">
      {/* 4-Step Visual Release Protocol Timeline */}
      <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-section font-semibold text-foreground">{t("safetyTab.timelineTitle")}</h2>
              <p className="mt-0.5 text-caption text-muted-foreground">{t("safetyTab.timelineSubtitle")}</p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                stage === "frozen"
                  ? "bg-red-500/12 text-red-700 dark:text-red-300"
                  : stage === "released"
                    ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                    : stage === "cooling" || stage === "verifying"
                      ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      : "bg-primary-soft text-primary"
              }`}
            >
              {stage === "frozen" && <Snowflake className="size-3.5" />}
              {t(`stages.${stage}.badge`)}
            </span>
          </div>

          <ol className="grid gap-3 md:grid-cols-4">
            {STAGES.map(({ key, icon: Icon }, idx) => {
              const completed = idx < currentIdx;
              const isCurrent = idx === currentIdx && stage !== "frozen";
              return (
                <li
                  key={key}
                  className={`relative rounded-xl border p-3.5 transition-colors ${
                    isCurrent
                      ? "border-primary bg-primary-soft/45 shadow-2xs"
                      : completed
                        ? "border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/15"
                        : "border-border/75 bg-background/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex size-8 items-center justify-center rounded-lg ${
                        isCurrent
                          ? "bg-primary text-primary-foreground"
                          : completed
                            ? "bg-emerald-600 text-white"
                            : "bg-secondary-surface text-muted-foreground"
                      }`}
                    >
                      {completed ? <CheckCircle2 className="size-4" /> : <Icon className="size-4" />}
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      0{idx + 1}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs font-bold text-foreground">
                    {t(`stages.${key}.title`, { days: state.coolingDays })}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {t(`stages.${key}.desc`, { days: state.coolingDays })}
                  </p>
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>

      {/* Heartbeat + Cooling-Off + Freeze + Access Key */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Heartbeat / Proof of Life Switch */}
        <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
                  <HeartPulse aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-foreground">{t("safetyTab.heartbeatTitle")}</h3>
                  <p className="text-xs text-muted-foreground">{t("safetyTab.heartbeatSubtitle")}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary-surface/65 p-3.5 text-xs">
              <div>
                <p className="text-muted-foreground">{t("safetyTab.lastCheckIn")}</p>
                <p className="mt-0.5 font-semibold text-foreground">{state.lastCheckIn}</p>
              </div>
              <Button type="button" size="sm" onClick={onHeartbeatCheckIn} className="gap-1.5 rounded-xl">
                <HeartPulse aria-hidden="true" className="size-3.5" />
                {t("safetyTab.checkInNow")}
              </Button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">{t("safetyTab.inactivityWindow")}</label>
              <Select value={String(state.heartbeatDays)} onValueChange={(val) => onChangeHeartbeatDays(Number(val))}>
                <SelectTrigger className="w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">{t("safetyTab.daysOption", { days: 30 })}</SelectItem>
                  <SelectItem value="90">{t("safetyTab.daysOption", { days: 90 })}</SelectItem>
                  <SelectItem value="180">{t("safetyTab.daysOption", { days: 180 })}</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground">
                {t("safetyTab.heartbeatExplainer", { days: state.heartbeatDays })}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Cooling-Off Period + Emergency Freeze + Access Key */}
        <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
                <ShieldAlert aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-foreground">{t("safetyTab.coolingTitle")}</h3>
                <p className="text-xs text-muted-foreground">{t("safetyTab.coolingSubtitle")}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">{t("safetyTab.coolingWindow")}</label>
              <Select value={String(state.coolingDays)} onValueChange={(val) => onChangeCoolingDays(Number(val))}>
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

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/75 bg-background/60 p-3.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">{t("accessKey.title")}</p>
                <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{state.accessKey}</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={onOpenAccessKey} className="gap-1.5 rounded-xl text-xs">
                <KeyRound aria-hidden="true" className="size-3.5" />
                {t("accessKey.viewKit")}
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200/80 bg-red-50/55 p-3.5 dark:border-red-900/40 dark:bg-red-950/20">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-foreground">
                  {state.protocol.disputed ? t("releaseFrozen") : t("safetyTab.emergencyBrake")}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{t("safetyNote")}</p>
              </div>
              <Button
                type="button"
                variant={state.protocol.disputed ? "default" : "outline"}
                size="sm"
                onClick={onToggleFreeze}
                className="rounded-xl text-xs"
              >
                {state.protocol.disputed ? t("resolveDispute") : t("dispute")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
