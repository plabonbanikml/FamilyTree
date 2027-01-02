"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { authClient } from "@/features/auth/authClient";

const NotificationContext = createContext(null);
const EMPTY_INBOX = {
  items: [],
  unreadCount: 0,
  attentionCount: 0,
  hasMore: false,
};

async function inboxRequest(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    credentials: "same-origin",
    cache: "no-store",
  });
  if (response.status === 401) return { signedOut: true };
  if (!response.ok) throw new Error("notificationUnavailable");
  return response.json();
}

export function NotificationProvider({ children }) {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [mode, setMode] = useState("loading");
  const [inbox, setInbox] = useState(EMPTY_INBOX);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const signedOutRef = useRef(false);
  const inFlightReadIdsRef = useRef(new Set());

  const refresh = useCallback(async () => {
    try {
      const result = await inboxRequest("/api/notifications");
      if (result.signedOut) {
        signedOutRef.current = true;
        setMode("signedOut");
        setInbox(EMPTY_INBOX);
      } else {
        signedOutRef.current = false;
        setInbox(result);
        setMode("real");
      }
      setError("");
    } catch {
      setError("notificationUnavailable");
      setMode((current) => (current === "loading" ? "error" : current));
    }
  }, []);

  useEffect(() => {
    if (sessionPending) {
      queueMicrotask(() => setMode("loading"));
      return undefined;
    }
    if (!session?.user?.id) {
      signedOutRef.current = true;
      queueMicrotask(() => {
        setMode("signedOut");
        setInbox(EMPTY_INBOX);
      });
      return undefined;
    }
    signedOutRef.current = false;
    const initial = window.setTimeout(() => void refresh(), 0);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible" && !signedOutRef.current) {
        void refresh();
      }
    }, 30_000);
    const onFocus = () => {
      if (document.visibilityState === "visible" && !signedOutRef.current) {
        void refresh();
      }
    };
    const onRefreshEvent = () => {
      if (!signedOutRef.current) {
        void refresh();
      }
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("familytree:notifications-refresh", onRefreshEvent);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("familytree:notifications-refresh", onRefreshEvent);
    };
  }, [refresh, sessionPending, session?.user?.id]);

  const notifications =
    mode === "real"
      ? (inbox.items || []).map((item) => ({
          ...item,
          read: Boolean(item.readAt),
          important: false,
        }))
      : [];
  const unreadCount = mode === "real" ? Number(inbox.unreadCount || 0) : 0;
  const attentionCount =
    mode === "real" ? Number(inbox.attentionCount || 0) : 0;

  async function markAsRead(id) {
    if (mode !== "real" || inFlightReadIdsRef.current.has(id)) return;
    const target = (inbox.items || []).find((item) => item.id === id);
    const wasUnread = Boolean(target && !target.readAt);
    const previousReadAt = target?.readAt || null;
    const nowIso = new Date().toISOString();
    inFlightReadIdsRef.current.add(id);
    setInbox((current) => ({
      ...current,
      unreadCount: wasUnread
        ? Math.max(0, Number(current.unreadCount || 0) - 1)
        : Number(current.unreadCount || 0),
      items: (current.items || []).map((item) =>
        item.id === id && !item.readAt ? { ...item, readAt: nowIso } : item
      ),
    }));
    setError("");
    try {
      const result = await inboxRequest(
        `/api/notifications/${encodeURIComponent(id)}`,
        { method: "PATCH" }
      );
      if (result.signedOut) {
        setMode("signedOut");
        return;
      }
      void refresh();
    } catch {
      setInbox((current) => ({
        ...current,
        unreadCount: wasUnread
          ? Number(current.unreadCount || 0) + 1
          : Number(current.unreadCount || 0),
        items: (current.items || []).map((item) =>
          item.id === id ? { ...item, readAt: previousReadAt } : item
        ),
      }));
      setError("notificationUpdateFailed");
    } finally {
      inFlightReadIdsRef.current.delete(id);
    }
  }

  async function markAllAsRead() {
    if (mode !== "real" || busy) return;
    const snapshot = inbox;
    const nowIso = new Date().toISOString();
    setInbox((current) => ({
      ...current,
      unreadCount: 0,
      items: (current.items || []).map((item) =>
        item.readAt ? item : { ...item, readAt: nowIso }
      ),
    }));
    setBusy(true);
    setError("");
    try {
      const result = await inboxRequest("/api/notifications/read-all", {
        method: "POST",
      });
      if (result.signedOut) {
        setMode("signedOut");
        return;
      }
      void refresh();
    } catch {
      setInbox(snapshot);
      setError("notificationUpdateFailed");
    } finally {
      setBusy(false);
    }
  }

  async function loadMore() {
    if (mode !== "real" || !inbox.hasMore || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const result = await inboxRequest(
        `/api/notifications?offset=${inbox.items.length}`
      );
      if (result.signedOut) {
        setMode("signedOut");
        return;
      }
      setInbox((current) => ({
        ...result,
        items: [
          ...current.items,
          ...result.items.filter(
            (item) => !current.items.some((existing) => existing.id === item.id)
          ),
        ],
      }));
    } catch {
      setError("notificationUnavailable");
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <NotificationContext.Provider
      value={{
        mode,
        notifications,
        unreadCount,
        attentionCount,
        hasMore: mode === "real" && Boolean(inbox.hasMore),
        loadingMore,
        busy,
        error,
        refresh,
        loadMore,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error("NotificationProvider is required");
  return context;
}

export function useOptionalNotifications() {
  return useContext(NotificationContext);
}
