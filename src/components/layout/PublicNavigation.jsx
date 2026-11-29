"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Menu } from "lucide-react";
import { PUBLIC_NAVIGATION } from "@/config/navigation";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

const navLinkClass =
  "inline-flex min-h-11 items-center rounded-md px-3 text-nav font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground";

export function PublicNavigation() {
  const [open, setOpen] = useState(false);
  const t = useTranslations("Navigation");
  const common = useTranslations("Common");

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <nav aria-label={t("public")} className="hidden items-center gap-1 lg:flex">
        {PUBLIC_NAVIGATION.map(({ key, href }) => (
          <Link key={href} href={href} className={navLinkClass}>
            {t(key)}
          </Link>
        ))}
      </nav>
      <div className="hidden items-center gap-2 sm:flex">
        <Button variant="ghost" asChild>
          <Link href="/login">{common("login")}</Link>
        </Button>
        <Button asChild>
          <Link href="/register">{common("getStarted")}</Link>
        </Button>
      </div>
      <ThemeSwitcher compact />
      <LanguageSwitcher />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("open")}>
            <Menu aria-hidden="true" className="size-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-[min(20rem,calc(100vw-1rem))] p-0">
          <SheetHeader>
            <SheetTitle>{t("title")}</SheetTitle>
            <SheetDescription>{t("description")}</SheetDescription>
          </SheetHeader>
          <nav aria-label={t("mobilePublic")} className="flex flex-col gap-1 px-4 pb-6">
            {PUBLIC_NAVIGATION.map(({ key, href }) => (
              <Link key={href} href={href} onClick={() => setOpen(false)} className={navLinkClass}>
                {t(key)}
              </Link>
            ))}
            <div className="my-3 border-t" />
            <Link href="/login" onClick={() => setOpen(false)} className={navLinkClass}>
              {common("login")}
            </Link>
            <Button asChild className="mt-2">
              <Link href="/register" onClick={() => setOpen(false)}>{common("getStarted")}</Link>
            </Button>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}
