"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { CareTaskDialog } from "@/features/family-care/components/CareTaskDialog";

export function CarePlansTab({
  visibleTasks,
  allPeople,
  currentUserId,
  sessionUserName,
  busy,
  onSaveTask,
  onPatchTask,
}) {
  const t = useTranslations("FamilyCare");
  const format = useFormatter();

  if (visibleTasks.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
        {t("noTasksToday")}
      </p>
    );
  }

  return (
    <div className="grid gap-3.5 md:grid-cols-2">
      {visibleTasks.map((task) => {
        const recipientLabel = task.recipientName || sessionUserName || t("you");
        return (
          <article
            key={task.id}
            className="rounded-2xl border border-border bg-card p-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-foreground">
                  {task.title}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t(`categories.${task.category}`)} · {recipientLabel} ·{" "}
                  {(task.times || []).join(", ")}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-secondary-surface px-2.5 py-0.5 text-[0.7rem] font-medium text-foreground">
                {t(`recurrences.${task.recurrence}`)}
              </span>
            </div>
            {task.instructions && (
              <p className="mt-2.5 text-xs leading-relaxed text-foreground/85">
                {task.instructions}
              </p>
            )}
            {task.reviewRequired && (
              <p className="mt-2 text-xs font-medium text-warning">
                {t("prescriptionReview")}
              </p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              {format.dateTime(new Date(`${task.startDate}T12:00`), "short")} —{" "}
              {format.dateTime(new Date(`${task.endDate}T12:00`), "short")} ·{" "}
              {t("assignedCaregiver")}:{" "}
              {task.assignedToName || sessionUserName || t("you")}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <CareTaskDialog
                task={task}
                onSave={onSaveTask}
                eligiblePeople={allPeople}
                eligibleCaregivers={allPeople}
                currentUserId={currentUserId || ""}
              />
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    className="rounded-xl text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    {t("cancelSchedule")}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {t("cancelScheduleTitle")}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {t("cancelScheduleDescription")}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      onClick={() =>
                        onPatchTask(
                          task.id,
                          { action: "cancel" },
                          "statusUpdateSent"
                        )
                      }
                    >
                      {t("cancelSchedule")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              {task.category === "medical" && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  className="rounded-xl text-xs"
                  onClick={() =>
                    onPatchTask(
                      task.id,
                      {
                        action: "flagReview",
                        reviewRequired: !task.reviewRequired,
                      },
                      "statusUpdateSent"
                    )
                  }
                >
                  <Flag aria-hidden="true" className="size-3.5" />
                  {t("flagForReview")}
                </Button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
