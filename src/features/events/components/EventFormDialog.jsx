"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CalendarPlus, ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EVENT_CATEGORIES, EVENT_MEMBERS } from "@/mocks/events";
import { isValidEventRange } from "@/features/events/utils/events";

const EMPTY = { name: "", category: "gathering", description: "", start: "2026-12-10T12:00", end: "2026-12-10T16:00", location: "", allDay: false, mode: "simple", visibility: "family", reminder: "1day", recurrence: "none", guests: [] };

export function EventFormDialog({ event, onSave, children }) {
  const t = useTranslations("Events");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => event ? { ...event } : EMPTY);
  const [error, setError] = useState("");
  function set(key, value) { setForm((current) => ({ ...current, [key]: value })); }
  function submit(e) {
    e.preventDefault();
    if (!form.name.trim()) { setError(t("nameRequired")); return; }
    if (!isValidEventRange(form.start, form.end)) { setError(t("dateRangeError")); return; }
    const normalizedGuests = form.guests.map((entry) =>
      typeof entry === "string"
        ? { id: entry, rsvp: event?.guests?.find((g) => g.id === entry)?.rsvp || "awaiting" }
        : entry,
    );
    onSave({ ...form, id: event?.id || `event-${Date.now()}`, name: form.name.trim(), description: form.description.trim(), location: form.location.trim(), organizer: event?.organizer || "demo-user-001", guests: normalizedGuests, cover: event?.cover || null, expenses: event?.expenses || [], contributions: event?.contributions || [], tasks: event?.tasks || [], agenda: event?.agenda || [], polls: event?.polls || [], comments: event?.comments || [], photos: event?.photos || [], announcements: event?.announcements || [], coOrganizers: event?.coOrganizers || [], invited: event?.invited ?? false });
    setOpen(false); setError("");
  }
  return <Dialog open={open} onOpenChange={(value) => { setOpen(value); if (value) setForm(event ? { ...event } : EMPTY); }}><DialogTrigger asChild>{children || <Button><CalendarPlus aria-hidden="true" className="size-4" />{t("createEvent")}</Button>}</DialogTrigger><DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>{t(event ? "editEvent" : "createEvent")}</DialogTitle><DialogDescription>{t("formDescription")}</DialogDescription></DialogHeader><form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
    <div className="space-y-2 sm:col-span-2"><Label htmlFor="event-name">{t("eventName")}</Label><Input id="event-name" value={form.name} onChange={(e) => set("name", e.target.value)} required maxLength={100} /></div>
    <div className="space-y-2"><Label>{t("category")}</Label><Select value={form.category} onValueChange={(value) => set("category", value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{EVENT_CATEGORIES.map((key) => <SelectItem key={key} value={key}>{t(`categories.${key}`)}</SelectItem>)}</SelectContent></Select></div>
    <div className="space-y-2"><Label>{t("eventMode")}</Label><Select value={form.mode} onValueChange={(value) => set("mode", value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="simple">{t("simpleEvent")}</SelectItem><SelectItem value="planned">{t("plannedEvent")}</SelectItem></SelectContent></Select></div>
    <div className="space-y-2"><Label htmlFor="event-start">{t("start")}</Label><Input id="event-start" type="datetime-local" value={form.start} onChange={(e) => set("start", e.target.value)} required /></div><div className="space-y-2"><Label htmlFor="event-end">{t("end")}</Label><Input id="event-end" type="datetime-local" value={form.end} onChange={(e) => set("end", e.target.value)} required /></div>
    <label className="flex min-h-11 items-center gap-2 sm:col-span-2"><Checkbox checked={form.allDay} onCheckedChange={(value) => set("allDay", Boolean(value))} />{t("allDay")}</label>
    <div className="space-y-2"><Label htmlFor="event-location">{t("location")}</Label><Input id="event-location" value={form.location} onChange={(e) => set("location", e.target.value)} /></div>
    <div className="space-y-2"><Label>{t("visibility")}</Label><Select value={form.visibility} onValueChange={(value) => set("visibility", value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="family">{t("familyOnly")}</SelectItem><SelectItem value="invited">{t("invitedOnly")}</SelectItem></SelectContent></Select></div>
    <div className="space-y-2"><Label>{t("reminder")}</Label><Select value={form.reminder} onValueChange={(value) => set("reminder", value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{["none", "1hour", "1day", "1week"].map((key) => <SelectItem key={key} value={key}>{t(`reminders.${key}`)}</SelectItem>)}</SelectContent></Select></div>
    <div className="space-y-2"><Label>{t("recurrence")}</Label><Select value={form.recurrence} onValueChange={(value) => set("recurrence", value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{["none", "weekly", "monthly", "yearly"].map((key) => <SelectItem key={key} value={key}>{t(`recurrences.${key}`)}</SelectItem>)}</SelectContent></Select></div>
    <div className="space-y-2 sm:col-span-2"><Label htmlFor="event-description">{t("description")}</Label><Textarea id="event-description" value={form.description} onChange={(e) => set("description", e.target.value)} maxLength={1000} /></div>
    <div className="space-y-2 sm:col-span-2"><span className="text-nav font-medium">{t("inviteFamily")}</span><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{EVENT_MEMBERS.map((person) => <label key={person.id} className="flex min-h-11 items-center gap-2 rounded-md border px-2 text-caption"><Checkbox checked={form.guests.some((g) => (typeof g === "string" ? g : g.id) === person.id)} onCheckedChange={(checked) => set("guests", checked ? [...form.guests, person.id] : form.guests.filter((g) => (typeof g === "string" ? g : g.id) !== person.id))} /><span lang="en">{person.name}</span></label>)}</div></div>
    <div className="sm:col-span-2"><Button type="button" variant="outline" className="w-full" onClick={() => setError(t("coverSelectionNote"))}><ImagePlus aria-hidden="true" className="size-4" />{t("chooseCover")}</Button></div>
    {error && <p role="alert" className="text-caption text-destructive sm:col-span-2">{error}</p>}<div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button><Button type="submit">{t("saveEvent")}</Button></div>
  </form></DialogContent></Dialog>;
}
