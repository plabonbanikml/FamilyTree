"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  getDefaultCover,
  getDefaultEventRange,
} from "@/features/events/utils/events";

export function useEventActions({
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
}) {
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  async function runWithSaving(task) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await task();
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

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
    await runWithSaving(async () => {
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
          if (!res.ok) throw new Error(data?.error || "save_failed");
          if (data?.event?.id) {
            setEvents((current) =>
              current.map((item) =>
                item.id === event.id
                  ? {
                      ...data.event,
                      organizerName: data.event.organizerName || sessionUserName,
                    }
                  : item
              )
            );
          }
        }
        toast.success(t("eventSavedNotice"));
      } catch (error) {
        setEvents(snapshot);
        toast.error(error?.message === "noSpace" ? t("noSpaceError") : t("eventSaveError"));
      }
    });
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
    await runWithSaving(async () => {
      const snapshot = events;
      setEvents((current) => current.filter((event) => event.id !== id));
      setSelectedId(null);
      setPendingCancelEvent(null);
      try {
        const res = await fetch(`/api/events/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error("delete_failed");
        toast.success(t("eventCancelledNotice"));
      } catch (error) {
        setEvents(snapshot);
        toast.error(error?.message === "noSpace" ? t("noSpaceError") : t("eventSaveError"));
      }
    });
  }

  async function duplicateEvent(event) {
    if (!event?.id) return;
    await runWithSaving(async () => {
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
      }
    });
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
        const data = await res.json().catch(() => null);
        toast.error(data?.error === "noSpace" ? t("noSpaceError") : t("eventSaveError"));
        return;
      }
      toast.success(t("wishSent", { name: item.name }));
    } catch {
      toast.error(t("eventSaveError"));
    }
  }

  return {
    saving,
    openCreateDialog,
    openEditDialog,
    saveEvent,
    changeEvent,
    patchEvent,
    confirmCancelEvent,
    duplicateEvent,
    handleCelebrationCreate,
    sendWish,
  };
}
