"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { taskCoverage } from "@/features/emergency/utils/emergency";

export function EmergencyTasksTab({
  emergency,
  manage,
  busy,
  currentUserId,
  tasks,
  taskTitle,
  onTaskTitleChange,
  onAddTask,
  onPatchAlert,
}) {
  const t = useTranslations("EmergencyFeed");
  const format = useFormatter();

  return (
    <div className="space-y-4">
      {manage && emergency.lifecycle === "active" && (
        <form
          onSubmit={onAddTask}
          className="flex flex-wrap gap-2 rounded-2xl border border-border bg-card p-4 shadow-xs"
        >
          <Input
            value={taskTitle}
            onChange={(e) => onTaskTitleChange(e.target.value)}
            placeholder={t("taskTitle")}
            aria-label={t("taskTitle")}
            className="min-w-48 flex-1"
            required
          />
          <Button type="submit" disabled={busy} className="rounded-xl">
            <Plus aria-hidden="true" className="size-4" />
            {t("addTask")}
          </Button>
        </form>
      )}

      {tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-caption text-muted-foreground">
          {t("noTasksYet")}
        </div>
      ) : (
        tasks.map((task) => {
          const percent = taskCoverage(task);
          const statusKey =
            task.status === "done"
              ? "completed"
              : task.status === "claimed"
                ? "assigned"
                : "open";
          return (
            <article
              key={task.id}
              className="rounded-2xl border border-border bg-card p-4 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-card-heading font-semibold text-foreground">
                    {task.title}
                  </h3>
                  {task.volunteerName && (
                    <p className="mt-1 text-caption text-muted-foreground">
                      {t("claimedBy", { name: task.volunteerName })}
                    </p>
                  )}
                </div>
                <span className="rounded-full bg-secondary-surface px-3 py-1 text-timestamp font-medium text-foreground">
                  {t(`taskStatuses.${statusKey}`)}
                </span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <Progress value={percent} className="flex-1" />
                <span className="text-timestamp text-muted-foreground">
                  {format.number(percent)}%
                </span>
              </div>
              {emergency.lifecycle === "active" && task.status !== "done" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {task.status === "open" && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      className="rounded-xl"
                      onClick={() =>
                        onPatchAlert(
                          { action: "claimTask", taskId: task.id },
                          "taskClaimed"
                        )
                      }
                    >
                      {t("claimTask")}
                    </Button>
                  )}
                  {(task.volunteerId === currentUserId || manage) && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      className="rounded-xl"
                      onClick={() =>
                        onPatchAlert(
                          { action: "completeTask", taskId: task.id },
                          "dutyUpdated"
                        )
                      }
                    >
                      <Check aria-hidden="true" className="size-3.5" />
                      {t("completeTask")}
                    </Button>
                  )}
                </div>
              )}
            </article>
          );
        })
      )}
    </div>
  );
}
