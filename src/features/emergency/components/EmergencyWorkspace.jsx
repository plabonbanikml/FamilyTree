"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  canManageEmergency,
  defaultLocalDateTime,
  isValidShift,
} from "@/features/emergency/utils/emergency";
import { EmergencyWorkspaceHeader } from "@/features/emergency/components/EmergencyWorkspaceHeader";
import { EmergencyOverviewTab } from "@/features/emergency/components/EmergencyOverviewTab";
import { EmergencyShiftsTab } from "@/features/emergency/components/EmergencyShiftsTab";
import { EmergencyTasksTab } from "@/features/emergency/components/EmergencyTasksTab";
import { EmergencyUpdatesTab } from "@/features/emergency/components/EmergencyUpdatesTab";
import { EmergencyDiscussionTab } from "@/features/emergency/components/EmergencyDiscussionTab";
import { EmergencyCoordinatorsTab } from "@/features/emergency/components/EmergencyCoordinatorsTab";
import { ResolveEmergencyDialog } from "@/features/emergency/components/ResolveEmergencyDialog";

export function EmergencyWorkspace({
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
      const res = await fetch(
        `/api/emergencies/${encodeURIComponent(emergency.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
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
      "slotCreated"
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
      "taskCreated"
    );
    if (ok) setTaskTitle("");
  }

  const activeSlots = (emergency.slots || []).filter(
    (slot) => slot.status !== "cancelled"
  );
  const tasks = emergency.tasks || [];
  const totalVolunteers =
    activeSlots.reduce((sum, s) => sum + (s.volunteers?.length || 0), 0) +
    tasks.filter((tk) => tk.status === "claimed" || tk.status === "done").length;
  const totalNeeded =
    activeSlots.reduce((sum, s) => sum + Number(s.capacity || 0), 0) +
    tasks.length;
  const pct = totalNeeded
    ? Math.min(100, Math.round((totalVolunteers / totalNeeded) * 100))
    : 0;

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-6xl space-y-5 pb-10">
      <EmergencyWorkspaceHeader
        emergency={emergency}
        manage={manage}
        busy={busy}
        totalVolunteers={totalVolunteers}
        totalNeeded={totalNeeded}
        pct={pct}
        onBack={onBack}
        onPatchAlert={patchAlert}
        onOpenResolve={() => setResolveOpen(true)}
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl bg-secondary-surface/80 p-1">
          {[
            "overview",
            "support",
            "tasks",
            "updates",
            "discussion",
            "coordinators",
          ].map((key) => (
            <TabsTrigger
              key={key}
              value={key}
              className="rounded-lg px-3 py-1.5 text-caption font-medium"
            >
              {t(`tabs.${key}`)}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <EmergencyOverviewTab
            emergency={emergency}
            currentUserId={currentUserId}
            activeSlots={activeSlots}
            tasks={tasks}
            fmt={fmt}
            onGoSupport={() => setTab("support")}
          />
        </TabsContent>

        <TabsContent value="support" className="mt-4">
          <EmergencyShiftsTab
            emergency={emergency}
            manage={manage}
            busy={busy}
            currentUserId={currentUserId}
            activeSlots={activeSlots}
            memberNameById={memberNameById}
            slotForm={slotForm}
            onSlotFormChange={setSlotForm}
            onCreateSlot={handleCreateSlot}
            onPatchAlert={patchAlert}
            fmt={fmt}
          />
        </TabsContent>

        <TabsContent value="tasks" className="mt-4">
          <EmergencyTasksTab
            emergency={emergency}
            manage={manage}
            busy={busy}
            currentUserId={currentUserId}
            tasks={tasks}
            taskTitle={taskTitle}
            onTaskTitleChange={setTaskTitle}
            onAddTask={handleAddTask}
            onPatchAlert={patchAlert}
          />
        </TabsContent>

        <TabsContent value="updates" className="mt-4">
          <EmergencyUpdatesTab
            emergency={emergency}
            manage={manage}
            busy={busy}
            updateText={updateText}
            onUpdateTextChange={setUpdateText}
            onPatchAlert={patchAlert}
            fmt={fmt}
          />
        </TabsContent>

        <TabsContent value="discussion" className="mt-4">
          <EmergencyDiscussionTab
            comments={emergency.comments}
            currentUserId={currentUserId}
            busy={busy}
            commentText={commentText}
            onCommentTextChange={setCommentText}
            editingCommentId={editingCommentId}
            onEditingCommentIdChange={setEditingCommentId}
            editCommentText={editCommentText}
            onEditCommentTextChange={setEditCommentText}
            onPatchAlert={patchAlert}
            fmt={fmt}
          />
        </TabsContent>

        <TabsContent value="coordinators" className="mt-4">
          <EmergencyCoordinatorsTab
            emergency={emergency}
            manage={manage}
            members={members}
            memberNameById={memberNameById}
            onPatchAlert={patchAlert}
          />
        </TabsContent>
      </Tabs>

      <ResolveEmergencyDialog
        open={resolveOpen}
        onOpenChange={setResolveOpen}
        outstandingCount={tasks.filter((tk) => tk.status !== "done").length}
        summary={summary}
        onSummaryChange={setSummary}
        busy={busy}
        onConfirm={async () => {
          const ok = await patchAlert(
            { action: "resolve", resolutionSummary: summary },
            "resolvedLocal"
          );
          if (ok) {
            setResolveOpen(false);
            onBack?.();
          }
        }}
      />
    </main>
  );
}
