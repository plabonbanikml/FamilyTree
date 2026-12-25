"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { addDaysIso, listOccurrences } from "@/features/family-care/utils/care";

export function CareCalendarTab({
  visibleTasks,
  today,
  shift,
  onShiftChange,
  sessionUserName,
}) {
  const t = useTranslations("FamilyCare");
  const format = useFormatter();

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-foreground">{t("careCalendar")}</h2>
        <div className="flex gap-2">
          {shift !== 0 && (
            <Button
              size="sm"
              variant="outline"
              className="rounded-xl text-xs"
              onClick={() => onShiftChange(0)}
            >
              {t("jumpToday")}
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            className="rounded-xl text-xs"
            onClick={() => onShiftChange((v) => v - 1)}
          >
            {t("previous")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-xl text-xs"
            onClick={() => onShiftChange((v) => v + 1)}
          >
            {t("next")}
          </Button>
        </div>
      </div>
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {listOccurrences(visibleTasks, addDaysIso(today, shift * 7), 7).map(
          (item) => (
            <div
              key={item.occurrenceId}
              className="rounded-xl border border-border bg-surface p-3"
            >
              <p className="text-xs font-semibold text-primary">
                {format.dateTime(new Date(`${item.date}T12:00`), "short")} ·{" "}
                {format.dateTime(new Date(`${item.date}T${item.time}`), "time")}
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {item.task.title}
              </p>
              <p className="text-xs text-muted-foreground">
                {item.task.recipientName || sessionUserName || t("you")} ·{" "}
                {t(`statuses.${item.status}`)}
              </p>
            </div>
          )
        )}
      </div>
    </section>
  );
}
