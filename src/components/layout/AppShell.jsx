"use client";

import { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { MobileNavigation } from "@/components/layout/MobileNavigation";
import { useOptionalNotifications } from "@/features/notifications/context/NotificationContext";
import { useUnreadMessages } from "@/features/messaging/useUnreadMessages";
import { cn } from "@/lib/utils";

export function AppShell({ children, title, fullWidth = false, preview = false }) {
  const [collapsed, setCollapsed] = useState(false);
  const notificationState = useOptionalNotifications();
  const unreadMessages = useUnreadMessages();
  const emergencyAttention = Boolean(notificationState?.notifications.some((item) => item.id === "emergency" && item.needsAction));

  return (
    <div data-testid="app-shell" className={cn("app-shell", preview && "app-shell-preview overflow-clip rounded-lg border")}
      style={{ "--sidebar-current-width": collapsed ? "var(--sidebar-collapsed-width)" : "var(--sidebar-width)" }}>
      <aside className={cn("app-sidebar hidden border-r border-border/90 lg:block", !preview && "sticky top-0 h-svh overflow-y-auto")}>
        <Sidebar collapsed={collapsed} onToggle={preview ? () => setCollapsed(!collapsed) : undefined} emergencyAttention={emergencyAttention} unreadMessages={unreadMessages} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={title} preview={preview} collapsed={collapsed} onSidebarToggle={() => setCollapsed(!collapsed)} />
        <div className={cn("app-content mx-auto w-full", !fullWidth && "max-w-[var(--content-max-width)]", !preview && "pb-24 md:pb-6 lg:pb-8")}>
          {children}
        </div>
        <MobileNavigation preview={preview} emergencyAttention={emergencyAttention} />
      </div>
    </div>
  );
}
