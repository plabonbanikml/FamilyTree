"use client";

import { useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { UserRound, Settings, Shield, LogOut, Sun, Languages } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { navigateToLocale } from "@/i18n/changeLocale";
import { useDemoUser } from "@/features/auth/hooks/useDemoUser";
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
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const { user } = useDemoUser();
  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label={t("profileMenu")}>
          <Avatar className="size-9"><AvatarFallback className="bg-primary-soft text-caption font-semibold text-primary">DU</AvatarFallback></Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>
          <span className="block text-nav font-semibold" lang="en">{user.firstName} {user.lastName}</span>
          <span className="block text-caption font-normal text-muted-foreground" lang="en">{user.uid}</span>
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
        <DropdownMenuItem asChild><Link href="/login"><LogOut aria-hidden="true" className="size-4" />{t("logout")}</Link></DropdownMenuItem>
        <p className="px-2 py-2 text-timestamp text-muted-foreground">{t("logoutNote")}</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
