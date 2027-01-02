"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useFamilySpaceMembers } from "@/features/family-management/client";
import { useCare } from "@/features/family-care/context/CareContext";
import {
  addDaysIso,
  listOccurrences,
  todayIso,
} from "@/features/family-care/utils/care";

export function useFamilyCareWorkspace() {
  const t = useTranslations("FamilyCare");
  const { care, currentUserId, loading, error, refresh } = useCare();
  const { spaces, sessionUserName, getMembersForSpace } =
    useFamilySpaceMembers();

  const today = useMemo(() => todayIso(), []);
  const [tab, setTab] = useState("today");
  const [range, setRange] = useState("day");
  const [shift, setShift] = useState(0);

  const [prescriptionRecipient, setPrescriptionRecipient] = useState("");
  const [prescriptionForm, setPrescriptionForm] = useState({
    medicine: "",
    doctor: "",
    date: today,
    notes: "",
  });
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestTarget, setRequestTarget] = useState("");
  const [requestCategories, setRequestCategories] = useState([
    "daily",
    "wellness",
  ]);
  const [scheduleMedicine, setScheduleMedicine] = useState(null);
  const [scheduleForm, setScheduleForm] = useState({
    title: "",
    dosage: "",
    instructions: "",
    startDate: today,
    endDate: addDaysIso(today, 14),
    times: "08:00",
  });
  const [busy, setBusy] = useState(false);

  const familyMembers = useMemo(() => {
    const map = new Map();
    for (const sp of spaces) {
      for (const m of getMembersForSpace(sp.id)) {
        if (!map.has(m.id)) map.set(m.id, m);
      }
    }
    return Array.from(map.values());
  }, [spaces, getMembersForSpace]);

  const allPeople = useMemo(
    () => [
      ...(currentUserId
        ? [
            {
              id: currentUserId,
              personId: spaces[0]?.myLinkedPersonId || "",
              name: sessionUserName || t("you"),
            },
          ]
        : []),
      ...familyMembers,
    ],
    [currentUserId, sessionUserName, familyMembers, spaces, t]
  );

  const startDate = useMemo(
    () => addDaysIso(today, shift * (range === "week" ? 7 : 1)),
    [today, shift, range]
  );

  const visibleTasks = useMemo(
    () => (care.tasks || []).filter((task) => !task.cancelled),
    [care.tasks]
  );

  const occurrences = useMemo(
    () => listOccurrences(visibleTasks, startDate, range === "week" ? 7 : 1),
    [visibleTasks, startDate, range]
  );

  const groupedOccurrences = useMemo(() => {
    const groups = new Map();
    for (const item of occurrences) {
      if (!groups.has(item.date)) groups.set(item.date, []);
      groups.get(item.date).push(item);
    }
    return Array.from(groups.entries());
  }, [occurrences]);

  const completedCount = occurrences.filter(
    (item) => item.status === "completed"
  ).length;
  const dueCount = occurrences.filter((item) => item.status === "due").length;

  const grants = care.grants || [];
  const acceptedGrants = grants.filter((g) => g.status === "accepted");
  const pendingGrants = grants.filter((g) => g.status === "pending");

  const activityHistory = useMemo(() => {
    const entries = [];
    for (const task of visibleTasks) {
      for (const occ of task.occurrences || []) {
        entries.push({
          id: occ.id || `${task.id}-${occ.date}-${occ.time}`,
          label: task.title,
          recipientName: task.recipientName || sessionUserName || t("you"),
          status: occ.status,
          date: occ.date,
          time: occ.time,
          actorName: occ.actorName || sessionUserName || t("you"),
          confirmedAt: occ.confirmedAt || `${occ.date}T${occ.time}`,
        });
      }
    }
    return entries.sort(
      (a, b) => new Date(b.confirmedAt) - new Date(a.confirmedAt)
    );
  }, [visibleTasks, sessionUserName, t]);

  async function postCare(payload, successKey = null) {
    setBusy(true);
    try {
      const res = await fetch("/api/family-care", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        toast.error(data?.error === "noSpace" ? t("noSpaceError") : t("actionError"));
        return false;
      }
      await refresh();
      if (successKey) toast.success(t(successKey));
      return true;
    } catch {
      toast.error(t("actionError"));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function patchTask(taskId, payload, successKey = null) {
    setBusy(true);
    try {
      const res = await fetch(
        `/api/family-care/${encodeURIComponent(taskId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        toast.error(data?.error === "noSpace" ? t("noSpaceError") : t("actionError"));
        return false;
      }
      await refresh();
      if (successKey) toast.success(t(successKey));
      return true;
    } catch {
      toast.error(t("actionError"));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveTask(form) {
    if (form.id) {
      return patchTask(
        form.id,
        { action: "update", ...form },
        "statusUpdateSent"
      );
    }
    return postCare({ action: "createTask", ...form }, "statusUpdateSent");
  }

  const effectiveRxRecipient = allPeople.some((person) => person.id === prescriptionRecipient)
    ? prescriptionRecipient
    : allPeople[0]?.id || "";

  return {
    care,
    currentUserId,
    sessionUserName,
    loading,
    error,
    refresh,
    today,
    tab,
    setTab,
    range,
    setRange,
    shift,
    setShift,
    startDate,
    familyMembers,
    allPeople,
    visibleTasks,
    occurrences,
    groupedOccurrences,
    completedCount,
    dueCount,
    acceptedGrants,
    pendingGrants,
    activityHistory,
    setPrescriptionRecipient,
    effectiveRxRecipient,
    prescriptionForm,
    setPrescriptionForm,
    requestOpen,
    setRequestOpen,
    requestTarget,
    setRequestTarget,
    requestCategories,
    setRequestCategories,
    scheduleMedicine,
    setScheduleMedicine,
    scheduleForm,
    setScheduleForm,
    busy,
    postCare,
    patchTask,
    saveTask,
  };
}
