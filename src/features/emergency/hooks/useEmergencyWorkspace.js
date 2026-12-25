"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import { patchEmergencyAlert } from "@/features/emergency/client";
import {
  canManageEmergency,
  defaultLocalDateTime,
  isValidShift,
} from "@/features/emergency/utils/emergency";

export function useEmergencyWorkspace({
  emergency,
  currentUserId,
  members = [],
  onRefresh,
  onBack,
}) {
  const t = useTranslations("EmergencyFeed");
  const format = useFormatter();
  const manage = canManageEmergency(emergency, currentUserId);

  const [tab, setTab] = useState("overview");
  const [slotForm, setSlotForm] = useState(() => ({
    title: "",
    start: defaultLocalDateTime(1),
    end: defaultLocalDateTime(3),
    location: emergency.location || "",
    instructions: "",
    capacity: 1,
  }));
  const [taskTitle, setTaskTitle] = useState("");
  const [updateText, setUpdateText] = useState("");
  const [commentText, setCommentText] = useState("");
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editCommentText, setEditCommentText] = useState("");
  const [resolveOpen, setResolveOpen] = useState(false);
  const [summary, setSummary] = useState(emergency.resolutionSummary || "");
  const [busy, setBusy] = useState(false);

  const memberNameById = new Map(members.map((m) => [m.id, m.name]));
  if (emergency.authorId && emergency.authorName) {
    memberNameById.set(emergency.authorId, emergency.authorName);
  }

  const fmt = (value) =>
    format.dateTime(new Date(value), "short") +
    " · " +
    format.dateTime(new Date(value), "time");

  async function patchAlert(payload, successKey = null) {
    setBusy(true);
    try {
      const ok = await patchEmergencyAlert(emergency.id, payload);
      if (!ok) {
        toast.error(t("actionError"));
        return false;
      }
      await onRefresh?.();
      if (successKey) toast.success(t(successKey));
      return true;
    } catch {
      toast.error(t("actionError"));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateSlot(e) {
    e.preventDefault();
    if (
      !slotForm.title.trim() ||
      !isValidShift(slotForm.start, slotForm.end) ||
      Number(slotForm.capacity) < 1
    ) {
      toast.error(t("invalidShift"));
      return;
    }
    const ok = await patchAlert(
      {
        action: "createSlot",
        title: slotForm.title.trim(),
        start: new Date(slotForm.start).toISOString(),
        end: new Date(slotForm.end).toISOString(),
        location: slotForm.location.trim(),
        instructions: slotForm.instructions.trim(),
        capacity: Number(slotForm.capacity),
      },
      "slotCreated",
    );
    if (ok) {
      setSlotForm((curr) => ({ ...curr, title: "", instructions: "" }));
    }
  }

  async function handleAddTask(e) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const ok = await patchAlert(
      { action: "addTask", title: taskTitle.trim() },
      "taskCreated",
    );
    if (ok) setTaskTitle("");
  }

  async function handleConfirmResolve() {
    const ok = await patchAlert(
      { action: "resolve", resolutionSummary: summary },
      "resolvedLocal",
    );
    if (ok) {
      setResolveOpen(false);
      onBack?.();
    }
  }

  const activeSlots = (emergency.slots || []).filter(
    (slot) => slot.status !== "cancelled",
  );
  const tasks = emergency.tasks || [];
  const totalVolunteers =
    activeSlots.reduce((sum, s) => sum + (s.volunteers?.length || 0), 0) +
    tasks.filter((tk) => tk.status === "claimed" || tk.status === "done").length;
  const totalNeeded =
    activeSlots.reduce((sum, s) => sum + Number(s.capacity || 0), 0) + tasks.length;
  const pct = totalNeeded
    ? Math.min(100, Math.round((totalVolunteers / totalNeeded) * 100))
    : 0;

  return {
    manage,
    tab,
    setTab,
    slotForm,
    setSlotForm,
    taskTitle,
    setTaskTitle,
    updateText,
    setUpdateText,
    commentText,
    setCommentText,
    editingCommentId,
    setEditingCommentId,
    editCommentText,
    setEditCommentText,
    resolveOpen,
    setResolveOpen,
    summary,
    setSummary,
    busy,
    memberNameById,
    fmt,
    patchAlert,
    handleCreateSlot,
    handleAddTask,
    handleConfirmResolve,
    activeSlots,
    tasks,
    totalVolunteers,
    totalNeeded,
    pct,
  };
}
