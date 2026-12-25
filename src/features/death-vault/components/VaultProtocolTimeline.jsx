"use client";

import { useTranslations } from "next-intl";
import {
  CheckCircle2,
  Clock3,
  HeartPulse,
  ShieldCheck,
  Snowflake,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const STAGES = [
  { key: "active", icon: HeartPulse },
  { key: "verifying", icon: Users },
  { key: "cooling", icon: Clock3 },
  { key: "released", icon: ShieldCheck },
];

export function VaultProtocolTimeline({ stage, coolingDays }) {
  const t = useTranslations("DeathVault");
  const stageOrder = ["active", "verifying", "cooling", "released"];
  const currentIdx = stage === "frozen" ? 0 : stageOrder.indexOf(stage);

  return (
    <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-section font-semibold text-foreground">{t("safetyTab.timelineTitle")}</h2>
            <p className="mt-0.5 text-caption text-muted-foreground">{t("safetyTab.timelineSubtitle")}</p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              stage === "frozen"
                ? "bg-destructive/10 text-destructive"
                : stage === "released"
                  ? "bg-success-soft text-success"
                  : stage === "cooling" || stage === "verifying"
                    ? "bg-warning-soft text-warning"
                    : "bg-primary-soft text-primary"
            }`}
          >
            {stage === "frozen" && <Snowflake aria-hidden="true" className="size-3.5" />}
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
                      ? "border-success/35 bg-success-soft/45"
                      : "border-border bg-background/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`flex size-8 items-center justify-center rounded-lg ${
                      isCurrent
                        ? "bg-primary text-primary-foreground"
                        : completed
                          ? "bg-success text-success-foreground"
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
                  {t(`stages.${key}.title`, { days: coolingDays })}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {t(`stages.${key}.desc`, { days: coolingDays })}
                </p>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
