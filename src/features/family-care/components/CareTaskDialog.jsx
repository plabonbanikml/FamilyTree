"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  CARE_CATEGORIES,
  addDaysIso,
  isValidCareRange,
  todayIso,
} from "@/features/family-care/utils/care";

export function CareTaskDialog({
  onSave,
  eligiblePeople = [],
  eligibleCaregivers = [],
  currentUserId = "",
  task = null,
}) {
  const t = useTranslations("FamilyCare");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const defaultForm = () => ({
    recipientName: task?.recipientName || eligiblePeople[0]?.name || "",
    recipientPersonId: task?.recipientPersonId || eligiblePeople[0]?.personId || "",
    title: task?.title || "",
    category: task?.category || "daily",
    instructions: task?.instructions || "",
    startDate: task?.startDate || todayIso(),
    endDate: task?.endDate || addDaysIso(todayIso(), 14),
    timesText: Array.isArray(task?.times) ? task.times.join(", ") : "09:00",
    recurrence: task?.recurrence || "daily",
    assignedToUserId: task?.assignedToUserId || currentUserId || "",
    reminder: task?.reminder || "atTime",
    weekdays: Array.isArray(task?.weekdays) ? task.weekdays : [],
  });

  const [form, setForm] = useState(defaultForm);
  const update = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function submit(e) {
    e.preventDefault();
    const times = form.timesText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (!form.title.trim() || !form.recipientName.trim()) {
      setError(t("requiredFields"));
      return;
    }
    if (!isValidCareRange(form.startDate, form.endDate)) {
      setError(t("dateRangeError"));
      return;
    }
    if (
      times.length === 0 ||
      times.some((time) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    ) {
      setError(t("invalidTimes"));
      return;
    }
    if (new Set(times).size !== times.length) {
      setError(t("duplicateTimes"));
      return;
    }

    setError("");
    setSaving(true);
    try {
      const ok = await onSave({
        id: task?.id || null,
        recipientName: form.recipientName.trim(),
        recipientPersonId: form.recipientPersonId || null,
        title: form.title.trim(),
        category: form.category,
        instructions: form.instructions.trim(),
        startDate: form.startDate,
        endDate: form.endDate,
        times,
        recurrence: form.recurrence,
        assignedToUserId: form.assignedToUserId || currentUserId || null,
        reminder: form.reminder,
        weekdays: form.weekdays,
      });
      if (ok !== false) {
        setOpen(false);
        if (!task) setForm(defaultForm());
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setError("");
          setForm(defaultForm());
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant={task ? "outline" : "default"}
          size={task ? "sm" : "default"}
          className="rounded-xl"
        >
          {task ? (
            t("editSchedule")
          ) : (
            <>
              <Plus aria-hidden="true" className="size-4" />
              {t("createTask")}
            </>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {task ? t("editSchedule") : t("newCareSchedule")}
          </DialogTitle>
          <DialogDescription>{t("scheduleDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("recipient")}</Label>
            {eligiblePeople.length > 0 ? (
              <Select
                value={form.recipientName}
                onValueChange={(value) => {
                  const found = eligiblePeople.find((p) => p.name === value);
                  update("recipientName", value);
                  update("recipientPersonId", found?.personId || "");
                }}
              >
                <SelectTrigger aria-label={t("recipient")} className="w-full">
                  <SelectValue placeholder={t("recipient")} />
                </SelectTrigger>
                <SelectContent>
                  {eligiblePeople.map((person) => (
                    <SelectItem key={person.id} value={person.name}>
                      {person.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                value={form.recipientName}
                onChange={(e) => update("recipientName", e.target.value)}
                required
              />
            )}
          </div>

          <div className="space-y-1.5">
            <Label>{t("category")}</Label>
            <Select
              value={form.category}
              onValueChange={(value) => update("category", value)}
            >
              <SelectTrigger aria-label={t("category")} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CARE_CATEGORIES.map((key) => (
                  <SelectItem key={key} value={key}>
                    {t(`categories.${key}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="care-title">{t("taskTitle")}</Label>
            <Input
              id="care-title"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              required
              maxLength={100}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="care-start">{t("startDate")}</Label>
            <Input
              id="care-start"
              type="date"
              value={form.startDate}
              onChange={(e) => update("startDate", e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="care-end">{t("endDate")}</Label>
            <Input
              id="care-end"
              type="date"
              value={form.endDate}
              onChange={(e) => update("endDate", e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="care-times">{t("timesHint")}</Label>
            <Input
              id="care-times"
              value={form.timesText}
              onChange={(e) => update("timesText", e.target.value)}
              placeholder="08:00, 14:00"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("recurrence")}</Label>
            <Select
              value={form.recurrence}
              onValueChange={(value) => update("recurrence", value)}
            >
              <SelectTrigger aria-label={t("recurrence")} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["once", "daily", "weekly", "custom"].map((key) => (
                  <SelectItem key={key} value={key}>
                    {t(`recurrences.${key}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t("assignedCaregiver")}</Label>
            <Select
              value={form.assignedToUserId || currentUserId}
              onValueChange={(value) => update("assignedToUserId", value)}
            >
              <SelectTrigger
                aria-label={t("assignedCaregiver")}
                className="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {eligibleCaregivers.map((person) => (
                  <SelectItem key={person.id} value={person.id}>
                    {person.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {form.recurrence === "custom" && (
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-nav">{t("chooseDays")}</legend>
              <div className="flex flex-wrap gap-3">
                {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                  <label key={day} className="flex items-center gap-1.5 text-caption">
                    <Checkbox
                      checked={form.weekdays.includes(day)}
                      onCheckedChange={(checked) =>
                        update(
                          "weekdays",
                          checked
                            ? [...form.weekdays, day]
                            : form.weekdays.filter((item) => item !== day)
                        )
                      }
                    />
                    {t(`weekdays.${day}`)}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="space-y-1.5 sm:col-span-2">
            <Label>{t("reminderPreference")}</Label>
            <Select
              value={form.reminder}
              onValueChange={(value) => update("reminder", value)}
            >
              <SelectTrigger
                aria-label={t("reminderPreference")}
                className="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["none", "atTime", "15min", "1hour", "1day"].map((key) => (
                  <SelectItem key={key} value={key}>
                    {t(`reminders.${key}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="care-instructions">{t("instructions")}</Label>
            <Textarea
              id="care-instructions"
              value={form.instructions}
              onChange={(e) => update("instructions", e.target.value)}
              maxLength={500}
            />
          </div>

          {form.category === "medical" && (
            <p className="rounded-xl border border-warning/35 bg-warning-soft p-3 text-caption text-foreground sm:col-span-2">
              {t("medicalDisclaimer")}
            </p>
          )}

          {error && (
            <p role="alert" className="text-caption text-destructive sm:col-span-2">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-border pt-3 sm:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={saving}>
              {t("saveSchedule")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
