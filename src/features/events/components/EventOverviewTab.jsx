"use client";

import { useTranslations } from "next-intl";
import { Clock3, MapPin, MessageCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { formatLocalizedNumber } from "@/features/events/utils/events";

export function EventOverviewTab({
  event,
  date,
  advanced,
  tasks,
  announcements,
  progressValue,
  locale,
}) {
  const t = useTranslations("Events");

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-4">
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-2xs">
          <h2 className="text-card-heading font-semibold text-foreground">
            {t("aboutEvent")}
          </h2>
          <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
            {event.description || t("noDescription")}
          </p>
          <div className="mt-4 grid gap-3 text-xs text-muted-foreground sm:grid-cols-2">
            <p className="flex items-center gap-2">
              <Clock3 aria-hidden="true" className="size-4 shrink-0 text-primary" />
              {date}
            </p>
            <p className="flex items-center gap-2">
              <MapPin aria-hidden="true" className="size-4 shrink-0 text-primary" />
              {event.location || t("locationTbd")}
            </p>
          </div>
        </section>

        {advanced && (
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-2xs">
            <h2 className="text-card-heading font-semibold text-foreground">
              {t("preparationProgress")}
            </h2>
            <div className="mt-3 flex items-center gap-3">
              <Progress value={progressValue} className="flex-1" />
              <span className="text-xs font-bold tabular-nums text-primary">
                {formatLocalizedNumber(progressValue, locale)}%
              </span>
            </div>
            {tasks
              .filter((item) => !item.done)
              .slice(0, 3)
              .map((item) => (
                <p key={item.id} className="mt-2.5 text-xs text-foreground">
                  <span className="mr-2 inline-block size-2 rounded-full bg-brand-accent" />
                  {item.title}
                </p>
              ))}
          </section>
        )}

        {announcements.map((announcement, i) => (
          <div
            key={i}
            className="rounded-xl border border-primary/20 bg-primary-soft/50 p-4 text-xs text-foreground"
          >
            <MessageCircle aria-hidden="true" className="mr-2 inline size-4 text-primary" />
            {announcement}
          </div>
        ))}
      </div>

      <aside className="space-y-4">
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-2xs">
          <h2 className="text-sm font-bold text-foreground">{t("quickInfo")}</h2>
          <div className="mt-3 space-y-2.5 text-xs text-muted-foreground">
            <p>
              {t("reminder")}:{" "}
              <span className="font-medium text-foreground">
                {t(`reminders.${event.reminder || "none"}`)}
              </span>
            </p>
            <p>
              {t("recurrence")}:{" "}
              <span className="font-medium text-foreground">
                {t(`recurrences.${event.recurrence || "none"}`)}
              </span>
            </p>
            <p>
              {t("visibility")}:{" "}
              <span className="font-medium text-foreground">
                {t(event.visibility === "family" ? "familyOnly" : "invitedOnly")}
              </span>
            </p>
          </div>
        </section>
      </aside>
    </div>
  );
}
