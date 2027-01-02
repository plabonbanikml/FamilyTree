"use client";

import { toast } from "sonner";
import { messagingMutation, notifyMessageChange } from "@/features/messaging/client";
import { threadDisplayName } from "@/features/messaging/utils/threads";

export function createMessagingActions({
  threads, activeThread, sessionUserId, spaces, t, loadWorkspace,
  setActiveId, setShowKeepsakesOnly, setMobileView, setDirectDialogOpen,
  setCreating, setActiveMessages, setThreads, setRoomDialogOpen, setGroupDialogOpen,
}) {
  function selectThread(id) {
    setActiveId(id);
    setShowKeepsakesOnly(false);
    setMobileView("chat");
  }

  async function handleStartDirect(contact) {
    if (!contact) return;
    const existing = threads.find(
      (item) =>
        item.kind === "DIRECT" &&
        (item.participants || []).some((p) => p.userId === contact.id)
    );
    if (existing) {
      setDirectDialogOpen(false);
      selectThread(existing.id);
      return;
    }
    setCreating(true);
    try {
      const created = await messagingMutation("/api/messages/threads", "POST", {
        spaceId: contact.spaceId,
        kind: "DIRECT",
        memberIds: [contact.id],
      });
      await loadWorkspace();
      setDirectDialogOpen(false);
      if (created?.id) selectThread(created.id);
    } catch {
      toast.error(t("living.actionError"));
    } finally {
      setCreating(false);
    }
  }

  async function handleSendText(body) {
    const trimmed = body?.trim();
    if (!trimmed || !activeThread) return false;
    setShowKeepsakesOnly(false);
    try {
      const created = await messagingMutation(
        `/api/messages/threads/${encodeURIComponent(activeThread.id)}/messages`,
        "POST",
        { kind: "text", body: trimmed }
      );
      if (created) {
        setActiveMessages((curr) => [...curr, created]);
        notifyMessageChange();
        loadWorkspace();
      }
      return true;
    } catch {
      toast.error(t("living.actionError"));
      return false;
    }
  }

  async function handleSendRoomMessage(body) {
    if (!activeThread || !body.trim()) return;
    try {
      const created = await messagingMutation(
        `/api/messages/threads/${encodeURIComponent(activeThread.id)}/messages`,
        "POST",
        { kind: "text", body: body.trim() }
      );
      if (created) {
        setActiveMessages((curr) => [...curr, created]);
        notifyMessageChange();
      }
    } catch {
      toast.error(t("living.actionError"));
    }
  }

  async function handleSendQuickGesture(kind) {
    if (!activeThread) return;
    const targetName = threadDisplayName(
      activeThread,
      sessionUserId,
      t("title")
    );
    setShowKeepsakesOnly(false);
    try {
      const created = await messagingMutation(
        `/api/messages/threads/${encodeURIComponent(activeThread.id)}/messages`,
        "POST",
        {
          kind,
          body:
            kind === "blessing"
              ? t("living.gestures.blessingBody")
              : t("living.gestures.thinkingBody"),
        }
      );
      if (created) {
        setActiveMessages((curr) => [...curr, created]);
        toast.success(t(`living.gestures.${kind}Sent`, { name: targetName }));
        notifyMessageChange();
      }
    } catch {
      toast.error(t("living.actionError"));
    }
  }

  async function toggleKeepsake(messageId) {
    if (!activeThread) return;
    try {
      const res = await messagingMutation(
        `/api/messages/threads/${encodeURIComponent(activeThread.id)}/messages/${encodeURIComponent(messageId)}/keepsake`,
        "PATCH"
      );
      const nextVal = Boolean(res?.message?.isKeepsake);
      setActiveMessages((curr) =>
        curr.map((m) =>
          m.id === messageId ? { ...m, isKeepsake: nextVal } : m
        )
      );
      toast.success(t("living.keepsakeUpdated"));
    } catch {
      toast.error(t("living.actionError"));
    }
  }

  async function saveEditedMessage(messageId, body) {
    const trimmed = body?.trim();
    if (!activeThread || !messageId || !trimmed) return false;
    try {
      await messagingMutation(
        `/api/messages/threads/${encodeURIComponent(activeThread.id)}/messages/${encodeURIComponent(messageId)}`,
        "PATCH",
        { body: trimmed }
      );
      setActiveMessages((curr) =>
        curr.map((m) =>
          m.id === messageId
            ? { ...m, body: trimmed, editedAt: new Date().toISOString() }
            : m
        )
      );
      return true;
    } catch {
      toast.error(t("living.actionError"));
      return false;
    }
  }

  async function deleteMessage(messageId) {
    if (!activeThread) return;
    try {
      await messagingMutation(
        `/api/messages/threads/${encodeURIComponent(activeThread.id)}/messages/${encodeURIComponent(messageId)}`,
        "DELETE"
      );
      setActiveMessages((curr) =>
        curr.map((m) =>
          m.id === messageId
            ? { ...m, body: null, deletedAt: new Date().toISOString() }
            : m
        )
      );
      toast.success(t("living.messageDeleted"));
      notifyMessageChange();
    } catch {
      toast.error(t("living.actionError"));
    }
  }

  async function toggleThreadFlag(field) {
    if (!activeThread) return;
    const threadId = activeThread.id;
    const nextVal = !activeThread[field];
    setThreads((curr) =>
      curr.map((item) =>
        item.id === threadId ? { ...item, [field]: nextVal } : item
      )
    );
    try {
      await messagingMutation(
        `/api/messages/threads/${encodeURIComponent(threadId)}`,
        "PATCH",
        { [field]: nextVal }
      );
    } catch {
      setThreads((curr) =>
        curr.map((item) =>
          item.id === threadId ? { ...item, [field]: !nextVal } : item
        )
      );
      toast.error(t("living.actionError"));
    }
  }

  async function handleCreateRoom({ name, mode, mediaUrl }) {
    if (!name?.trim()) return false;
    setCreating(true);
    try {
      const res = await messagingMutation("/api/messages/rooms", "POST", {
        title: name.trim(),
        roomMode: mode,
        roomMediaUrl: mediaUrl || null,
        spaceId: spaces[0]?.id || undefined,
      });
      setRoomDialogOpen(false);
      await loadWorkspace();
      if (res?.room?.id) selectThread(res.room.id);
      toast.success(t("living.rooms.createdToast"));
      return true;
    } catch {
      toast.error(t("living.actionError"));
      return false;
    } finally {
      setCreating(false);
    }
  }

  async function handleCreateGroup({ spaceId, name, memberIds }) {
    const targetSpaceId = spaceId || spaces[0]?.id;
    if (!name?.trim() || !targetSpaceId || !memberIds?.length) {
      toast.error(t("living.groupsCreate.selectMemberError"));
      return false;
    }
    setCreating(true);
    try {
      const res = await messagingMutation("/api/messages/threads", "POST", {
        spaceId: targetSpaceId,
        kind: "GROUP",
        title: name.trim(),
        memberIds,
      });
      setGroupDialogOpen(false);
      await loadWorkspace();
      if (res?.id) selectThread(res.id);
      toast.success(t("living.groupsCreate.createdToast"));
      return true;
    } catch {
      toast.error(t("living.actionError"));
      return false;
    } finally {
      setCreating(false);
    }
  }

  return {
    selectThread, handleStartDirect, handleSendText, handleSendRoomMessage,
    handleSendQuickGesture, toggleKeepsake, saveEditedMessage, deleteMessage,
    toggleThreadFlag, handleCreateRoom, handleCreateGroup,
  };
}
