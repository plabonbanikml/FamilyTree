"use client";

import { useFormatter, useTranslations } from "next-intl";
import {
  Activity,
  Apple,
  CalendarDays,
  Check,
  Droplets,
  HeartHandshake,
  HeartPulse,
  Pill,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MemberAvatar } from "@/components/shared/MemberAvatar";

const ICONS = {
  medical: Pill,
  nutrition: Apple,
  hydration: Droplets,
  physical: Activity,
  appointment: CalendarDays,
  wellness: HeartPulse,
  daily: HeartHandshake,
  custom: ShieldCheck,
};

export function CareTaskCard({ item, sessionUserName, busy, onRecordOccurrence }) {
  const t = useTranslations("FamilyCare");
  const format = useFormatter();

  const Icon = ICONS[item.task.category] || ShieldCheck;
  const recipientLabel = item.task.recipientName || sessionUserName || t("you");

  return (
    <article className="rounded-2xl border border-border bg-card p-4 shadow-xs transition-colors hover:border-primary/35 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-foreground">
              {item.task.title}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <span>{t(`categories.${item.task.category}`)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-foreground">
                {format.dateTime(new Date(`${item.date}T${item.time}`), "time")}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MemberAvatar
                  person={{
                    name: recipientLabel,
                    avatar:
                      item.task.recipientAvatar ||
                      item.task.assignedToAvatar ||
                      null,
                  }}
                  variant="compact"
                  sizeClass="size-4 text-[0.55rem]"
                  sizes="16px"
                />
                <span>{recipientLabel}</span>
              </span>
            </div>
            {item.task.instructions && (
              <p className="mt-2 text-xs leading-relaxed text-foreground/85">
                {item.task.instructions}
              </p>
            )}
            {item.task.reviewRequired && (
              <p className="mt-2 text-xs font-medium text-warning">
                {t("prescriptionReview")}
              </p>
            )}
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold ${
            item.status === "completed"
              ? "bg-success-soft text-success"
              : item.status === "due"
                ? "bg-warning-soft text-warning"
                : "bg-secondary-surface text-muted-foreground"
          }`}
        >
          {t(`statuses.${item.status}`)}
        </span>
      </div>

      {["due", "upcoming", "unconfirmed", "snoozed"].includes(item.status) && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            disabled={busy}
            className="h-9 rounded-xl"
            onClick={() => onRecordOccurrence(item, "completed")}
          >
            <Check aria-hidden="true" className="size-4" />
            {item.task.category === "medical"
              ? t("markTaken")
              : t("markComplete")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            className="h-9 rounded-xl"
            onClick={() => onRecordOccurrence(item, "snoozed")}
          >
            {t("snooze")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busy}
            className="h-9 rounded-xl"
            onClick={() => onRecordOccurrence(item, "skipped")}
          >
            {t("skip")}
          </Button>
        </div>
      )}
    </article>
  );
}
