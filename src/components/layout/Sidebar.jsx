"use client";

import { usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { APP_NAVIGATION_GROUPS, SETTINGS_NAVIGATION } from "@/config/navigation";
import { Brand } from "@/components/shared/Brand";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export function Sidebar({ collapsed = false, onToggle, onNavigate, emergencyAttention = false, className }) {
  const pathname = usePathname();
  const t = useTranslations("AppNav");
  const shell = useTranslations("Shell");

  function navItem(item) {
    const Icon = item.icon;
    const active = pathname === item.href;
    const content = (
      <LinkItem href={item.href} onNavigate={onNavigate} active={active} collapsed={collapsed} label={t(item.key)}>
        <Icon aria-hidden="true" className="size-5 shrink-0" />
        {!collapsed && <span className="min-w-0 flex-1 text-left">{t(item.key)}</span>}
        {item.key === "emergency" && emergencyAttention && <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-emergency" />}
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
    <div className={cn("flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground", className)}>
      <div className={cn("flex min-h-[var(--topbar-height)] items-center border-b border-sidebar-border px-4", collapsed && "justify-center px-2")}>
        <Brand compact={collapsed} />
      </div>
      <nav aria-label={shell("sidebarNav")} className="min-h-0 flex-1 space-y-5 overflow-y-auto p-3">
        {APP_NAVIGATION_GROUPS.map((group) => (
          <div key={group.key} className="space-y-1">
            {!collapsed && <p className="px-3 pb-1 pt-2 text-timestamp font-semibold text-muted-foreground">{t(group.key)}</p>}
            {group.items.map(navItem)}
          </div>
        ))}
      </nav>
      <div className="border-t p-3">
        {navItem(SETTINGS_NAVIGATION)}
        {onToggle && (
          <Button type="button" variant="ghost" className="mt-2 w-full" onClick={onToggle} aria-label={collapsed ? shell("expand") : shell("collapse")} aria-expanded={!collapsed}>
            {collapsed ? <PanelLeftOpen aria-hidden="true" className="size-5" /> : <><PanelLeftClose aria-hidden="true" className="size-5" /><span>{shell("collapse")}</span></>}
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
        "flex min-h-11 w-full items-center gap-3 rounded-md border-l-2 px-3 text-nav font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-ring",
        active ? "border-primary bg-sidebar-accent text-sidebar-accent-foreground" : "border-transparent",
        collapsed && "justify-center gap-1 px-1",
      )}>
      {children}
    </Link>
  );
}
