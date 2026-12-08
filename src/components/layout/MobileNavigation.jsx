"use client";

import { usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { MoreHorizontal } from "lucide-react";
import { APP_NAVIGATION, MOBILE_NAVIGATION } from "@/config/navigation";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function MobileNavigation({ preview = false, emergencyAttention = false }) {
  const pathname = usePathname();
  const t = useTranslations("AppNav");
  const shell = useTranslations("Shell");
  const mobilePaths = new Set(MOBILE_NAVIGATION.map((item) => item.href));

  return (
    <nav aria-label={shell("mobileNav")} className={cn(
      "mobile-navigation flex items-start justify-around gap-1 border-t bg-surface px-1 pt-2 md:hidden",
      preview ? "sticky bottom-0" : "fixed inset-x-0 bottom-0 z-[var(--z-navigation)]",
    )}>
      {MOBILE_NAVIGATION.map(({ key, href, icon: Icon }) => (
        <Link key={key} href={href} aria-current={pathname === href ? "page" : undefined}
          className={cn("relative flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-center transition-colors",
            pathname === href ? "bg-primary-soft font-semibold text-primary" : "text-muted-foreground hover:text-foreground")}>
          <Icon aria-hidden="true" className="size-5" />
          <span className="text-timestamp">{t(key)}</span>
          {key === "emergencyShort" && emergencyAttention && <span aria-hidden="true" className="absolute right-2 top-1 size-2 animate-pulse rounded-full bg-emergency" />}
        </Link>
      ))}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" className="h-auto min-h-11 min-w-0 flex-1 flex-col gap-1 px-1 py-0" aria-label={shell("more")}>
            <MoreHorizontal aria-hidden="true" className="size-5" />
            <span className="text-timestamp font-normal">{shell("more")}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end" className="max-h-[70svh] overflow-y-auto">
          <DropdownMenuLabel>{shell("moreDescription")}</DropdownMenuLabel>
          {APP_NAVIGATION.filter((item) => !mobilePaths.has(item.href)).concat({ key: "notifications", href: "/notifications" }).map((item) => (
            <DropdownMenuItem key={item.href} asChild><Link href={item.href}>{t(item.key)}</Link></DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}
