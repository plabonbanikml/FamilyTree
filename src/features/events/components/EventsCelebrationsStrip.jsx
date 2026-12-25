"use client";

import { useTranslations } from "next-intl";
import { Gift, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EventsCelebrationsStrip({
  realCelebrations,
  onCreateFromCelebration,
  onSendWish,
}) {
  const t = useTranslations("Events");

  return (
    <aside className="space-y-4">
      <section className="rounded-2xl border border-border bg-surface p-4 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-foreground">{t("celebrations")}</h2>
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand-accent-soft text-brand-accent-foreground">
            <Gift aria-hidden="true" className="size-4" />
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {t("celebrationsDescription")}
        </p>

        {realCelebrations.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            {t("noCelebrationsYet")}
          </p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {realCelebrations.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-border bg-background/60 p-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-accent-soft text-xs font-bold text-brand-accent-foreground">
                    {item.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-foreground">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {t(`categories.${item.kind}`)} · {item.dateLabel}
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onCreateFromCelebration(item)}
                    className="h-8 rounded-lg px-2 text-[11px]"
                  >
                    {item.eventId ? t("viewEvent") : t("createEvent")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => onSendWish(item)}
                    className="h-8 gap-1 rounded-lg px-2 text-[11px]"
                  >
                    <Heart aria-hidden="true" className="size-3 text-destructive" />
                    {t("sendWish")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-primary/15 bg-primary-soft/50 p-4">
        <h2 className="text-xs font-bold text-primary">
          {t("eventPlanningTip")}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {t("planningTipDescription")}
        </p>
      </section>
    </aside>
  );
}
