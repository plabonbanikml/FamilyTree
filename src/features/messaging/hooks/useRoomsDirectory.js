"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/features/auth/authClient";
import {
  messagingMutation,
  messagingRequest,
  notifyMessageChange,
} from "@/features/messaging/client";

export function useRoomsDirectory() {
  const t = useTranslations("Messaging");
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;
  const sessionUserName =
    session?.user?.name || session?.user?.email?.split("@")[0] || "";

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [roomMessages, setRoomMessages] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const reqRef = useRef(0);

  const loadRooms = useCallback(async () => {
    const reqId = ++reqRef.current;
    if (!sessionUserId) {
      setRooms([]);
      setLoading(false);
      setError(false);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const res = await messagingRequest("/api/messages/rooms");
      if (reqId !== reqRef.current) return;
      setRooms(Array.isArray(res?.rooms) ? res.rooms : []);
    } catch {
      if (reqId === reqRef.current) setError(true);
    } finally {
      if (reqId === reqRef.current) setLoading(false);
    }
  }, [sessionUserId]);

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    Promise.resolve().then(() => loadRooms());
    return () => {
      reqRef.current += 1;
    };
  }, [sessionPending, sessionUserId, loadRooms]);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId) || null,
    [rooms, activeRoomId]
  );

  useEffect(() => {
    if (!activeRoomId || !sessionUserId) return;
    let alive = true;
    messagingRequest(
      `/api/messages/threads/${encodeURIComponent(activeRoomId)}`
    )
      .then((res) => {
        if (alive) {
          setRoomMessages(Array.isArray(res?.messages) ? res.messages : []);
        }
      })
      .catch(() => {
        if (alive) setRoomMessages([]);
      });
    return () => {
      alive = false;
    };
  }, [activeRoomId, sessionUserId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rooms.filter((r) => {
      const normalizedMode = r.roomMode === "cinema" ? "video" : r.roomMode;
      if (filter !== "all" && normalizedMode !== filter) return false;
      if (!q) return true;
      return `${r.title || ""}`.toLowerCase().includes(q);
    });
  }, [rooms, filter, query]);

  async function handleCreate({ name, mode, mediaUrl }) {
    if (!name?.trim()) return false;
    setCreating(true);
    try {
      const res = await messagingMutation("/api/messages/rooms", "POST", {
        title: name.trim(),
        roomMode: mode,
        roomMediaUrl: mediaUrl || null,
      });
      setCreateOpen(false);
      await loadRooms();
      if (res?.room?.id) setActiveRoomId(res.room.id);
      toast.success(t("living.rooms.createdToast"));
      return true;
    } catch {
      toast.error(t("living.actionError"));
      return false;
    } finally {
      setCreating(false);
    }
  }

  async function handleRoomMessage(body) {
    if (!activeRoom || !body.trim()) return;
    try {
      const created = await messagingMutation(
        `/api/messages/threads/${encodeURIComponent(activeRoom.id)}/messages`,
        "POST",
        { kind: "text", body: body.trim() }
      );
      if (created) {
        setRoomMessages((curr) => [...curr, created]);
        notifyMessageChange();
      }
    } catch {
      toast.error(t("living.actionError"));
    }
  }

  function closeActiveRoom() {
    setActiveRoomId(null);
    setRoomMessages([]);
  }

  const effectiveLoading = Boolean(sessionUserId) && loading;

  return {
    sessionUserId,
    sessionUserName,
    rooms,
    filtered,
    effectiveLoading,
    error,
    loadRooms,
    filter,
    setFilter,
    query,
    setQuery,
    activeRoom,
    setActiveRoomId,
    roomMessages,
    closeActiveRoom,
    createOpen,
    setCreateOpen,
    creating,
    handleCreate,
    handleRoomMessage,
  };
}
