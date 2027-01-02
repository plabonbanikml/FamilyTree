"use client";

import { useTranslations } from "next-intl";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFamilyCareWorkspace } from "@/features/family-care/hooks/useFamilyCareWorkspace";
import { CareTaskDialog } from "@/features/family-care/components/CareTaskDialog";
import { CareTodayTab } from "@/features/family-care/components/CareTodayTab";
import { CarePlansTab } from "@/features/family-care/components/CarePlansTab";
import { CareAccessTab } from "@/features/family-care/components/CareAccessTab";
import { CareMedicalTab } from "@/features/family-care/components/CareMedicalTab";
import { CareCalendarTab } from "@/features/family-care/components/CareCalendarTab";
import { CareHistoryTab } from "@/features/family-care/components/CareHistoryTab";
import { MedicationScheduleDialog } from "@/features/family-care/components/MedicationScheduleDialog";

export function FamilyCarePage() {
  const t = useTranslations("FamilyCare");
  const ws = useFamilyCareWorkspace();

  function handleRecordOccurrence(item, status) {
    ws.patchTask(
      item.task.id,
      {
        action: "recordOccurrence",
        date: item.date,
        time: item.time,
        status,
      },
      "statusUpdateSent"
    );
  }

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-7xl space-y-4 pb-10">
      <h1 className="sr-only">{t("title")}</h1>

      {ws.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-caption text-destructive"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
            {t("loadError")}
          </span>
          <Button type="button" size="sm" variant="outline" onClick={ws.refresh}>
            <RefreshCw aria-hidden="true" className="size-3.5" />
            {t("retry")}
          </Button>
        </div>
      )}

      <Tabs value={ws.tab} onValueChange={ws.setTab} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl bg-secondary-surface/80 p-1 lg:w-auto">
            {["today", "tasks", "people", "medical", "calendar", "history"].map(
              (key) => (
                <TabsTrigger
                  key={key}
                  value={key}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                >
                  {t(`tabs.${key}`)}
                </TabsTrigger>
              )
            )}
          </TabsList>

          <CareTaskDialog
            onSave={ws.saveTask}
            eligiblePeople={ws.allPeople}
            eligibleCaregivers={ws.allPeople}
            currentUserId={ws.currentUserId || ""}
          />
        </div>

        <TabsContent value="today" className="mt-0 space-y-5">
          <CareTodayTab
            range={ws.range}
            onRangeChange={ws.setRange}
            shift={ws.shift}
            onShiftChange={ws.setShift}
            startDate={ws.startDate}
            loading={ws.loading}
            visibleTasksCount={ws.visibleTasks.length}
            occurrences={ws.occurrences}
            groupedOccurrences={ws.groupedOccurrences}
            dueCount={ws.dueCount}
            completedCount={ws.completedCount}
            pendingGrantsCount={ws.pendingGrants.length}
            sessionUserName={ws.sessionUserName}
            busy={ws.busy}
            onRecordOccurrence={handleRecordOccurrence}
          />
        </TabsContent>

        <TabsContent value="tasks" className="mt-0 space-y-4">
          <CarePlansTab
            visibleTasks={ws.visibleTasks}
            allPeople={ws.allPeople}
            currentUserId={ws.currentUserId}
            sessionUserName={ws.sessionUserName}
            busy={ws.busy}
            onSaveTask={ws.saveTask}
            onPatchTask={ws.patchTask}
          />
        </TabsContent>

        <TabsContent value="people" className="mt-0">
          <CareAccessTab
            currentUserId={ws.currentUserId}
            familyMembers={ws.familyMembers}
            acceptedGrants={ws.acceptedGrants}
            pendingGrants={ws.pendingGrants}
            activityHistory={ws.activityHistory}
            requestOpen={ws.requestOpen}
            onRequestOpenChange={ws.setRequestOpen}
            requestTarget={ws.requestTarget}
            onRequestTargetChange={ws.setRequestTarget}
            requestCategories={ws.requestCategories}
            onRequestCategoriesChange={ws.setRequestCategories}
            busy={ws.busy}
            onPostCare={ws.postCare}
          />
        </TabsContent>

        <TabsContent value="medical" className="mt-0">
          <CareMedicalTab
            today={ws.today}
            allPeople={ws.allPeople}
            familyMembers={ws.familyMembers}
            prescriptions={ws.care.prescriptions || []}
            effectiveRxRecipient={ws.effectiveRxRecipient}
            onRecipientChange={ws.setPrescriptionRecipient}
            prescriptionForm={ws.prescriptionForm}
            onPrescriptionFormChange={ws.setPrescriptionForm}
            busy={ws.busy}
            onPostCare={ws.postCare}
            onSchedulePrescription={(rx) => {
              ws.setScheduleMedicine(rx);
              ws.setScheduleForm((curr) => ({ ...curr, title: rx.medicine }));
            }}
          />
        </TabsContent>

        <TabsContent value="calendar" className="mt-0">
          <CareCalendarTab
            visibleTasks={ws.visibleTasks}
            today={ws.today}
            shift={ws.shift}
            onShiftChange={ws.setShift}
            sessionUserName={ws.sessionUserName}
          />
        </TabsContent>

        <TabsContent value="history" className="mt-0">
          <CareHistoryTab activityHistory={ws.activityHistory} />
        </TabsContent>
      </Tabs>

      <MedicationScheduleDialog
        scheduleMedicine={ws.scheduleMedicine}
        onClose={() => ws.setScheduleMedicine(null)}
        scheduleForm={ws.scheduleForm}
        onFormChange={ws.setScheduleForm}
        busy={ws.busy}
        onPostCare={ws.postCare}
      />
    </main>
  );
}
