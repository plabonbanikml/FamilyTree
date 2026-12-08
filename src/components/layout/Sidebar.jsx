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
    <div className={cn("flex h-full min-h-0 flex-col bg-sidebar/90 text-sidebar-foreground backdrop-blur-md", className)}>
      <div className={cn("flex min-h-[var(--topbar-height)] items-center border-b border-sidebar-border/70 px-4", collapsed && "justify-center px-2")}>
        <Brand compact={collapsed} />
      </div>
      <nav aria-label={shell("sidebarNav")} className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-3 py-3.5">
        {APP_NAVIGATION_GROUPS.map((group) => (
          <div key={group.key} className="space-y-0.5">
            {!collapsed && <p className="px-3 pb-1 pt-1.5 text-[0.7rem] font-semibold tracking-wider text-muted-foreground/80">{t(group.key)}</p>}
            {group.items.map(navItem)}
          </div>
        ))}
      </nav>
      <div className="border-t border-sidebar-border/70 p-3">
        {navItem(SETTINGS_NAVIGATION)}
        {onToggle && (
          <Button type="button" variant="ghost" className="mt-2 w-full rounded-xl" onClick={onToggle} aria-label={collapsed ? shell("expand") : shell("collapse")} aria-expanded={!collapsed}>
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
        "relative flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-nav font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-ring",
        active
          ? "bg-primary-soft/90 font-semibold text-primary shadow-xs ring-1 ring-primary/15"
          : "text-sidebar-foreground/85 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
        collapsed && "justify-center gap-1 px-1",
      )}>
      {active && !collapsed && (
        <span aria-hidden="true" className="absolute left-1.5 h-5 w-1 rounded-full bg-primary" />
      )}
      {children}
    </Link>
  );
}
