"use client";

import { useFormatter, useTranslations } from "next-intl";
import { ArrowRight, CheckCircle2, Heart } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export function DashboardHeader({
  greetingKey,
  displayFirstName,
  checkedIn,
  onToggleCheckIn,
  activeEmergency,
  remainingCareCount,
}) {
  const t = useTranslations("Dashboard");
  const format = useFormatter();
  const todayLabel = format.dateTime(new Date(), "short");

  return (
    <section className="space-y-3.5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-timestamp font-medium text-muted-foreground">
            {todayLabel}
          </p>
          <h1 className="mt-0.5 text-page font-bold tracking-tight text-foreground">
            {t(`timeGreeting.${greetingKey}`, {
              name: displayFirstName || t("fallbackName"),
            })}
          </h1>
          <p className="mt-1 text-caption text-muted-foreground">
            {t("warmSubtitle")}
          </p>
        </div>

        <Button
          type="button"
          variant={checkedIn ? "secondary" : "outline"}
          onClick={onToggleCheckIn}
          className={`min-h-10 shrink-0 rounded-xl px-4 font-medium ${
            checkedIn
              ? "border border-success/35 bg-success-soft text-success hover:bg-success-soft"
              : "border-border bg-card text-foreground shadow-xs hover:border-primary/50 hover:bg-primary-soft/40"
          }`}
        >
          {checkedIn ? (
            <CheckCircle2 aria-hidden="true" className="size-4" />
          ) : (
            <Heart aria-hidden="true" className="size-4 text-primary" />
          )}
          {checkedIn ? t("checkIn.done") : t("checkIn.cta")}
        </Button>
      </div>

      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-caption ${
          activeEmergency
            ? "border-destructive/35 bg-destructive/10 text-foreground"
            : remainingCareCount > 0
              ? "border-border bg-card text-foreground"
              : "border-success/35 bg-success-soft text-foreground"
        }`}
      >
        <div className="flex items-center gap-2.5 font-medium">
          <span
            aria-hidden="true"
            className={`size-2 shrink-0 rounded-full ${
              activeEmergency
                ? "bg-destructive"
                : remainingCareCount > 0
                  ? "bg-brand-accent"
                  : "bg-success"
            }`}
          />
          <span>
            {activeEmergency
              ? activeEmergency.title
              : remainingCareCount > 0
                ? t("pulse.carePending", {
                    count: format.number(remainingCareCount),
                  })
                : t("pulse.allCalm")}
          </span>
        </div>

        <Link
          href={activeEmergency ? "/emergency" : "/family-care"}
          className={`inline-flex items-center gap-1 font-semibold hover:underline ${
            activeEmergency ? "text-destructive" : "text-primary"
          }`}
        >
          {activeEmergency ? t("pulse.openEmergency") : t("pulse.openCare")}
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>
    </section>
  );
}
