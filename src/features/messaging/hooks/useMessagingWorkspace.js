"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/features/auth/authClient";
import {
  messagingMutation,
  messagingRequest,
  notifyMessageChange,
} from "@/features/messaging/client";
import { threadDisplayName } from "@/features/messaging/utils/threads";
import { useMessagingWorkspaceViews } from "@/features/messaging/hooks/useMessagingWorkspaceViews";
import { createMessagingActions } from "@/features/messaging/hooks/createMessagingActions";

export function useMessagingWorkspace() {
  const t = useTranslations("Messaging");
  const searchParams = useSearchParams();
  const queryThreadId = searchParams?.get("thread") || null;
  const queryUserId = searchParams?.get("userId") || null;

  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;
  const sessionUserName =
    session?.user?.name || session?.user?.email?.split("@")[0] || "";

  const [threads, setThreads] = useState([]);
  const [roomsMeta, setRoomsMeta] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const [activeId, setActiveId] = useState(null);
  const [mobileView, setMobileView] = useState("list");
  const [activeMessages, setActiveMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const [peopleQuery, setPeopleQuery] = useState("");
  const [listFilter, setListFilter] = useState("all");
  const [showKeepsakesOnly, setShowKeepsakesOnly] = useState(false);

  // Create dialogs
  const [directDialogOpen, setDirectDialogOpen] = useState(false);
  const [roomDialogOpen, setRoomDialogOpen] = useState(false);
  const [groupDialogOpen, setGroupDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const handledQueryRef = useRef("");

  const fetchWorkspaceData = useCallback(async () => {
    if (!sessionUserId) return null;
    const [threadsRes, contactsRes, roomsRes] = await Promise.all([
      messagingRequest("/api/messages/threads"),
      messagingRequest("/api/messages/contacts"),
      messagingRequest("/api/messages/rooms"),
    ]);
    const items = Array.isArray(threadsRes?.items) ? threadsRes.items : [];
    const contactSpaces = Array.isArray(contactsRes?.spaces)
      ? contactsRes.spaces
      : [];
    const rooms = Array.isArray(roomsRes?.rooms) ? roomsRes.rooms : [];
    return { items, contactSpaces, rooms };
  }, [sessionUserId]);

  const applyWorkspaceData = useCallback((loaded) => {
    if (!loaded) return;
    setThreads(loaded.items);
    setSpaces(loaded.contactSpaces);
    setRoomsMeta(loaded.rooms);
  }, []);

  const loadWorkspace = useCallback(async () => {
    if (!sessionUserId) {
      setThreads([]);
      setRoomsMeta([]);
      setSpaces([]);
      setLoading(false);
      setError(false);
      return null;
    }

    setLoading(true);
    setError(false);
    try {
      const loaded = await fetchWorkspaceData();
      applyWorkspaceData(loaded);
      return loaded;
    } catch {
      setError(true);
      return null;
    } finally {
      setLoading(false);
    }
  }, [sessionUserId, fetchWorkspaceData, applyWorkspaceData]);

  const loadMessages = useCallback(
    async (threadId, markReadIfUnread = false, unreadHint = 0) => {
      if (!threadId || !sessionUserId) {
        setActiveMessages([]);
        return;
      }
      setMessagesLoading(true);
      try {
        const res = await messagingRequest(
          `/api/messages/threads/${encodeURIComponent(threadId)}`
        );
        const msgs = Array.isArray(res?.messages) ? res.messages : [];
        setActiveMessages(msgs);

        if (markReadIfUnread && unreadHint > 0 && msgs.length > 0) {
          const last = msgs[msgs.length - 1];
          if (last?.id) {
            messagingMutation(
              `/api/messages/threads/${encodeURIComponent(threadId)}/read`,
              "POST",
              { upToId: last.id }
            )
              .then(() => {
                setThreads((curr) =>
                  curr.map((item) =>
                    item.id === threadId ? { ...item, unreadCount: 0 } : item
                  )
                );
                notifyMessageChange();
              })
              .catch(() => {});
          }
        }
      } catch {
        toast.error(t("living.loadError"));
      } finally {
        setMessagesLoading(false);
      }
    },
    [sessionUserId, t]
  );

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    let alive = true;
    Promise.resolve().then(async () => {
      if (!alive) return;
      const loaded = await loadWorkspace();
      if (!alive || !loaded) return;

      const { items, contactSpaces } = loaded;
      const queryKey = `${queryThreadId || ""}|${queryUserId || ""}`;

      if (queryThreadId && handledQueryRef.current !== queryKey) {
        handledQueryRef.current = queryKey;
        const found = items.find((item) => item.id === queryThreadId);
        if (found) {
          setActiveId(found.id);
          setMobileView("chat");
          loadMessages(found.id, true, found.unreadCount || 0);
          return;
        }
      }

      if (queryUserId && handledQueryRef.current !== queryKey) {
        handledQueryRef.current = queryKey;
        const existing = items.find(
          (item) =>
            item.kind === "DIRECT" &&
            (item.participants || []).some((p) => p.userId === queryUserId)
        );
        if (existing) {
          setActiveId(existing.id);
          setMobileView("chat");
          loadMessages(existing.id, true, existing.unreadCount || 0);
          return;
        }
        const hostSpace = contactSpaces.find((sp) =>
          (sp.members || []).some((m) => m.id === queryUserId)
        );
        if (hostSpace) {
          try {
            const created = await messagingMutation(
              "/api/messages/threads",
              "POST",
              {
                spaceId: hostSpace.id,
                kind: "DIRECT",
                memberIds: [queryUserId],
              }
            );
            if (created?.id && alive) {
              await loadWorkspace();
              setActiveId(created.id);
              setMobileView("chat");
              loadMessages(created.id, false, 0);
              return;
            }
          } catch {
            // Fall back to default selection
          }
        }
      }

      if (items.length > 0) {
        const firstDirect =
          items.find((item) => item.kind === "DIRECT") || items[0];
        setActiveId((curr) => curr || firstDirect.id);
      }
    });

    return () => {
      alive = false;
    };
  }, [
    sessionPending,
    sessionUserId,
    queryThreadId,
    queryUserId,
    loadWorkspace,
    loadMessages,
  ]);

  const activeThread = useMemo(
    () => threads.find((item) => item.id === activeId) || null,
    [threads, activeId]
  );

  useEffect(() => {
    if (!activeId || !sessionUserId) return;
    const hint =
      threads.find((item) => item.id === activeId)?.unreadCount || 0;
    Promise.resolve().then(() => {
      loadMessages(activeId, true, hint);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, sessionUserId]);

  const {
    roomThreads,
    groupThreads,
    sidebarThreads,
    activeRoom,
    keepsakeCount,
    shownMessages,
    allContacts,
  } = useMessagingWorkspaceViews({
    threads,
    roomsMeta,
    activeThread,
    activeMessages,
    spaces,
    listFilter,
    peopleQuery,
    sessionUserId,
    showKeepsakesOnly,
  });

  const {
    selectThread, handleStartDirect, handleSendText, handleSendRoomMessage,
    handleSendQuickGesture, toggleKeepsake, saveEditedMessage, deleteMessage,
    toggleThreadFlag, handleCreateRoom, handleCreateGroup,
  } = createMessagingActions({
    threads, activeThread, sessionUserId, spaces, t, loadWorkspace,
    setActiveId, setShowKeepsakesOnly, setMobileView, setDirectDialogOpen,
    setCreating, setActiveMessages, setThreads, setRoomDialogOpen, setGroupDialogOpen,
  });

  const effectiveLoading = Boolean(sessionUserId) && loading;
  const activeName = threadDisplayName(activeThread, sessionUserId, t("title"));

  return {
    sessionUserId,
    sessionUserName,
    threads,
    spaces,
    error,
    effectiveLoading,
    loadWorkspace,
    activeThread,
    activeRoom,
    activeName,
    activeMessages,
    shownMessages,
    keepsakeCount,
    messagesLoading,
    mobileView,
    setMobileView,
    peopleQuery,
    setPeopleQuery,
    listFilter,
    setListFilter,
    showKeepsakesOnly,
    setShowKeepsakesOnly,
    roomThreads,
    groupThreads,
    sidebarThreads,
    allContacts,
    directDialogOpen,
    setDirectDialogOpen,
    roomDialogOpen,
    setRoomDialogOpen,
    groupDialogOpen,
    setGroupDialogOpen,
    creating,
    selectThread,
    handleStartDirect,
    handleSendText,
    handleSendRoomMessage,
    handleSendQuickGesture,
    toggleKeepsake,
    saveEditedMessage,
    deleteMessage,
    toggleThreadFlag,
    handleCreateRoom,
    handleCreateGroup,
  };
}
