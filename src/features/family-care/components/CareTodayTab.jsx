"use client";

import { useFormatter, useTranslations } from "next-intl";
import { CalendarDays, CheckCheck, Clock3, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CareTaskCard } from "@/features/family-care/components/CareTaskCard";
import { addDaysIso } from "@/features/family-care/utils/care";

export function CareTodayTab({
  range,
  onRangeChange,
  shift,
  onShiftChange,
  startDate,
  loading,
  visibleTasksCount,
  occurrences,
  groupedOccurrences,
  dueCount,
  completedCount,
  pendingGrantsCount,
  sessionUserName,
  busy,
  onRecordOccurrence,
}) {
  const t = useTranslations("FamilyCare");
  const format = useFormatter();

  const statTiles = [
    {
      icon: CalendarDays,
      count: occurrences.length,
      label: range === "week" ? "scheduledThisWeek" : "scheduledToday",
      tone: "bg-primary-soft text-primary",
    },
    {
      icon: Clock3,
      count: dueCount,
      label: "dueNow",
      tone: "bg-warning-soft text-warning",
    },
    {
      icon: CheckCheck,
      count: completedCount,
      label: "completedToday",
      tone: "bg-success-soft text-success",
    },
    {
      icon: UsersRound,
      count: pendingGrantsCount,
      label: "pendingRequests",
      tone: "bg-primary-soft text-primary",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statTiles.map(({ icon: Icon, count, label, tone }) => (
          <section
            key={label}
            className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4 shadow-xs"
          >
            <span
              className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${tone}`}
            >
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="text-xl font-bold tabular-nums text-foreground">
                {format.number(count)}
              </p>
              <p className="text-xs text-muted-foreground">{t(label)}</p>
            </div>
          </section>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-section font-semibold text-foreground">
            {range === "week" ? t("weeksSchedule") : t("todaysSchedule")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {format.dateTime(new Date(`${startDate}T12:00`), "short")}
            {range === "week"
              ? ` — ${format.dateTime(new Date(`${addDaysIso(startDate, 6)}T12:00`), "short")}`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {shift !== 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 rounded-lg text-xs"
              onClick={() => onShiftChange(0)}
            >
              {t("jumpToday")}
            </Button>
          )}
          <div className="flex gap-1 rounded-xl bg-secondary-surface/80 p-1">
            <Button
              type="button"
              size="sm"
              variant={range === "day" ? "secondary" : "ghost"}
              className="h-7 rounded-lg text-xs"
              onClick={() => {
                onRangeChange("day");
                onShiftChange(0);
              }}
            >
              {t("dayView")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={range === "week" ? "secondary" : "ghost"}
              className="h-7 rounded-lg text-xs"
              onClick={() => {
                onRangeChange("week");
                onShiftChange(0);
              }}
            >
              {t("weekView")}
            </Button>
          </div>
        </div>
      </div>

      {range === "week" && (
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="rounded-xl text-xs"
            onClick={() => onShiftChange((v) => v - 1)}
          >
            {t("previousWeek")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-xl text-xs"
            onClick={() => onShiftChange((v) => v + 1)}
          >
            {t("nextWeek")}
          </Button>
        </div>
      )}

      {loading && visibleTasksCount === 0 ? (
        <div className="grid gap-3.5 lg:grid-cols-2">
          <div className="h-36 animate-pulse rounded-2xl border border-border bg-card" />
          <div className="h-36 animate-pulse rounded-2xl border border-border bg-card" />
        </div>
      ) : occurrences.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
          {t("noTasksToday")}
        </p>
      ) : range === "week" ? (
        <div className="space-y-5">
          {groupedOccurrences.map(([date, dayItems]) => (
            <section key={date} className="space-y-2.5">
              <h3 className="text-caption font-semibold text-primary">
                {format.dateTime(new Date(`${date}T12:00`), "short")} (
                {format.number(dayItems.length)})
              </h3>
              <div className="grid gap-3.5 lg:grid-cols-2">
                {dayItems.map((item) => (
                  <CareTaskCard
                    key={item.occurrenceId}
                    item={item}
                    sessionUserName={sessionUserName}
                    busy={busy}
                    onRecordOccurrence={onRecordOccurrence}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid gap-3.5 lg:grid-cols-2">
          {occurrences.map((item) => (
            <CareTaskCard
              key={item.occurrenceId}
              item={item}
              sessionUserName={sessionUserName}
              busy={busy}
              onRecordOccurrence={onRecordOccurrence}
            />
          ))}
        </div>
      )}
    </div>
  );
}
