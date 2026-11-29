"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { APP_NAVIGATION } from "@/config/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const EXTRA_PAGES = [
  { key: "profile", href: "/profile" },
  { key: "privacySecurity", href: "/privacy-security" },
];

export function SearchDialog() {
  const t = useTranslations("Shell");
  const nav = useTranslations("AppNav");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const pages = [...APP_NAVIGATION, { key: "notifications", href: "/notifications" }, ...EXTRA_PAGES];
  const filtered = pages.filter((item) => nav(item.key).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="min-w-11 gap-2 px-3 lg:min-w-56 lg:justify-start" aria-label={t("search")}>
          <Search aria-hidden="true" className="size-5" />
          <span className="hidden text-muted-foreground lg:inline">{t("search")}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[min(42rem,calc(100svh-2rem))] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("search")}</DialogTitle>
          <DialogDescription>{t("searchHelp")}</DialogDescription>
        </DialogHeader>
        <label htmlFor="global-search" className="sr-only">{t("search")}</label>
        <Input id="global-search" type="search" autoComplete="off" placeholder={t("searchPlaceholder")} value={query} onChange={(event) => setQuery(event.target.value)} />
        <nav aria-label={t("search")} className="grid gap-1">
          {filtered.length ? filtered.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-md px-3 text-nav hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
              {nav(item.key)}
            </Link>
          )) : <p className="p-3 text-caption text-muted-foreground">{t("searchEmpty")}</p>}
        </nav>
      </DialogContent>
    </Dialog>
  );
}
