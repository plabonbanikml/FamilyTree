"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/features/auth/authClient";

// Public client interface for the application shell's message shortcut.
export function useUnreadMessages() {
  const [count, setCount] = useState(0);
  const { data: session, isPending: sessionPending } = authClient.useSession();
  useEffect(() => {
    if (sessionPending || !session?.user?.id) {
      queueMicrotask(() => setCount(0));
      return undefined;
    }
    let live = true;
    let unauthenticated = false;
    async function refresh() {
      try {
        const response = await fetch("/api/messages/threads", { credentials: "same-origin", cache: "no-store" });
        if (!live) return;
        if (response.status === 401) { unauthenticated = true; setCount(0); return; }
        if (!response.ok) { setCount(0); return; }
        unauthenticated = false;
        const result = await response.json();
        if (live) setCount(result.items.reduce((total, item) => total + item.unreadCount, 0));
      } catch { if (live) setCount(0); }
    }
    void refresh();
    const timer = window.setInterval(() => { if (document.visibilityState === "visible" && !unauthenticated) void refresh(); }, 30000);
    window.addEventListener("familytree:messages-changed", refresh);
    return () => { live = false; window.clearInterval(timer); window.removeEventListener("familytree:messages-changed", refresh); };
  }, [sessionPending, session?.user?.id]);
  return count;
}
