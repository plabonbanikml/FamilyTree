"use client";

import { useFormatter, useTranslations } from "next-intl";
import { CalendarClock, MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function EmergencyShiftsTab({
  emergency,
  manage,
  busy,
  currentUserId,
  activeSlots,
  memberNameById,
  slotForm,
  onSlotFormChange,
  onCreateSlot,
  onPatchAlert,
  fmt,
}) {
  const t = useTranslations("EmergencyFeed");
  const format = useFormatter();

  return (
    <div className="space-y-4">
      {manage && emergency.lifecycle === "active" && (
        <form
          onSubmit={onCreateSlot}
          className="grid gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4"
        >
          <h2 className="text-card-heading font-semibold text-foreground sm:col-span-2 lg:col-span-4">
            {t("addSupportSlot")}
          </h2>
          <Input
            value={slotForm.title}
            onChange={(e) => onSlotFormChange({ ...slotForm, title: e.target.value })}
            placeholder={t("slotTitle")}
            aria-label={t("slotTitle")}
            required
          />
          <Input
            type="datetime-local"
            value={slotForm.start}
            onChange={(e) => onSlotFormChange({ ...slotForm, start: e.target.value })}
            aria-label={t("slotStart")}
            required
          />
          <Input
            type="datetime-local"
            value={slotForm.end}
            onChange={(e) => onSlotFormChange({ ...slotForm, end: e.target.value })}
            aria-label={t("slotEnd")}
            required
          />
          <Input
            type="number"
            min="1"
            max="20"
            value={slotForm.capacity}
            onChange={(e) => onSlotFormChange({ ...slotForm, capacity: e.target.value })}
            aria-label={t("volunteerCapacity")}
          />
          <Input
            value={slotForm.location}
            onChange={(e) => onSlotFormChange({ ...slotForm, location: e.target.value })}
            placeholder={t("location")}
            aria-label={t("location")}
          />
          <Input
            value={slotForm.instructions}
            onChange={(e) =>
              onSlotFormChange({ ...slotForm, instructions: e.target.value })
            }
            placeholder={t("instructions")}
            aria-label={t("instructions")}
            className="sm:col-span-1 lg:col-span-2"
          />
          <Button type="submit" disabled={busy} className="rounded-xl">
            <Plus aria-hidden="true" className="size-4" />
            {t("addSlot")}
          </Button>
        </form>
      )}

      {activeSlots.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-caption text-muted-foreground">
          {t("noSlotsYet")}
        </div>
      ) : (
        activeSlots.map((slot) => {
          const vols = Array.isArray(slot.volunteers) ? slot.volunteers : [];
          const mine = vols.some((v) => v.userId === currentUserId);
          const full = vols.length >= slot.capacity;
          return (
            <article
              key={slot.id}
              className="rounded-2xl border border-border bg-card p-4 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-card-heading font-semibold text-foreground">
                    {slot.title}
                  </h3>
                  <p className="mt-1 flex flex-wrap gap-3 text-caption text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock aria-hidden="true" className="size-4" />
                      {fmt(slot.start)} — {fmt(slot.end)}
                    </span>
                    {slot.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin aria-hidden="true" className="size-4" />
                        {slot.location}
                      </span>
                    )}
                  </p>
                  {slot.instructions && (
                    <p className="mt-2 text-body text-foreground">
                      {slot.instructions}
                    </p>
                  )}
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-timestamp font-semibold ${
                    full
                      ? "bg-success-soft text-success"
                      : vols.length
                        ? "bg-warning-soft text-warning"
                        : "bg-secondary-surface text-muted-foreground"
                  }`}
                >
                  {format.number(vols.length)}/{format.number(slot.capacity)}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {vols.map((v) => (
                    <span
                      key={v.userId}
                      className="rounded-full bg-primary-soft px-3 py-1 text-caption font-medium text-primary"
                    >
                      {v.name || memberNameById.get(v.userId) || t("you")}
                    </span>
                  ))}
                </div>
                {!mine && !full && emergency.lifecycle === "active" && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={busy}
                    className="rounded-xl"
                    onClick={() =>
                      onPatchAlert({ action: "joinSlot", slotId: slot.id }, "joinedSlot")
                    }
                  >
                    {t("joinShift")}
                  </Button>
                )}
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
