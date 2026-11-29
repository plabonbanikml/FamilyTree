"use client";

import { createContext, useContext, useState } from "react";
import { NOTIFICATIONS } from "@/mocks/application";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [readIds, setReadIds] = useState(
    () => new Set(NOTIFICATIONS.filter((item) => item.read).map((item) => item.id)),
  );
  const notifications = NOTIFICATIONS.map((item) => ({
    ...item,
    read: readIds.has(item.id),
  }));
  const unreadCount = notifications.filter((item) => !item.read).length;
  const attentionCount = notifications.filter((item) => item.important && item.needsAction).length;

  function markAsRead(id) {
    setReadIds((current) => new Set([...current, id]));
  }

  function markAllAsRead() {
    setReadIds(new Set(NOTIFICATIONS.map((item) => item.id)));
  }

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, attentionCount, markAsRead, markAllAsRead }}>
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
