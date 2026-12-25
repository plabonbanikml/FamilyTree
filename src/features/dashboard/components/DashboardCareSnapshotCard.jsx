"use client";

import { useFormatter, useTranslations } from "next-intl";
import { ArrowRight, ArrowUpRight, Check, HeartHandshake } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

function attentionHref(item) {
  if (item.kind?.includes("CLAIM") || item.kind?.includes("RELATIONSHIP")) {
    return "/family-tree";
  }
  return "/notifications";
}

export function DashboardCareSnapshotCard({
  todayCareItems,
  busyCareId,
  onMarkCareDone,
  pending,
}) {
  const t = useTranslations("Dashboard");
  const notices = useTranslations("Notifications");
  const nav = useTranslations("AppNav");
  const format = useFormatter();

  const notificationTitle = (item) =>
    item.kind
      ? notices(`kinds.${item.kind}.title`)
      : notices(`items.${item.key}.title`);

  return (
    <section className="flex min-w-0 flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2.5 text-card-heading font-semibold text-foreground">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <HeartHandshake aria-hidden="true" className="size-4" />
            </span>
            {t("schedule")}
          </h2>
          <Link
            href="/family-care"
            className="inline-flex items-center gap-1 text-timestamp font-semibold text-primary hover:underline"
          >
            {nav("familyCare")}
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>

        {todayCareItems.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-secondary-surface/40 p-5 text-center">
            <p className="text-caption text-muted-foreground">
              {t("emptyCareToday")}
            </p>
            <Button asChild size="sm" variant="outline" className="mt-3 rounded-xl">
              <Link href="/family-care">{nav("familyCare")}</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-3.5 divide-y divide-border/80">
            {todayCareItems.map((item) => {
              const done = item.status === "completed";
              return (
                <div
                  key={item.occurrenceId}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-baseline gap-3">
                    <span className="w-16 shrink-0 text-timestamp font-semibold text-primary">
                      {format.dateTime(
                        new Date(`${item.date}T${item.time}`),
                        "time"
                      )}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`truncate text-nav font-medium ${
                          done
                            ? "text-muted-foreground line-through"
                            : "text-foreground"
                        }`}
                      >
                        {item.task.title}
                      </p>
                      <p className="truncate text-timestamp text-muted-foreground">
                        {item.task.recipientName}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    disabled={done || busyCareId === item.occurrenceId}
                    variant={done ? "secondary" : "outline"}
                    onClick={() => onMarkCareDone(item)}
                    className={`h-8 shrink-0 rounded-lg px-2.5 text-timestamp ${
                      done ? "bg-success-soft text-success hover:bg-success-soft" : ""
                    }`}
                  >
                    <Check aria-hidden="true" className="size-3" />
                    {done ? t("doneLabel") : t("markDone")}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {pending.length > 0 && (
        <div className="mt-4 border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-caption font-semibold text-foreground">
              {t("attention")}
            </h3>
            <Link
              href="/notifications"
              className="text-timestamp font-semibold text-primary hover:underline"
            >
              {t("seeAll")}
            </Link>
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {pending.slice(0, 2).map((item) => (
              <Link
                key={item.id}
                href={attentionHref(item)}
                className="group flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary-surface/60 px-3 py-2.5 text-caption transition-colors hover:border-primary/40 hover:bg-primary-soft/35"
              >
                <span className="truncate font-medium text-foreground">
                  {notificationTitle(item)}
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
