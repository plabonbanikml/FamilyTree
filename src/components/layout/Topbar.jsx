"use client";

import { useEffect, useState } from "react";
import { usePathname, Link } from "@/i18n/navigation";
import { useFormatter, useTranslations } from "next-intl";
import {
  BookHeart,
  HeartHandshake,
  House,
  Menu,
  MessagesSquare,
  Network,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  QrCode,
} from "lucide-react";
import { APP_NAVIGATION } from "@/config/navigation";
import { useUnreadMessages } from "@/features/messaging/client";
import { Brand } from "@/components/shared/Brand";
import { Sidebar } from "@/components/layout/Sidebar";
import { SearchDialog } from "@/components/layout/SearchDialog";
import { ProfileMenu } from "@/components/layout/ProfileMenu";
import { NotificationPanel } from "@/features/notifications/workspace";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const TOPBAR_QUICK_TABS = [
  { key: "home", href: "/dashboard", icon: House },
  { key: "familyTree", href: "/family-tree", icon: Network },
  { key: "socialFeed", href: "/social-feed", icon: Newspaper },
  { key: "familyCare", href: "/family-care", icon: HeartHandshake },
  { key: "memorial", href: "/memorial", icon: BookHeart },
];

export function Topbar({ title, preview = false, collapsed = false, onSidebarToggle }) {
  const [open, setOpen] = useState(false);
  const [comfortMode, setComfortMode] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem("familytree:comfort") === "large";
    } catch {
      return false;
    }
  });
  const pathname = usePathname();
  const t = useTranslations("Shell");
  const nav = useTranslations("AppNav");
  const msg = useTranslations("Messaging");
  const format = useFormatter();
  const unreadMessages = useUnreadMessages();
  const current = APP_NAVIGATION.find((item) => item.href === pathname);
  const EXTRA_ROUTE_KEYS = {
    "/notifications": nav("notifications"),
    "/profile": nav("profile"),
    "/privacy-security": nav("privacySecurity"),
    "/rooms": msg("living.directory.roomsTitle"),
    "/groups": msg("living.directory.groupsTitle"),
  };
  const currentTitle =
    title ||
    EXTRA_ROUTE_KEYS[pathname] ||
    (current ? nav(current.key) : nav("home"));

  useEffect(() => {
    document.documentElement.dataset.comfort = comfortMode ? "large" : "normal";
    try {
      window.localStorage.setItem("familytree:comfort", comfortMode ? "large" : "normal");
    } catch {
      // ignore storage errors
    }
  }, [comfortMode]);

  return (
    <header
      data-app-topbar="true"
      className={`flex min-h-[var(--topbar-height)] items-center justify-between gap-2 border-b border-border/70 bg-surface/85 px-4 backdrop-blur-md supports-[backdrop-filter]:bg-surface/80 md:px-6 ${preview ? "relative" : "sticky top-0 z-[var(--z-navigation)]"}`}
    >
      <div className="flex min-w-0 items-center gap-2">
        {!preview && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden lg:inline-flex"
            onClick={onSidebarToggle}
            aria-label={collapsed ? t("expand") : t("collapse")}
            aria-expanded={!collapsed}
          >
            {collapsed ? (
              <PanelLeftOpen aria-hidden="true" className="size-5" />
            ) : (
              <PanelLeftClose aria-hidden="true" className="size-5" />
            )}
          </Button>
        )}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={preview ? "lg:hidden" : "hidden md:inline-flex lg:hidden"}
              aria-label={t("openNavigation")}
            >
              <Menu aria-hidden="true" className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <SheetHeader className="sr-only">
              <SheetTitle>FamilyTree</SheetTitle>
              <SheetDescription>{t("navigationDescription")}</SheetDescription>
            </SheetHeader>
            <Sidebar onNavigate={() => setOpen(false)} unreadMessages={unreadMessages} />
          </SheetContent>
        </Sheet>
        {preview ? (
          <span className="truncate text-nav font-medium">{currentTitle}</span>
        ) : (
          <>
            <div className="lg:hidden">
              <Brand />
            </div>
            <span className="hidden truncate text-nav font-semibold lg:inline">
              {currentTitle}
            </span>
          </>
        )}
      </div>

      {/* Centered App Icon Dock (shown on wide desktop so title never truncates) */}
      {!preview && (
        <nav aria-label={t("sidebarNav")} className="hidden items-center gap-1 2xl:flex">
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
                className={`relative flex h-12 w-15 items-center justify-center rounded-xl transition-colors ${
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:bg-secondary-surface hover:text-foreground"
                }`}
              >
                <Icon aria-hidden="true" className="size-5" />
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-primary"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      )}

      {preview ? (
        <div className="flex shrink-0 items-center gap-2">
          <ThemeSwitcher compact />
          <LanguageSwitcher />
        </div>
      ) : (
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <SearchDialog />

          {/* Quick Create '+' App Button */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="size-9 rounded-full bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground"
                aria-label={t("quickCreate.label")}
                title={t("quickCreate.label")}
              >
                <Plus aria-hidden="true" className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>{t("quickCreate.label")}</DropdownMenuLabel>
              <DropdownMenuItem asChild>
                <Link href="/social-feed" className="flex items-center gap-2">
                  <Newspaper aria-hidden="true" className="size-4 text-sky-600" />
                  {t("quickCreate.sharePost")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/family-care" className="flex items-center gap-2">
                  <HeartHandshake aria-hidden="true" className="size-4 text-teal-600" />
                  {t("quickCreate.addCare")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/memorial" className="flex items-center gap-2">
                  <BookHeart aria-hidden="true" className="size-4 text-fuchsia-600" />
                  {t("quickCreate.addMemory")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/emergency-bridge" className="flex items-center gap-2">
                  <QrCode aria-hidden="true" className="size-4 text-rose-600" />
                  {t("quickCreate.openQr")}
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* A / A+ Comfort Reading Mode Toggle */}
          <Button
            type="button"
            variant={comfortMode ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setComfortMode((v) => !v)}
            aria-pressed={comfortMode}
            title={t("comfortMode")}
            aria-label={t("comfortMode")}
            className={`hidden h-9 rounded-lg px-2 text-timestamp font-bold md:inline-flex ${
              comfortMode ? "bg-primary-soft text-primary" : "text-muted-foreground"
            }`}
          >
            {comfortMode ? "A+" : "A"}
          </Button>

          {/* Quick 1-Click Theme & Language Switchers */}
          <div className="hidden items-center gap-1 lg:flex">
            <ThemeSwitcher compact />
            <LanguageSwitcher />
          </div>

          <Button
            asChild
            variant="ghost"
            size="icon"
            className="relative hidden lg:inline-flex"
            aria-label={t("unreadMessages", {
              count: format.number(unreadMessages),
            })}
          >
            <Link href="/messages">
              <MessagesSquare aria-hidden="true" className="size-5" />
              {unreadMessages > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[0.65rem] font-semibold text-primary-foreground"
                >
                  {format.number(unreadMessages)}
                </span>
              )}
            </Link>
          </Button>
          <NotificationPanel />
          <ProfileMenu />
        </div>
      )}
    </header>
  );
}
