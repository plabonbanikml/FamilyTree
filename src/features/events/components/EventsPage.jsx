"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Gift,
  Heart,
  ListFilter,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EventCard } from "@/features/events/components/EventCard";
import { EventFormDialog } from "@/features/events/components/EventFormDialog";
import { EventWorkspace } from "@/features/events/components/EventWorkspace";
import { INITIAL_EVENTS, CELEBRATIONS } from "@/mocks/events";

const INITIAL_MONTH = new Date(2026, 11, 1);
const createEventId = () => `event-${globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)}`;
const EVENT_REFERENCE_DATE = new Date("2026-12-10T00:00:00+06:00");

export function EventsPage() {
  const t = useTranslations("Events");
  const locale = useLocale();
  const [events, setEvents] = useState(INITIAL_EVENTS);
  const [dbMode, setDbMode] = useState(false);
  const [currentUserId, setCurrentUserId] = useState("demo-user-001");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    let active = true;
    fetch("/api/events")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.events)) return;
        if (data.currentUserId) setCurrentUserId(data.currentUserId);
        const mapped = data.events.map((ev) => ({
          ...ev,
          organizer: ev.organizerId || "demo-user-001",
          cover: ev.category === "birthday" ? "/images/editorial/birthday-candles.jpg" : "/images/editorial/multigen-garden.avif",
          guests: (ev.guests || []).map((g) => ({ id: g.userId || g.personId || g.id, name: g.name, rsvp: g.rsvp })),
          coOrganizers: [],
          photos: [],
          invited: false,
        }));
        setEvents(mapped);
        setDbMode(true);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  const [section, setSection] = useState("upcoming");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [view, setView] = useState("month");
  const [month, setMonth] = useState(INITIAL_MONTH);
  const [weekStart, setWeekStart] = useState(() => {
    const d = new Date(EVENT_REFERENCE_DATE);
    d.setDate(d.getDate() - d.getDay());
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const now = EVENT_REFERENCE_DATE;
  const selectedEvent = events.find((event) => event.id === selectedId);
  const upcoming = events
    .filter((event) => new Date(event.start) >= now)
    .sort((a, b) => new Date(a.start) - new Date(b.start));
  const featured = upcoming[0];

  const filtered = useMemo(
    () =>
      events
        .filter((event) => {
          const isPast = new Date(event.end) < now;
          const matchesSection =
            section === "past"
              ? isPast
              : section === "invitations"
                ? event.invited && !isPast
                : section === "mine"
                  ? (event.organizer === currentUserId || event.organizer === "demo-user-001") && !isPast
                  : !isPast;
          return (
            matchesSection &&
            (category === "all" || event.category === category) &&
            event.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
          );
        })
        .sort((a, b) =>
          section === "past" ? new Date(b.start) - new Date(a.start) : new Date(a.start) - new Date(b.start),
        ),
    [events, section, category, query, now, currentUserId],
  );

  function saveEvent(event) {
    const isEdit = events.some((item) => item.id === event.id);
    setEvents((current) =>
      isEdit ? current.map((item) => (item.id === event.id ? event : item)) : [event, ...current],
    );
    if (dbMode) {
      if (isEdit) {
        fetch(`/api/events/${encodeURIComponent(event.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(event),
        }).catch(() => {});
      } else {
        fetch("/api/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(event),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.event?.id) {
              setEvents((current) =>
                current.map((item) =>
                  item.id === event.id
                    ? { ...item, id: data.event.id, organizer: data.event.organizerId }
                    : item,
                ),
              );
            }
          })
          .catch(() => {});
      }
    }
    toast.success(t("eventSavedNotice"));
  }

  function changeEvent(id, updater) {
    setEvents((current) => current.map((event) => (event.id === id ? updater(event) : event)));
  }

  function cancelEvent(id) {
    setEvents((current) => current.filter((event) => event.id !== id));
    setSelectedId(null);
    if (dbMode) {
      fetch(`/api/events/${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
    }
    toast.success(t("eventCancelledNotice"));
  }

  function duplicateEvent(event) {
    const clone = {
      ...event,
      id: createEventId(),
      name: `${event.name} (${t("copy")})`,
      start: new Date(new Date(event.start).getTime() + 7 * 86400000).toISOString().slice(0, 16),
      end: new Date(new Date(event.end).getTime() + 7 * 86400000).toISOString().slice(0, 16),
      guests: [],
      expenses: [],
      contributions: [],
      tasks: [],
      polls: [],
      comments: [],
      photos: [],
    };
    setEvents((current) => [clone, ...current]);
    setSection("upcoming");
    toast.success(t("eventDuplicatedNotice"));
  }

  function wish(celebration) {
    toast.success(t("wishSent", { name: celebration.name }));
  }

  function makeCelebration(celebration) {
    const match = events.find((event) => event.name.includes(celebration.name));
    if (match) {
      setSelectedId(match.id);
      return;
    }
    const start = `${celebration.date}T12:00`;
    saveEvent({
      id: createEventId(),
      name: `${celebration.name} ${t(`categories.${celebration.kind}`)}`,
      category: celebration.kind,
      description: "",
      start,
      end: `${celebration.date}T15:00`,
      location: "",
      allDay: false,
      mode: "simple",
      visibility: "family",
      reminder: "1day",
      recurrence: "yearly",
      organizer: "demo-user-001",
      guests: [{ id: celebration.memberId, rsvp: "awaiting" }],
      cover: "/images/editorial/birthday-candles.jpg",
      expenses: [],
      contributions: [],
      tasks: [],
      agenda: [],
      polls: [],
      comments: [],
      photos: [],
      announcements: [],
      coOrganizers: [],
      invited: false,
    });
  }

  const monthTitle = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(month);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekTitle = `${new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(weekStart)} – ${new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric" }).format(weekEnd)}`;
  const calendarHeaderTitle = view === "week" ? weekTitle : monthTitle;
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const calendarEvents = events.filter((event) => {
    const date = new Date(event.start);
    return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
  });
  const days =
    view === "week"
      ? Array.from({ length: 7 }, (_, index) => {
          const date = new Date(weekStart);
          date.setDate(date.getDate() + index);
          return date;
        })
      : Array.from({ length: daysInMonth }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index + 1));

  function stepCalendar(delta) {
    if (view === "week") {
      setWeekStart((current) => {
        const next = new Date(current);
        next.setDate(next.getDate() + delta * 7);
        return next;
      });
      return;
    }
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  }

  if (selectedEvent) {
    return (
      <EventWorkspace
        event={selectedEvent}
        locale={locale}
        currentUserId={currentUserId}
        referenceDate={now}
        onClose={() => setSelectedId(null)}
        onChange={changeEvent}
        onCancel={cancelEvent}
      />
    );
  }

  const featuredDaysLeft = featured
    ? Math.max(0, Math.ceil((new Date(featured.start) - now) / 86400000))
    : 0;

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-7xl space-y-4 pb-8">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <EventFormDialog onSave={saveEvent} />
      </div>

      {/* Light Modern Heirloom Featured Event Split Card */}
      {featured && (
        <section className="grid overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-2xs md:grid-cols-[minmax(0,1.35fr)_minmax(16rem,0.95fr)]">
          <div className="flex flex-col justify-between gap-4 bg-gradient-to-br from-primary-soft/50 via-[#FAF7F2] to-amber-50/45 p-5 sm:p-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-primary ring-1 ring-primary/15">
                <Sparkles aria-hidden="true" className="size-3.5 text-amber-600" />
                {t("featuredEvent")}
              </span>
              <h2 className="mt-3 text-xl font-bold tracking-tight text-foreground sm:text-2xl">{featured.name}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{featured.description}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-foreground/85">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays aria-hidden="true" className="size-3.5 text-primary" />
                  {new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(new Date(featured.start))}
                </span>
                {featured.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin aria-hidden="true" className="size-3.5 text-amber-700" />
                    {featured.location}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-baseline gap-1.5 rounded-xl border border-amber-300/70 bg-white px-3.5 py-1.5 shadow-2xs">
                <strong className="text-lg font-bold tabular-nums text-primary">{featuredDaysLeft}</strong>
                <span className="text-xs font-medium text-muted-foreground">{t("daysToGo")}</span>
              </div>
              <Button type="button" size="sm" onClick={() => setSelectedId(featured.id)} className="h-9 gap-1.5 rounded-xl px-4 text-xs">
                {t("viewEvent")}
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Button>
            </div>
          </div>

          <div className="relative min-h-48 bg-secondary-surface md:min-h-full">
            <Image
              src={featured.cover || "/images/editorial/multigen-garden.avif"}
              alt={featured.name}
              fill
              sizes="(max-width: 768px) 100vw, 480px"
              className="object-cover"
            />
          </div>
        </section>
      )}

      {/* Main Split: Calendar + Event List & Celebrations Rail */}
      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_19.5rem]">
        <div className="min-w-0 space-y-5">
          {/* Calendar */}
          <section className="overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("previousMonth")}
                  onClick={() => stepCalendar(-1)}
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                </Button>
                <h2 className="min-w-40 text-center text-sm font-bold text-foreground">{calendarHeaderTitle}</h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("nextMonth")}
                  onClick={() => stepCalendar(1)}
                >
                  <ChevronRight aria-hidden="true" className="size-4" />
                </Button>
              </div>
              <div className="flex gap-1 rounded-xl bg-secondary-surface/80 p-1">
                {["month", "week", "list"].map((key) => (
                  <Button
                    key={key}
                    type="button"
                    size="sm"
                    variant={view === key ? "secondary" : "ghost"}
                    aria-pressed={view === key}
                    onClick={() => setView(key)}
                    className="h-7 rounded-lg px-2.5 text-xs"
                  >
                    {t(`views.${key}`)}
                  </Button>
                ))}
              </div>
            </div>

            {view === "list" ? (
              <div className="divide-y divide-border/70">
                {calendarEvents.map((event) => (
                  <button
                    type="button"
                    key={event.id}
                    onClick={() => setSelectedId(event.id)}
                    className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-secondary-surface/60"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <CalendarDays aria-hidden="true" className="size-4" />
                    </span>
                    <span className="flex-1">
                      <span className="block text-sm font-semibold text-foreground">{event.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(event.start))}
                      </span>
                    </span>
                  </button>
                ))}
                {!calendarEvents.length && (
                  <p className="p-8 text-center text-xs text-muted-foreground">{t("noCalendarEvents")}</p>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-7 border-b border-border/70 bg-secondary-surface/55">
                  {["sun", "mon", "tue", "wed", "thu", "fri", "sat"].map((key) => (
                    <div key={key} className="py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {t(`weekdays.${key}`)}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7">
                  {view === "month" &&
                    Array.from({ length: firstDay }, (_, index) => (
                      <div key={`blank-${index}`} className="min-h-20 border-b border-r border-border/50 bg-secondary-surface/25 sm:min-h-24" />
                    ))}
                  {days.map((day) => {
                    const dayEvents = events.filter((event) => {
                      const d = new Date(event.start);
                      return (
                        d.getFullYear() === day.getFullYear() &&
                        d.getMonth() === day.getMonth() &&
                        d.getDate() === day.getDate()
                      );
                    });
                    return (
                      <div
                        key={day.toISOString()}
                        className={`min-h-16 border-b border-r border-border/50 p-1.5 sm:min-h-24 sm:p-2 ${
                          dayEvents.length ? "bg-primary-soft/25" : ""
                        }`}
                      >
                        <span className="text-xs font-medium text-muted-foreground">
                          {new Intl.DateTimeFormat(locale, { day: "numeric" }).format(day)}
                        </span>
                        {/* Mobile compact dot indicator (tappable) */}
                        {dayEvents.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1 sm:hidden">
                            {dayEvents.slice(0, 3).map((event) => (
                              <button
                                key={event.id}
                                type="button"
                                onClick={() => setSelectedId(event.id)}
                                aria-label={event.name}
                                title={event.name}
                                className="size-2.5 rounded-full bg-primary shadow-2xs"
                              />
                            ))}
                          </div>
                        )}
                        {/* Desktop readable event pills */}
                        <div className="mt-1 hidden space-y-1 sm:block">
                          {dayEvents.slice(0, 2).map((event) => (
                            <button
                              key={event.id}
                              type="button"
                              onClick={() => setSelectedId(event.id)}
                              className="w-full truncate rounded-md bg-primary-soft px-1.5 py-0.5 text-left text-[11px] font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
                              title={event.name}
                            >
                              {event.name}
                            </button>
                          ))}
                          {dayEvents.length > 2 && (
                            <p className="text-[10px] font-medium text-muted-foreground">+{dayEvents.length - 2}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          {/* Events Feed */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {["upcoming", "invitations", "mine", "past"].map((key) => (
                  <Button
                    key={key}
                    type="button"
                    size="sm"
                    variant={section === key ? "default" : "outline"}
                    aria-pressed={section === key}
                    onClick={() => setSection(key)}
                    className="h-8 rounded-full px-3.5 text-xs"
                  >
                    {t(`sections.${key}`)}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="relative">
                  <span className="sr-only">{t("searchEvents")}</span>
                  <Search aria-hidden="true" className="absolute left-3 top-2.5 size-3.5 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t("searchPlaceholder")}
                    className="h-8 w-44 rounded-full bg-surface pl-8 text-xs"
                  />
                </label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="h-8 w-44 rounded-full bg-surface text-xs">
                    <ListFilter aria-hidden="true" className="size-3.5 shrink-0" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("allCategories")}</SelectItem>
                    {["birthday", "wedding", "anniversary", "gathering", "religious", "trip", "meeting", "other"].map((key) => (
                      <SelectItem key={key} value={key}>
                        {t(`categories.${key}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {filtered.length ? (
              <div className="grid gap-4 md:grid-cols-2">
                {filtered.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    locale={locale}
                    onOpen={() => setSelectedId(event.id)}
                    onSave={saveEvent}
                    onDuplicate={duplicateEvent}
                    onCancel={cancelEvent}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed bg-surface p-8 text-center text-xs text-muted-foreground">
                {t("noEvents")}
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar: Family Celebrations (real portraits + non-clipping actions) */}
        <aside className="space-y-4">
          <section className="rounded-2xl border border-border/80 bg-surface p-4 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground">{t("celebrations")}</h2>
              <span className="flex size-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700">
                <Gift aria-hidden="true" className="size-4" />
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t("celebrationsDescription")}</p>

            <ul className="mt-3 space-y-2.5">
              {CELEBRATIONS.map((item) => (
                <li key={item.id} className="rounded-xl border border-border/70 bg-background/60 p-3">
                  <div className="flex items-center gap-2.5">
                    <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-amber-500/15 ring-2 ring-amber-200/70">
                      {item.portrait ? (
                        <Image src={item.portrait} alt={item.name} fill sizes="40px" className="object-cover" />
                      ) : (
                        <span className="flex size-full items-center justify-center text-xs font-bold text-amber-800">
                          {item.initials}
                        </span>
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-foreground" lang="en">{item.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {t(`categories.${item.kind}`)} ·{" "}
                        {new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(new Date(`${item.date}T12:00`))}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => makeCelebration(item)}
                      className="h-8 rounded-lg px-2 text-[11px]"
                    >
                      {t("createEvent")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => wish(item)}
                      className="h-8 gap-1 rounded-lg px-2 text-[11px]"
                    >
                      <Heart aria-hidden="true" className="size-3 text-rose-600" />
                      {t("sendWish")}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-primary/15 bg-primary-soft/55 p-4">
            <h2 className="text-xs font-bold text-primary">{t("eventPlanningTip")}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{t("planningTipDescription")}</p>
          </section>
        </aside>
      </div>
    </main>
  );
}
