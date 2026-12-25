"use client";

import { useFormatter, useTranslations } from "next-intl";
import { MessageCircle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export function EmergencyOverviewTab({
  emergency,
  currentUserId,
  activeSlots,
  tasks,
  fmt,
  onGoSupport,
}) {
  const t = useTranslations("EmergencyFeed");
  const format = useFormatter();

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <h2 className="text-card-heading font-semibold text-foreground">
          {t("situationOverview")}
        </h2>
        <p className="whitespace-pre-wrap text-body text-foreground">
          {emergency.description}
        </p>
        <p className="text-caption text-muted-foreground">
          {t("createdAt")} {fmt(emergency.createdAt)} · {t("lastUpdated")}{" "}
          {fmt(emergency.updatedAt)}
        </p>
        <div className="rounded-xl border border-border bg-secondary-surface/60 p-4">
          <p className="text-caption font-semibold text-foreground">
            {t("notEmergencyService")}
          </p>
          <p className="mt-1 text-caption text-muted-foreground">
            {t("safetyNotice")}
          </p>
        </div>
        {emergency.resolutionSummary && (
          <div className="rounded-xl border border-success/30 bg-success-soft p-4 text-nav text-success">
            {emergency.resolutionSummary}
          </div>
        )}
      </section>

      <aside className="space-y-4">
        <section className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <h2 className="text-nav font-semibold text-foreground">
            {t("supportNeeded")}
          </h2>
          <p className="mt-2 text-caption text-muted-foreground">
            {t("slotCount", {
              count: format.number(
                activeSlots.filter(
                  (s) => (s.volunteers?.length || 0) < s.capacity
                ).length
              ),
            })}
          </p>
          <p className="mt-1 text-caption text-muted-foreground">
            {t("taskCount", {
              count: format.number(
                tasks.filter((tk) => tk.status !== "done").length
              ),
            })}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-3 rounded-xl"
            onClick={onGoSupport}
          >
            {t("coordinateSupport")}
          </Button>
        </section>

        <section className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <h2 className="text-nav font-semibold text-foreground">
            {t("latestSituationUpdate")}
          </h2>
          <p className="mt-2 text-caption text-muted-foreground">
            {emergency.updates[0]?.text || t("noUpdates")}
          </p>
        </section>

        <section className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <h2 className="text-nav font-semibold text-foreground">
            {t("coordinatorContact")}
          </h2>
          <p className="mt-2 text-nav font-medium text-foreground">
            {emergency.authorName}
          </p>
          {emergency.contactPhone && (
            <a
              href={`tel:${emergency.contactPhone}`}
              className="mt-1 block text-caption font-medium text-primary hover:underline"
            >
              {emergency.contactPhone}
            </a>
          )}
          {emergency.authorId && emergency.authorId !== currentUserId && (
            <Button asChild variant="outline" size="sm" className="mt-3 rounded-xl">
              <Link href={`/messages?userId=${encodeURIComponent(emergency.authorId)}`}>
                <MessageCircle aria-hidden="true" className="size-4" />
                {t("messageCoordinator")}
              </Link>
            </Button>
          )}
        </section>
      </aside>
    </div>
  );
}
