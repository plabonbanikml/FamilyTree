"use client";

import { useState } from "react";
import { usePathname, Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { BookHeart, HeartHandshake, House, Menu, MessagesSquare, Network, Newspaper, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { APP_NAVIGATION } from "@/config/navigation";
import { useUnreadMessages } from "@/features/messaging/useUnreadMessages";
import { Brand } from "@/components/shared/Brand";
import { Sidebar } from "@/components/layout/Sidebar";
import { SearchDialog } from "@/components/layout/SearchDialog";
import { ProfileMenu } from "@/components/layout/ProfileMenu";
import { NotificationPanel } from "@/features/notifications/components/NotificationCenter";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const TOPBAR_QUICK_TABS = [
  { key: "home", href: "/dashboard", icon: House },
  { key: "familyTree", href: "/family-tree", icon: Network },
  { key: "socialFeed", href: "/social-feed", icon: Newspaper },
  { key: "familyCare", href: "/family-care", icon: HeartHandshake },
  { key: "memorial", href: "/memorial", icon: BookHeart },
];

export function Topbar({ title, preview = false, collapsed = false, onSidebarToggle }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const t = useTranslations("Shell");
  const nav = useTranslations("AppNav");
  const unreadMessages = useUnreadMessages();
  const current = APP_NAVIGATION.find((item) => item.href === pathname);
  const currentTitle = title || (pathname === "/notifications" ? nav("notifications") : current ? nav(current.key) : nav("home"));

  return (
    <header className={`flex min-h-[var(--topbar-height)] items-center justify-between gap-2 border-b border-border/70 bg-surface/80 px-4 backdrop-blur-md supports-[backdrop-filter]:bg-surface/75 md:px-6 ${preview ? "relative" : "sticky top-0 z-[var(--z-navigation)]"}`}>
      <div className="flex min-w-0 items-center gap-2">
        {!preview && (
          <Button type="button" variant="ghost" size="icon" className="hidden lg:inline-flex" onClick={onSidebarToggle} aria-label={collapsed ? t("expand") : t("collapse")} aria-expanded={!collapsed}>
            {collapsed ? <PanelLeftOpen aria-hidden="true" className="size-5" /> : <PanelLeftClose aria-hidden="true" className="size-5" />}
          </Button>
        )}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button type="button" variant="ghost" size="icon" className={preview ? "lg:hidden" : "hidden md:inline-flex lg:hidden"} aria-label={t("openNavigation")}>
              <Menu aria-hidden="true" className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <SheetHeader className="sr-only">
              <SheetTitle>FamilyTree</SheetTitle>
              <SheetDescription>{t("navigationDescription")}</SheetDescription>
            </SheetHeader>
            <Sidebar onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        {preview ? <span className="truncate text-nav font-medium">{currentTitle}</span> : (
          <>
            <div className="lg:hidden"><Brand /></div>
            <span className="hidden truncate text-nav font-semibold lg:inline">{currentTitle}</span>
          </>
        )}
      </div>
      {!preview && (
        <nav aria-label={t("sidebarNav")} className="hidden items-center gap-1 xl:flex">
          {TOPBAR_QUICK_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.key}
                href={tab.href}
                title={nav(tab.key)}
                aria-label={nav(tab.key)}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-12 w-16 items-center justify-center rounded-xl transition-colors ${
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:bg-secondary-surface hover:text-foreground"
                }`}
              >
                <Icon aria-hidden="true" className="size-5" />
                {active && (
                  <span aria-hidden="true" className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-primary" />
                )}
              </Link>
            );
          })}
        </nav>
      )}
      {preview ? <div className="flex shrink-0 items-center gap-2"><ThemeSwitcher compact /><LanguageSwitcher /></div> : (
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <SearchDialog />
          <Button asChild variant="ghost" size="icon" className="relative hidden lg:inline-flex" aria-label={t("unreadMessages", { count: unreadMessages })}>
            <Link href="/messages">
              <MessagesSquare aria-hidden="true" className="size-5" />
              {unreadMessages > 0 && <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[0.65rem] font-semibold text-primary-foreground">{unreadMessages}</span>}
            </Link>
          </Button>
          <NotificationPanel />
          <ProfileMenu />
        </div>
      )}
    </header>
  );
}
