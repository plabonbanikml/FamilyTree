"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { UserRound, Settings, Shield, LogOut, Sun, Languages } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { navigateToLocale } from "@/i18n/changeLocale";
import { useDemoUser } from "@/features/auth/hooks/useDemoUser";
import { authClient } from "@/features/auth/authClient";
import { subscribeToProfileUpdates } from "@/features/profile/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator,
  DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const subscribe = () => () => {};

export function ProfileMenu() {
  const t = useTranslations("Shell");
  const nav = useTranslations("AppNav");
  const themeText = useTranslations("Theme");
  const languageText = useTranslations("Language");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const { user } = useDemoUser();
  const { data: session } = authClient.useSession();
  const [updatedName, setUpdatedName] = useState(null);
  useEffect(() => subscribeToProfileUpdates((event) => setUpdatedName(event.detail)), []);
  if (!user && !session?.user) return null;
  const realUser = session?.user?.emailVerified ? session.user : null;
  const name = (realUser && updatedName?.id === realUser.id ? updatedName.name : realUser?.name) || `${user?.firstName || "Demo"} ${user?.lastName || "User"}`;
  const secondary = realUser?.email || user?.uid;
  const initials = name.trim().split(/\s+/).map((part) => Array.from(part)[0]).slice(0, 2).join("");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label={t("profileMenu")}>
          <Avatar className="size-9"><AvatarFallback className="bg-primary-soft text-caption font-semibold text-primary">{initials}</AvatarFallback></Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>
          <span className="block text-nav font-semibold" lang={/[\u0980-\u09ff]/.test(name) ? "bn" : "en"}>{name}</span>
          <span className="block text-caption font-normal text-muted-foreground" lang="en">{secondary}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/profile"><UserRound aria-hidden="true" className="size-4" />{t("myProfile")}</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/settings"><Settings aria-hidden="true" className="size-4" />{t("accountSettings")}</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/privacy-security"><Shield aria-hidden="true" className="size-4" />{t("privacySecurity")}</Link></DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger><Sun aria-hidden="true" className="size-4" />{themeText("appearance")}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={mounted ? theme : "system"} onValueChange={setTheme}>
              {["light", "dark", "system"].map((value) => <DropdownMenuRadioItem key={value} value={value}>{themeText(value)}</DropdownMenuRadioItem>)}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger><Languages aria-hidden="true" className="size-4" />{languageText("label")}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={locale} onValueChange={(nextLocale) => {
              if (nextLocale !== locale) navigateToLocale(nextLocale, pathname);
            }}>
              <DropdownMenuRadioItem value="en" lang="en">English</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="bn" lang="bn">বাংলা</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        {realUser ? <DropdownMenuItem onSelect={async () => { const result = await authClient.signOut(); if (!result.error) { router.push("/login"); router.refresh(); } }}><LogOut aria-hidden="true" className="size-4" />{t("logout")}</DropdownMenuItem> : <DropdownMenuItem asChild><Link href="/login"><LogOut aria-hidden="true" className="size-4" />{t("logout")}</Link></DropdownMenuItem>}
        {!realUser && <p className="px-2 py-2 text-timestamp text-muted-foreground">{t("logoutNote")}</p>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
