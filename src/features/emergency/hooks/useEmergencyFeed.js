"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useFamilySpaceMembers } from "@/features/family-management/client";
import { useEmergency } from "@/features/emergency/context/EmergencyContext";
import { patchEmergencyAlert } from "@/features/emergency/client";
import { canViewEmergency } from "@/features/emergency/utils/emergency";

const PRIORITY_ORDER = { critical: 0, urgent: 1, high: 2, normal: 3 };

export function useEmergencyFeed() {
  const t = useTranslations("EmergencyFeed");
  const { emergencies, currentUserId, loading, error, refresh } = useEmergency();
  const { spaces, sessionUserName, getMembersForSpace } = useFamilySpaceMembers();

  const [selectedId, setSelectedId] = useState(null);
  const [view, setView] = useState("active");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const familyMembers = useMemo(() => {
    const map = new Map();
    for (const sp of spaces) {
      for (const m of getMembersForSpace(sp.id)) {
        if (!map.has(m.id)) map.set(m.id, m);
      }
    }
    return Array.from(map.values());
  }, [spaces, getMembersForSpace]);

  const selected = emergencies.find((item) => item.id === selectedId);
  const visible = useMemo(
    () => emergencies.filter((item) => canViewEmergency(item, currentUserId)),
    [emergencies, currentUserId],
  );
  const active = useMemo(
    () =>
      visible
        .filter((item) => item.lifecycle === "active")
        .sort(
          (a, b) =>
            (PRIORITY_ORDER[a.priority] ?? 3) - (PRIORITY_ORDER[b.priority] ?? 3) ||
            new Date(b.updatedAt) - new Date(a.updatedAt),
        ),
    [visible],
  );
  const responsibilities = useMemo(
    () =>
      visible.filter(
        (item) =>
          item.lifecycle === "active" &&
          ((item.slots || []).some((slot) =>
            (slot.volunteers || []).some((v) => v.userId === currentUserId),
          ) ||
            (item.tasks || []).some((task) => task.volunteerId === currentUserId)),
      ),
    [visible, currentUserId],
  );
  const history = useMemo(
    () => visible.filter((item) => item.lifecycle !== "active"),
    [visible],
  );

  const shown = useMemo(
    () =>
      (view === "history"
        ? history
        : view === "responsibilities"
          ? responsibilities
          : active
      ).filter(
        (item) =>
          (category === "all" || item.category === category) &&
          (!query.trim() ||
            [item.title, item.description, item.location]
              .filter(Boolean)
              .some((value) =>
                value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
              )),
      ),
    [view, history, responsibilities, active, category, query],
  );

  const myDuties = responsibilities
    .flatMap((item) => [
      ...(item.slots || [])
        .filter(
          (slot) =>
            slot.status !== "cancelled" &&
            (slot.volunteers || []).some((v) => v.userId === currentUserId),
        )
        .map((slot) => ({
          id: slot.id,
          emergencyId: item.id,
          title: slot.title,
          when: slot.start,
          kind: "slot",
        })),
      ...(item.tasks || [])
        .filter((task) => task.volunteerId === currentUserId && task.status !== "done")
        .map((task) => ({
          id: task.id,
          emergencyId: item.id,
          title: task.title,
          when: item.updatedAt,
          kind: "task",
        })),
    ])
    .sort((a, b) => new Date(a.when) - new Date(b.when));

  async function patchCard(alertId, payload, successKey = null) {
    try {
      const ok = await patchEmergencyAlert(alertId, payload);
      if (!ok) {
        toast.error(t("actionError"));
        return;
      }
      await refresh();
      if (successKey) toast.success(t(successKey));
    } catch {
      toast.error(t("actionError"));
    }
  }

  return {
    emergencies,
    currentUserId,
    loading,
    error,
    refresh,
    sessionUserName,
    familyMembers,
    selected,
    setSelectedId,
    view,
    setView,
    query,
    setQuery,
    category,
    setCategory,
    history,
    shown,
    myDuties,
    patchCard,
  };
}
