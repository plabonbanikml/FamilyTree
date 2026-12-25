"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { authClient } from "@/features/auth/authClient";
import {
  formatLocalizedNumber,
  getInitials,
} from "@/features/events/utils/events";
import { filterEvents, mapApiEvents, upcomingEvents } from "@/features/events/domain/workspace";
import { useEventCalendar } from "@/features/events/hooks/useEventCalendar";
import { useEventActions } from "@/features/events/hooks/useEventActions";

export function useEventsWorkspace() {
  const t = useTranslations("Events");
  const locale = useLocale();
  const intlLocale = locale === "bn" ? "bn-BD" : "en-US";
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;
  const sessionUserName =
    session?.user?.name || session?.user?.email?.split("@")[0] || "";

  const [events, setEvents] = useState([]);
  const [members, setMembers] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [pendingCancelEvent, setPendingCancelEvent] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [draftEvent, setDraftEvent] = useState(null);

  const [section, setSection] = useState("upcoming");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const { view, setView, month, weekStart, goToToday, stepCalendar } = useEventCalendar();

  const loadEvents = useCallback(
    async (signal) => {
      if (!sessionUserId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setLoadError(false);
      try {
        const res = await fetch("/api/events", { cache: "no-store", signal });
        if (!res.ok) {
          setLoadError(true);
          return;
        }
        const data = await res.json();
        if (signal?.aborted) return;
        if (data?.currentUserId) setCurrentUserId(data.currentUserId);
        if (Array.isArray(data?.members)) setMembers(data.members);
        setEvents(mapApiEvents(data?.events));
      } catch {
        if (!signal?.aborted) setLoadError(true);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [sessionUserId]
  );

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        loadEvents(controller.signal);
      }
    });
    return () => controller.abort();
  }, [sessionPending, sessionUserId, loadEvents]);

  const effectiveLoading = Boolean(sessionUserId) && loading;
  const now = useMemo(() => new Date(), []);
  const effectiveUserId = currentUserId || sessionUserId;
  const selectedEvent = events.find((event) => event.id === selectedId);

  const upcoming = useMemo(() => upcomingEvents(events, now), [events, now]);
  const featured = upcoming[0] || null;

  const filtered = useMemo(
    () => filterEvents(events, { section, category, query, now, userId: effectiveUserId }),
    [events, section, category, query, now, effectiveUserId]
  );

  const realCelebrations = useMemo(() => {
    const fromEvents = upcoming
      .filter((ev) => ev.category === "birthday" || ev.category === "anniversary")
      .slice(0, 3)
      .map((ev) => ({
        id: `cel-ev-${ev.id}`,
        eventId: ev.id,
        name: ev.name,
        kind: ev.category,
        dateLabel: new Intl.DateTimeFormat(intlLocale, {
          month: "short",
          day: "numeric",
        }).format(new Date(ev.start)),
        initials: getInitials(ev.name),
      }));

    if (fromEvents.length >= 3) return fromEvents;

    const livingMembers = members
      .filter((m) => !m.deathYear && m.userId !== effectiveUserId)
      .slice(0, 3 - fromEvents.length)
      .map((m) => ({
        id: `cel-mem-${m.id}`,
        member: m,
        name: m.name,
        kind: "birthday",
        dateLabel: m.birthYear
          ? `${t("bornLabel")} ${formatLocalizedNumber(m.birthYear, locale).replace(/,/g, "")}`
          : t("familyMember"),
        initials: m.initials || getInitials(m.name),
      }));

    return [...fromEvents, ...livingMembers];
  }, [upcoming, members, effectiveUserId, intlLocale, locale, t]);

  const { saving, ...actions } = useEventActions({
    t,
    events,
    sessionUserName,
    setEvents,
    setSelectedId,
    setPendingCancelEvent,
    setEditingEvent,
    setDraftEvent,
    setFormOpen,
    loadEvents,
  });

  async function retryLoadEvents() {
    const controller = new AbortController();
    await loadEvents(controller.signal);
  }

  const featuredDaysLeft = featured
    ? Math.max(0, Math.ceil((new Date(featured.start) - now) / 86400000))
    : 0;

  return {
    locale,
    intlLocale,
    sessionPending,
    sessionUserId,
    sessionUserName,
    effectiveUserId,
    effectiveLoading,
    loadError,
    saving,
    retryLoadEvents,
    now,
    events,
    members,
    selectedEvent,
    setSelectedId,
    featured,
    featuredDaysLeft,
    filtered,
    realCelebrations,
    pendingCancelEvent,
    setPendingCancelEvent,
    formOpen,
    setFormOpen,
    editingEvent,
    draftEvent,
    section,
    setSection,
    query,
    setQuery,
    category,
    setCategory,
    view,
    setView,
    month,
    weekStart,
    ...actions,
    goToToday,
    stepCalendar,
  };
}
