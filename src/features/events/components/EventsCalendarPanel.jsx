"use client";

import { useTranslations } from "next-intl";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatLocalizedNumber } from "@/features/events/utils/events";

export function EventsCalendarPanel({
  events,
  now,
  locale,
  intlLocale,
  view,
  onViewChange,
  month,
  weekStart,
  onStepCalendar,
  onGoToToday,
  onSelectEvent,
}) {
  const t = useTranslations("Events");

  const monthTitle = new Intl.DateTimeFormat(intlLocale, {
    month: "long",
    year: "numeric",
  }).format(month);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekTitle = `${new Intl.DateTimeFormat(intlLocale, {
    month: "short",
    day: "numeric",
  }).format(weekStart)} – ${new Intl.DateTimeFormat(intlLocale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(weekEnd)}`;
  const calendarHeaderTitle = view === "week" ? weekTitle : monthTitle;
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0
  ).getDate();
  const calendarEvents = events.filter((event) => {
    const date = new Date(event.start);
    return (
      date.getFullYear() === month.getFullYear() &&
      date.getMonth() === month.getMonth()
    );
  });
  const days =
    view === "week"
      ? Array.from({ length: 7 }, (_, index) => {
          const date = new Date(weekStart);
          date.setDate(date.getDate() + index);
          return date;
        })
      : Array.from(
          { length: daysInMonth },
          (_, index) => new Date(month.getFullYear(), month.getMonth(), index + 1)
        );

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t("previousMonth")}
            onClick={() => onStepCalendar(-1)}
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </Button>
          <h2 className="min-w-36 text-center text-sm font-bold text-foreground">
            {calendarHeaderTitle}
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t("nextMonth")}
            onClick={() => onStepCalendar(1)}
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onGoToToday}
            className="ml-1 h-7 rounded-lg px-2.5 text-[11px]"
          >
            {t("todayBtn")}
          </Button>
        </div>
        <div className="flex gap-1 rounded-xl bg-secondary-surface/80 p-1">
          {["month", "week", "list"].map((key) => (
            <Button
              key={key}
              type="button"
              size="sm"
              variant={view === key ? "secondary" : "ghost"}
              aria-pressed={view === key}
              onClick={() => onViewChange(key)}
              className="h-7 rounded-lg px-2.5 text-xs"
            >
              {t(`views.${key}`)}
            </Button>
          ))}
        </div>
      </div>

      {view === "list" ? (
        <div className="divide-y divide-border">
          {calendarEvents.map((event) => (
            <button
              type="button"
              key={event.id}
              onClick={() => onSelectEvent(event.id)}
              className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-secondary-surface/60"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <CalendarDays aria-hidden="true" className="size-4" />
              </span>
              <span className="flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {event.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Intl.DateTimeFormat(intlLocale, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(event.start))}
                </span>
              </span>
            </button>
          ))}
          {!calendarEvents.length && (
            <p className="p-8 text-center text-xs text-muted-foreground">
              {t("noCalendarEvents")}
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-7 border-b border-border bg-secondary-surface/55">
            {["sun", "mon", "tue", "wed", "thu", "fri", "sat"].map((key) => (
              <div
                key={key}
                className="py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
              >
                {t(`weekdays.${key}`)}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {view === "month" &&
              Array.from({ length: firstDay }, (_, index) => (
                <div
                  key={`blank-${index}`}
                  className="min-h-16 border-b border-r border-border/50 bg-secondary-surface/25 sm:min-h-24"
                />
              ))}
            {days.map((day) => {
              const dayEvents = events.filter((event) => {
                const d = new Date(event.start);
                return (
                  d.getFullYear() === day.getFullYear() &&
                  d.getMonth() === day.getMonth() &&
                  d.getDate() === day.getDate()
                );
              });
              const isToday = day.toDateString() === now.toDateString();
              return (
                <div
                  key={day.toISOString()}
                  className={`min-h-16 border-b border-r border-border/50 p-1.5 sm:min-h-24 sm:p-2 ${
                    dayEvents.length ? "bg-primary-soft/25" : ""
                  }`}
                >
                  <span
                    className={`inline-flex size-6 items-center justify-center rounded-full text-xs font-medium ${
                      isToday
                        ? "bg-primary font-bold text-primary-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    {new Intl.DateTimeFormat(intlLocale, { day: "numeric" }).format(
                      day
                    )}
                  </span>
                  {dayEvents.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1 sm:hidden">
                      {dayEvents.slice(0, 3).map((event) => (
                        <button
                          key={event.id}
                          type="button"
                          onClick={() => onSelectEvent(event.id)}
                          aria-label={event.name}
                          className="size-2.5 rounded-full bg-primary"
                        />
                      ))}
                    </div>
                  )}
                  <div className="mt-1 hidden space-y-1 sm:block">
                    {dayEvents.slice(0, 2).map((event) => (
                      <button
                        key={event.id}
                        type="button"
                        onClick={() => onSelectEvent(event.id)}
                        className="w-full truncate rounded-md bg-primary-soft px-1.5 py-0.5 text-left text-[11px] font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
                        title={event.name}
                      >
                        {event.name}
                      </button>
                    ))}
                    {dayEvents.length > 2 && (
                      <p className="text-[10px] font-medium text-muted-foreground">
                        +{formatLocalizedNumber(dayEvents.length - 2, locale)}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
