"use client";

import { useDashboardOverview } from "@/features/dashboard/hooks/useDashboardOverview";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { DashboardCareSnapshotCard } from "@/features/dashboard/components/DashboardCareSnapshotCard";
import { DashboardFamilyHubCard } from "@/features/dashboard/components/DashboardFamilyHubCard";
import { FamilyMomentsCarousel } from "@/features/dashboard/components/FamilyMomentsCarousel";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function DashboardPage() {
  const ws = useDashboardOverview();
  const t = useTranslations("Dashboard");

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-10">
      {ws.overviewLoading && <p role="status" className="text-caption text-muted-foreground">{t("overviewLoading")}</p>}
      {ws.overviewError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger bg-danger-soft p-4 text-danger">
          <p>{t("overviewLoadError")}</p>
          <Button type="button" variant="outline" onClick={ws.retryOverview}>{t("retryOverview")}</Button>
        </div>
      )}
      <DashboardHeader
        greetingKey={ws.greetingKey}
        displayFirstName={ws.displayFirstName}
        checkedIn={ws.checkedIn}
        onToggleCheckIn={ws.toggleCheckIn}
        activeEmergency={ws.activeEmergency}
        remainingCareCount={ws.remainingCareCount}
      />

      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <DashboardCareSnapshotCard
          todayCareItems={ws.todayCareItems}
          busyCareId={ws.busyCareId}
          onMarkCareDone={ws.markCareDone}
          pending={ws.pending}
        />

        <DashboardFamilyHubCard
          familyCircleItems={ws.familyCircleItems}
          dbUpcomingEvent={ws.dbUpcomingEvent}
          memorialSummary={ws.memorialSummary}
        />
      </div>

      <FamilyMomentsCarousel posts={ws.carouselPosts} />
    </main>
  );
}
