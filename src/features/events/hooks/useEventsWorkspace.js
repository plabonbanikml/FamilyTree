"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/features/auth/authClient";
import {
  formatLocalizedNumber,
  getDefaultCover,
  getDefaultEventRange,
  getInitials,
  toLocalDateTimeInput,
} from "@/features/events/utils/events";
import { filterEvents, mapApiEvents, upcomingEvents } from "@/features/events/domain/workspace";
import { useEventCalendar } from "@/features/events/hooks/useEventCalendar";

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
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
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

  function openCreateDialog(presetDraft = null) {
    setEditingEvent(null);
    setDraftEvent(presetDraft);
    setFormOpen(true);
  }

  function openEditDialog(event) {
    setDraftEvent(null);
    setEditingEvent(event);
    setFormOpen(true);
  }

  async function saveEvent(event) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    const isEdit = events.some((item) => item.id === event.id);
    const snapshot = events;
    setEvents((current) =>
      isEdit
        ? current.map((item) => (item.id === event.id ? event : item))
        : [event, ...current]
    );

    try {
      if (isEdit) {
        const res = await fetch(`/api/events/${encodeURIComponent(event.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(event),
        });
        if (!res.ok) throw new Error("save_failed");
        const data = await res.json().catch(() => null);
        if (data?.event) {
          setEvents((current) =>
            current.map((item) => (item.id === event.id ? data.event : item))
          );
        }
      } else {
        const res = await fetch("/api/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(event),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error("save_failed");
        if (data?.event?.id) {
          setEvents((current) =>
            current.map((item) =>
              item.id === event.id
                ? {
                    ...item,
                    id: data.event.id,
                    organizerId: data.event.organizerId,
                    organizerName: data.event.organizerName || sessionUserName,
                  }
                : item
            )
          );
        }
      }
      toast.success(t("eventSavedNotice"));
    } catch {
      setEvents(snapshot);
      toast.error(t("eventSaveError"));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function changeEvent(id, updater) {
    setEvents((current) =>
      current.map((event) => (event.id === id ? updater(event) : event))
    );
  }

  async function patchEvent(id, payload) {
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("patch_failed");
      const data = await res.json().catch(() => null);
      if (data?.event?.id) {
        setEvents((current) =>
          current.map((item) => (item.id === id ? data.event : item))
        );
      }
      return true;
    } catch {
      toast.error(t("eventSaveError"));
      return false;
    }
  }

  async function confirmCancelEvent(id) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    const snapshot = events;
    setEvents((current) => current.filter((event) => event.id !== id));
    setSelectedId(null);
    setPendingCancelEvent(null);
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) throw new Error("delete_failed");
      toast.success(t("eventCancelledNotice"));
    } catch {
      setEvents(snapshot);
      toast.error(t("eventSaveError"));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function duplicateEvent(event) {
    if (!event?.id || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.id)}/duplicate`,
        { method: "POST" }
      );
      if (!res.ok) throw new Error("duplicate_failed");
      const data = await res.json().catch(() => null);
      if (data?.event) {
        setEvents((current) => [data.event, ...current]);
        setSelectedId(data.event.id);
        toast.success(t("eventDuplicatedNotice"));
      } else {
        await loadEvents(new AbortController().signal);
        toast.success(t("eventDuplicatedNotice"));
      }
    } catch {
      toast.error(t("eventSaveError"));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function handleCelebrationCreate(item) {
    if (item.eventId) {
      setSelectedId(item.eventId);
      return;
    }
    const defaults = getDefaultEventRange();
    openCreateDialog({
      name: `${item.name} — ${t(`categories.${item.kind}`)}`,
      category: item.kind,
      mode: "simple",
      start: defaults.start,
      end: defaults.end,
      location: "",
      description: "",
      visibility: "family",
      reminder: "1day",
      recurrence: "yearly",
      cover: getDefaultCover(item.kind),
      guests: item.member
        ? [
            {
              id: item.member.userId || item.member.id,
              personId: item.member.id,
              userId: item.member.userId || null,
              name: item.member.name,
              rsvp: "awaiting",
            },
          ]
        : [],
    });
  }

  async function sendWish(item) {
    try {
      const res = await fetch("/api/events/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetName: item.name,
          targetPersonId: item.member?.id || null,
          kind: item.kind,
          message: t("defaultWishMessage", { name: item.name }),
        }),
      });
      if (!res.ok) {
        toast.error(t("eventSaveError"));
        return;
      }
      toast.success(t("wishSent", { name: item.name }));
    } catch {
      toast.error(t("eventSaveError"));
    }
  }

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
    openCreateDialog,
    openEditDialog,
    saveEvent,
    changeEvent,
    patchEvent,
    confirmCancelEvent,
    duplicateEvent,
    handleCelebrationCreate,
    sendWish,
    goToToday,
    stepCalendar,
  };
}
