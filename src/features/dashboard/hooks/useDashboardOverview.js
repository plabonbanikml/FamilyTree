"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/features/auth/authClient";
import { useNotifications } from "@/features/notifications/workspace";
import { useSocialFeed } from "@/features/social-feed/client";
import { useCare, listOccurrences, todayIso } from "@/features/family-care/client";

function getGreetingKey() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

export function useDashboardOverview() {
  const t = useTranslations("Dashboard");
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const { notifications } = useNotifications();
  const { posts } = useSocialFeed();
  const { care, refresh: refreshCare } = useCare();

  const [checkedIn, setCheckedIn] = useState(false);
  const [busyCareId, setBusyCareId] = useState(null);
  const [dbOverview, setDbOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState(false);
  const [retryVersion, setRetryVersion] = useState(0);

  const retryOverview = useCallback(() => setRetryVersion((version) => version + 1), []);

  useEffect(() => {
    if (sessionPending) return undefined;
    if (!session?.user?.id) {
      queueMicrotask(() => {
        setDbOverview(null);
        setOverviewLoading(false);
        setOverviewError(false);
      });
      return undefined;
    }
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setDbOverview(null);
        setOverviewLoading(true);
        setOverviewError(false);
      }
    });
    fetch("/api/dashboard/overview", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("overview_fetch_failed");
        return res.json();
      })
      .then((data) => {
        if (!data?.user) throw new Error("overview_payload_invalid");
        if (active) setDbOverview(data);
      })
      .catch(() => {
        if (active) setOverviewError(true);
      })
      .finally(() => {
        if (active) setOverviewLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionPending, session?.user?.id, retryVersion]);

  const today = useMemo(() => todayIso(), []);
  const todayCareItems = useMemo(
    () => listOccurrences(care.tasks || [], today, 1).slice(0, 5),
    [care.tasks, today]
  );
  const remainingCareCount = todayCareItems.filter(
    (item) => item.status !== "completed"
  ).length;

  const displayFirstName =
    dbOverview?.user?.displayName?.trim().split(/\s+/)[0] ||
    session?.user?.name?.trim().split(/\s+/)[0] ||
    "";

  const familyCircleItems = useMemo(
    () =>
      (dbOverview?.familyCircle || []).slice(0, 8).map((person) => ({
        id: person.id,
        name: person.name,
        linkedUserId: person.linkedUserId || null,
        birthYear: person.birthYear || null,
        online: Boolean(person.linkedUserId),
      })),
    [dbOverview?.familyCircle]
  );

  const dbUpcomingEvent = dbOverview?.upcomingEvents?.[0] || null;
  const activeEmergency = dbOverview?.activeEmergencies?.[0] || null;

  const carouselPosts = useMemo(() => {
    const seen = new Set();
    const merged = [];
    for (const p of posts) {
      if (p?.id && !seen.has(p.id)) {
        seen.add(p.id);
        merged.push(p);
      }
    }
    for (const p of dbOverview?.recentPosts || []) {
      if (p?.id && !seen.has(p.id)) {
        seen.add(p.id);
        const name = p.author?.displayName || "";
        merged.push({
          id: p.id,
          author: { id: p.id, name },
          content: p.content,
          createdAt: p.createdAt,
        });
      }
    }
    return merged.sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  }, [posts, dbOverview?.recentPosts]);

  const greetingKey = getGreetingKey();
  const pending = notifications.filter((item) => item.needsAction);

  function toggleCheckIn() {
    const next = !checkedIn;
    setCheckedIn(next);
    if (next) toast.success(t("checkIn.done"));
  }

  async function markCareDone(item) {
    setBusyCareId(item.occurrenceId);
    try {
      const res = await fetch(
        `/api/family-care/${encodeURIComponent(item.task.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "recordOccurrence",
            date: item.date,
            time: item.time,
            status: "completed",
          }),
        }
      );
      if (res.ok) {
        await refreshCare();
        toast.success(t("handoffConfirmed"));
      } else {
        toast.error(t("careActionError"));
      }
    } catch {
      toast.error(t("careActionError"));
    } finally {
      setBusyCareId(null);
    }
  }

  return {
    greetingKey,
    displayFirstName,
    checkedIn,
    toggleCheckIn,
    activeEmergency,
    remainingCareCount,
    todayCareItems,
    busyCareId,
    markCareDone,
    pending,
    familyCircleItems,
    dbUpcomingEvent,
    carouselPosts,
    overviewLoading,
    overviewError,
    retryOverview,
  };
}
