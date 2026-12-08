"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { NOTIFICATIONS } from "@/mocks/application";

const NotificationContext = createContext(null);
const EMPTY_INBOX = { items: [], unreadCount: 0, attentionCount: 0, hasMore: false };

async function inboxRequest(path, options = {}) {
  const response = await fetch(path, { ...options, credentials: "same-origin", cache: "no-store" });
  if (response.status === 401) return { signedOut: true };
  if (!response.ok) throw new Error("notificationUnavailable");
  return response.json();
}

export function NotificationProvider({ children }) {
  const [mode, setMode] = useState("loading");
  const [inbox, setInbox] = useState(EMPTY_INBOX);
  const [readIds, setReadIds] = useState(() => new Set(NOTIFICATIONS.filter((item) => item.read).map((item) => item.id)));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const signedOutRef = useRef(false);

  const refresh = useCallback(async () => {
    try {
      const result = await inboxRequest("/api/notifications");
      if (result.signedOut) {
        signedOutRef.current = true;
        setMode((current) => current === "real" ? "signedOut" : "demo");
        setInbox(EMPTY_INBOX);
      } else {
        signedOutRef.current = false;
        setInbox(result);
        setMode("real");
      }
      setError("");
    } catch {
      setError("notificationUnavailable");
      setMode((current) => current === "loading" ? "error" : current);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void refresh(), 0);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible" && !signedOutRef.current) void refresh();
    }, 30_000);
    const onFocus = () => {
      if (document.visibilityState === "visible" && !signedOutRef.current) void refresh();
    };
    window.addEventListener("focus", onFocus);
    return () => { window.clearTimeout(initial); window.clearInterval(interval); window.removeEventListener("focus", onFocus); };
  }, [refresh]);

  const demoNotifications = NOTIFICATIONS.map((item) => ({ ...item, read: readIds.has(item.id) }));
  const notifications = mode === "demo" ? demoNotifications : mode === "real"
    ? inbox.items.map((item) => ({ ...item, read: Boolean(item.readAt), important: false })) : [];
  const unreadCount = mode === "demo" ? notifications.filter((item) => !item.read).length : mode === "real" ? inbox.unreadCount : 0;
  const attentionCount = mode === "demo" ? notifications.filter((item) => item.important && item.needsAction).length : mode === "real" ? inbox.attentionCount : 0;

  async function markAsRead(id) {
    if (mode === "demo") { setReadIds((current) => new Set([...current, id])); return; }
    if (mode !== "real" || busy) return;
    setBusy(true); setError("");
    try {
      const result = await inboxRequest(`/api/notifications/${encodeURIComponent(id)}`, { method: "PATCH" });
      if (result.signedOut) { setMode("signedOut"); return; }
      await refresh();
    } catch { setError("notificationUpdateFailed"); }
    finally { setBusy(false); }
  }

  async function markAllAsRead() {
    if (mode === "demo") { setReadIds(new Set(NOTIFICATIONS.map((item) => item.id))); return; }
    if (mode !== "real" || busy) return;
    setBusy(true); setError("");
    try {
      const result = await inboxRequest("/api/notifications/read-all", { method: "POST" });
      if (result.signedOut) { setMode("signedOut"); return; }
      await refresh();
    } catch { setError("notificationUpdateFailed"); }
    finally { setBusy(false); }
  }

  async function loadMore() {
    if (mode !== "real" || !inbox.hasMore || loadingMore) return;
    setLoadingMore(true); setError("");
    try {
      const result = await inboxRequest(`/api/notifications?offset=${inbox.items.length}`);
      if (result.signedOut) { setMode("signedOut"); return; }
      setInbox((current) => ({ ...result,
        items: [...current.items, ...result.items.filter((item) => !current.items.some((existing) => existing.id === item.id))],
      }));
    } catch { setError("notificationUnavailable"); }
    finally { setLoadingMore(false); }
  }

  return <NotificationContext.Provider value={{ mode, notifications, unreadCount, attentionCount,
    hasMore: mode === "real" && inbox.hasMore, loadingMore, busy, error, refresh, loadMore, markAsRead, markAllAsRead }}>
    {children}
  </NotificationContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error("NotificationProvider is required");
  return context;
}

export function useOptionalNotifications() {
  return useContext(NotificationContext);
}
