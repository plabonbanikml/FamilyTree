"use client";

import { usePathname } from "@/i18n/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { APP_NAVIGATION_GROUPS, SETTINGS_NAVIGATION } from "@/config/navigation";
import { Brand } from "@/components/shared/Brand";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ICON_STYLES = {
  home: "bg-primary-soft text-primary",
  familyTree: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  socialFeed: "bg-sky-500/12 text-sky-700 dark:text-sky-400",
  friends: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-400",
  messages: "bg-violet-500/12 text-violet-700 dark:text-violet-400",
  events: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  emergency: "bg-red-500/12 text-red-600 dark:text-red-400",
  emergencyBridge: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
  familyCare: "bg-teal-500/12 text-teal-700 dark:text-teal-400",
  deathVault: "bg-amber-700/12 text-amber-800 dark:text-amber-300",
  beneficiaryAccess: "bg-emerald-600/12 text-emerald-700 dark:text-emerald-400",
  memorial: "bg-fuchsia-500/12 text-fuchsia-700 dark:text-fuchsia-400",
  settings: "bg-muted text-muted-foreground",
};

export function Sidebar({ collapsed = false, onToggle, onNavigate, emergencyAttention = false, unreadMessages = 0, className }) {
  const pathname = usePathname();
  const t = useTranslations("AppNav");
  const shell = useTranslations("Shell");
  const format = useFormatter();

  function navItem(item) {
    const Icon = item.icon;
    const active = pathname === item.href;
    const iconTone = NAV_ICON_STYLES[item.key] || "bg-muted text-muted-foreground";
    const content = (
      <LinkItem href={item.href} onNavigate={onNavigate} active={active} collapsed={collapsed} label={t(item.key)}>
        <span className={cn("flex size-7.5 shrink-0 items-center justify-center rounded-lg transition-transform duration-150", active ? "bg-primary text-primary-foreground shadow-xs" : iconTone)}>
          <Icon aria-hidden="true" className="size-4" />
        </span>
        {!collapsed && <span className="min-w-0 flex-1 text-left">{t(item.key)}</span>}
        {item.key === "messages" && unreadMessages > 0 && !collapsed && (
          <span className="flex min-h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[0.68rem] font-semibold text-primary-foreground">
            {format.number(unreadMessages)}
          </span>
        )}
        {item.key === "emergency" && emergencyAttention && <span aria-hidden="true" className="size-2 shrink-0 animate-pulse rounded-full bg-emergency" />}
      </LinkItem>
    );
    return collapsed ? (
      <Tooltip key={item.key}>
        <TooltipTrigger asChild>{content}</TooltipTrigger>
        <TooltipContent side="right">{t(item.key)}</TooltipContent>
      </Tooltip>
    ) : <div key={item.key}>{content}</div>;
  }

  return (
    <div className={cn("flex h-full min-h-0 flex-col bg-surface text-sidebar-foreground", className)}>
      <div className={cn("flex min-h-[var(--topbar-height)] items-center border-b border-border/80 px-4", collapsed && "justify-center px-2")}>
        <Brand compact={collapsed} />
      </div>
      <nav aria-label={shell("sidebarNav")} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-2.5">
        {APP_NAVIGATION_GROUPS.map((group) => (
          <div key={group.key} className="space-y-0.5">
            {!collapsed && <p className="px-2.5 pb-1 pt-1 text-[0.68rem] font-medium tracking-[0.08em] text-muted-foreground/70">{t(group.key)}</p>}
            {group.items.map(navItem)}
          </div>
        ))}
      </nav>
      <div className="border-t border-border/60 p-3">
        {navItem(SETTINGS_NAVIGATION)}
        {onToggle && (
          <Button type="button" variant="ghost" className="mt-1.5 w-full rounded-lg" onClick={onToggle} aria-label={collapsed ? shell("expand") : shell("collapse")} aria-expanded={!collapsed}>
            {collapsed ? <PanelLeftOpen aria-hidden="true" className="size-4" /> : <><PanelLeftClose aria-hidden="true" className="size-4" /><span>{shell("collapse")}</span></>}
          </Button>
        )}
      </div>
    </div>
  );
}

import { Link } from "@/i18n/navigation";

function LinkItem({ href, onNavigate, active, collapsed, label, children }) {
  return (
    <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} aria-label={collapsed ? label : undefined}
      className={cn(
        "flex min-h-9.5 w-full items-center gap-2.5 rounded-lg px-2.5 text-nav transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ring",
        active
          ? "bg-primary-soft/85 font-semibold text-primary"
          : "font-medium text-sidebar-foreground/80 hover:bg-muted/70 hover:text-foreground",
        collapsed && "justify-center gap-1 px-1",
      )}>
      {children}
    </Link>
  );
}
