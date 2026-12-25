"use client";

import { useFormatter, useTranslations } from "next-intl";
import { History } from "lucide-react";

export function CareHistoryTab({ activityHistory }) {
  const t = useTranslations("FamilyCare");
  const format = useFormatter();

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <h2 className="text-sm font-bold text-foreground">
        {t("activityHistory")}
      </h2>
      {activityHistory.length === 0 ? (
        <p className="mt-4 text-xs text-muted-foreground">{t("noActivity")}</p>
      ) : (
        <div className="mt-3 divide-y divide-border">
          {activityHistory.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center gap-2 py-3 text-xs"
            >
              <History aria-hidden="true" className="size-4 text-primary" />
              <span className="font-semibold text-foreground">{item.label}</span>
              <span className="rounded-full bg-secondary-surface px-2.5 py-0.5 text-[0.7rem] font-medium">
                {t(`statuses.${item.status}`)}
              </span>
              <time className="ml-auto text-muted-foreground">
                {format.dateTime(new Date(`${item.date}T${item.time}`), "short")}{" "}
                ·{" "}
                {format.dateTime(new Date(`${item.date}T${item.time}`), "time")}
              </time>
              <span className="text-muted-foreground">
                {t("confirmedBy")} {item.actorName}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
