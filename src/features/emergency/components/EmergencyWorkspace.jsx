"use client";

import { useTranslations } from "next-intl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEmergencyWorkspace } from "@/features/emergency/hooks/useEmergencyWorkspace";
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
  const {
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
  } = useEmergencyWorkspace({
    emergency,
    currentUserId,
    members,
    onRefresh,
    onBack,
  });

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
        onConfirm={handleConfirmResolve}
      />
    </main>
  );
}
