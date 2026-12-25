"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, BookHeart, CheckCircle2, Circle, KeyRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export function VaultItemsSidebar({ readiness, beneficiaryCount }) {
  const t = useTranslations("DeathVault");

  return (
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
                  count: beneficiaryCount,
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
  );
}
