"use client";

import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { formatLocalizedNumber } from "@/features/events/utils/events";

export function EventPlanningTab({
  tasks,
  agenda,
  task,
  onTaskChange,
  onAddTask,
  progressValue,
  locale,
  onUpdate,
  onPersist,
  canManage = false,
}) {
  const t = useTranslations("Events");

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-2xs">
        <h2 className="text-card-heading font-semibold text-foreground">
          {t("checklist")}
        </h2>
        {canManage && (
          <form onSubmit={onAddTask} className="mt-3 flex gap-2">
            <Input
              value={task}
              onChange={(e) => onTaskChange(e.target.value)}
              placeholder={t("taskPlaceholder")}
              aria-label={t("taskPlaceholder")}
              className="rounded-xl text-xs"
            />
            <Button
              type="submit"
              size="icon"
              className="shrink-0 rounded-xl"
              aria-label={t("addTask")}
            >
              <Plus aria-hidden="true" className="size-4" />
            </Button>
          </form>
        )}
        <div className="mt-3 flex items-center gap-3">
          <Progress value={progressValue} className="flex-1" />
          <span className="text-xs font-semibold tabular-nums">
            {formatLocalizedNumber(progressValue, locale)}%
          </span>
        </div>
        <ul className="mt-3 divide-y divide-border">
          {tasks.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3">
              <input
                type="checkbox"
                checked={item.done}
                disabled={!canManage}
                onChange={(e) => {
                  if (!canManage) return;
                  const done = e.target.checked;
                  onUpdate({
                    tasks: tasks.map((ti) =>
                      ti.id === item.id ? { ...ti, done } : ti
                    ),
                  });
                  onPersist?.({ action: "toggleTask", taskId: item.id, done });
                }}
                aria-label={item.title}
                className="size-4 accent-primary disabled:cursor-not-allowed disabled:opacity-60"
              />
              <span
                className={`flex-1 text-xs ${
                  item.done
                    ? "text-muted-foreground line-through"
                    : "text-foreground"
                }`}
              >
                {item.title}
                <small className="block text-[11px] text-muted-foreground">
                  {t("assignedTo")} {item.assignee || t("you")} · {item.due}
                </small>
              </span>
              <span className="text-[11px] font-medium text-brand-accent-foreground">
                {t(`priorities.${item.priority || "medium"}`)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-2xs">
        <h2 className="text-card-heading font-semibold text-foreground">
          {t("agenda")}
        </h2>
        {agenda.map((item) => (
          <div
            key={item.id}
            className="mt-3 flex gap-3 rounded-xl bg-secondary-surface/50 p-3"
          >
            <time className="w-16 shrink-0 text-xs font-semibold text-primary">
              {item.time}
            </time>
            <p className="text-xs text-foreground">{item.title}</p>
          </div>
        ))}
        {canManage && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const title = e.currentTarget.elements.agenda.value.trim();
              const time = e.currentTarget.elements.agendaTime.value;
              if (title && time) {
                onUpdate({
                  agenda: [...agenda, { id: `agenda-${Date.now()}`, time, title }].sort(
                    (a, b) => a.time.localeCompare(b.time)
                  ),
                });
                onPersist?.({ action: "addAgendaItem", time, title });
                e.currentTarget.reset();
              }
            }}
            className="mt-4 grid gap-2 sm:grid-cols-[7rem_1fr_auto]"
          >
            <Input
              name="agendaTime"
              type="time"
              aria-label={t("agendaTime")}
              required
              className="rounded-xl text-xs"
            />
            <Input
              name="agenda"
              placeholder={t("agendaPlaceholder")}
              aria-label={t("agendaPlaceholder")}
              required
              className="rounded-xl text-xs"
            />
            <Button
              type="submit"
              size="icon"
              className="rounded-xl"
              aria-label={t("addAgendaItem")}
            >
              <Plus aria-hidden="true" className="size-4" />
            </Button>
          </form>
        )}
      </section>
    </div>
  );
}
