"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  ImagePlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  MAX_COVER_INLINE_BYTES,
  getDefaultCover,
  getDefaultEventRange,
  isValidEventRange,
  toLocalDateTimeInput,
} from "@/features/events/utils/events";
import { EventDetailsFields } from "@/features/events/components/EventDetailsFields";
import { EventScheduleFields } from "@/features/events/components/EventScheduleFields";
import { readFileAsDataUrl } from "@/lib/browserFiles";

function buildInitialForm(source) {
  const defaults = getDefaultEventRange();
  if (!source) {
    return {
      name: "",
      category: "gathering",
      description: "",
      start: defaults.start,
      end: defaults.end,
      location: "",
      allDay: false,
      mode: "simple",
      visibility: "family",
      reminder: "1day",
      recurrence: "none",
      guests: [],
      cover: getDefaultCover("gathering"),
    };
  }
  return {
    ...source,
    start: toLocalDateTimeInput(source.start) || defaults.start,
    end: toLocalDateTimeInput(source.end) || defaults.end,
    guests: Array.isArray(source.guests) ? source.guests : [],
    cover: source.cover || getDefaultCover(source.category || "gathering"),
  };
}

export function EventFormDialog({
  event = null,
  initialDraft = null,
  members = [],
  currentUserId = null,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  onSave,
  children,
}) {
  const t = useTranslations("Events");
  const isControlled = controlledOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isControlled ? controlledOpen : internalOpen;

  const source = event || initialDraft;
  const [form, setForm] = useState(() => buildInitialForm(source));
  const [step, setStep] = useState("details");
  const [guestQuery, setGuestQuery] = useState("");
  const [error, setError] = useState("");

  function setOpen(next) {
    if (next) {
      setForm(buildInitialForm(event || initialDraft));
      setStep("details");
      setGuestQuery("");
      setError("");
    }
    if (isControlled) {
      controlledOnOpenChange?.(next);
    } else {
      setInternalOpen(next);
    }
  }

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const filteredMembers = useMemo(() => {
    const q = guestQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => (m.name || "").toLowerCase().includes(q));
  }, [members, guestQuery]);

  async function handleCustomCover(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_COVER_INLINE_BYTES) {
      setError(t("coverSizeError"));
      return;
    }
    const url = await readFileAsDataUrl(file);
    if (!url) {
      setError(t("coverReadError"));
      return;
    }
    setError("");
    setField("cover", url);
  }

  function toggleGuest(member) {
    const memberKey = member.userId || member.id;
    setForm((current) => {
      const exists = current.guests.some((g) => (typeof g === "string" ? g : g.id) === memberKey);
      if (exists) {
        return {
          ...current,
          guests: current.guests.filter((g) => (typeof g === "string" ? g : g.id) !== memberKey),
        };
      }
      return {
        ...current,
        guests: [
          ...current.guests,
          { id: memberKey, personId: member.id, userId: member.userId || null, name: member.name, rsvp: "awaiting" },
        ],
      };
    });
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setStep("details");
      setError(t("nameRequired"));
      return;
    }
    if (!isValidEventRange(form.start, form.end)) {
      setStep("schedule");
      setError(t("dateRangeError"));
      return;
    }

    const normalizedGuests = form.guests.map((entry) => {
      if (typeof entry === "string") {
        const match = members.find((m) => m.id === entry || m.userId === entry);
        return {
          id: entry,
          name: match?.name || "Family member",
          rsvp: event?.guests?.find((g) => g.id === entry)?.rsvp || "awaiting",
        };
      }
      return entry;
    });

    const startIso = new Date(form.start).toISOString();
    const endIso = new Date(form.end).toISOString();

    onSave({
      ...form,
      start: startIso,
      end: endIso,
      id: event?.id || `event-${globalThis.crypto?.randomUUID?.() || Date.now()}`,
      name: form.name.trim(),
      description: (form.description || "").trim(),
      location: (form.location || "").trim(),
      organizerId: event?.organizerId || currentUserId || null,
      organizerName: event?.organizerName || "",
      guests: normalizedGuests,
      cover: form.cover || getDefaultCover(form.category),
      expenses: event?.expenses || [],
      contributions: event?.contributions || [],
      tasks: event?.tasks || [],
      agenda: event?.agenda || [],
      polls: event?.polls || [],
      comments: event?.comments || [],
      photos: event?.photos || [],
      announcements: event?.announcements || [],
      coOrganizers: event?.coOrganizers || [],
      invited: event?.invited ?? false,
    });
    setOpen(false);
  }

  const triggerNode = isControlled
    ? null
    : children || (
        <Button size="sm" className="h-9 gap-1.5 rounded-xl px-4 text-xs">
          <CalendarPlus aria-hidden="true" className="size-4" />
          {t("createEvent")}
        </Button>
      );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {triggerNode && <DialogTrigger asChild>{triggerNode}</DialogTrigger>}
      <DialogContent className="max-h-[86dvh] overflow-y-auto rounded-2xl p-5 sm:max-w-2xl sm:p-6">
        <DialogHeader>
          <DialogTitle>{t(event ? "editEvent" : "createEvent")}</DialogTitle>
          <DialogDescription>{t("formDescription")}</DialogDescription>
        </DialogHeader>

        {/* Compact 2-Step Tabs so dialog fits comfortably inside 800px height */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-secondary-surface/80 p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={step === "details"}
            onClick={() => setStep("details")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              step === "details"
                ? "bg-surface text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ImagePlus aria-hidden="true" className="size-3.5 text-primary" />
            {t("editorSteps.details")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={step === "schedule"}
            onClick={() => setStep("schedule")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              step === "schedule"
                ? "bg-surface text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CalendarDays aria-hidden="true" className="size-3.5 text-primary" />
            {t("editorSteps.schedule")}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === "details" ? (
            <EventDetailsFields
              form={form}
              onFieldChange={setField}
              onCustomCover={handleCustomCover}
            />
          ) : (
            <EventScheduleFields
              form={form}
              members={members}
              filteredMembers={filteredMembers}
              guestQuery={guestQuery}
              onFieldChange={setField}
              onGuestQueryChange={setGuestQuery}
              onToggleGuest={toggleGuest}
            />
          )}

          {error && (
            <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-destructive">
              <AlertCircle className="size-3.5 shrink-0" />
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <div>
              {step === "schedule" ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="gap-1.5 rounded-xl text-xs"
                  onClick={() => setStep("details")}
                >
                  <ArrowLeft className="size-3.5" />
                  {t("editorSteps.back")}
                </Button>
              ) : (
                <Button type="button" variant="outline" className="rounded-xl" onClick={() => setOpen(false)}>
                  {t("cancel")}
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {step === "details" && (
                <Button
                  type="button"
                  variant="outline"
                  className="gap-1.5 rounded-xl"
                  onClick={() => setStep("schedule")}
                >
                  {t("editorSteps.next")}
                  <ArrowRight className="size-3.5" />
                </Button>
              )}
              <Button type="submit" className="rounded-xl">
                {t("saveEvent")}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
