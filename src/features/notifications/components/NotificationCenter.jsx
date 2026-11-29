"use client";

import { useState } from "react";
import { Bell, CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useNotifications } from "@/features/notifications/context/NotificationContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const FILTERS = ["all", "needsAction", "unread"];
const GROUPS = ["alerts", "requests", "activity"];

function NotificationFeed({ filter, onNavigate }) {
  const t = useTranslations("Notifications");
  const { notifications, markAsRead } = useNotifications();
  const visible = notifications.filter((item) =>
    filter === "needsAction" ? item.needsAction : filter === "unread" ? !item.read : true
  );

  if (visible.length === 0) {
    return <p className="rounded-lg border bg-secondary-surface p-6 text-center text-muted-foreground">{t("noResults")}</p>;
  }

  return (
    <div className="space-y-6">
      {GROUPS.map((group) => {
        const items = visible.filter((item) => item.group === group);
        if (!items.length) return null;
        return (
          <section key={group} aria-label={t(group)}>
            <h3 className="mb-3 text-caption font-semibold text-muted-foreground">{t(group)}</h3>
            <div className="space-y-3">
              {items.map((item) => (
                <article key={item.id} className={`rounded-lg border p-4 ${item.important && item.needsAction ? "border-emergency bg-emergency-soft" : item.read ? "bg-surface" : "border-primary/30 bg-primary-soft/40"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h4 className="text-nav font-semibold">{t(`items.${item.key}.title`)}</h4>
                      <p className="mt-1 text-caption text-muted-foreground">{t(`items.${item.key}.description`)}</p>
                    </div>
                    {item.important && <Badge variant="outline" className="border-emergency text-emergency"><CircleAlert aria-hidden="true" className="size-3.5" />{t("important")}</Badge>}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    {item.needsAction && <span className="text-timestamp font-medium text-primary">{t("pending")}</span>}
                    <Button asChild variant="link" size="sm" className="h-auto min-h-11 p-0">
                      <Link href={item.href} onClick={onNavigate}>{t("openPreview")}</Link>
                    </Button>
                    {!item.read && <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={() => markAsRead(item.id)}>{t("markRead")}</Button>}
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function NotificationControls({ filter, setFilter }) {
  const t = useTranslations("Notifications");
  const { unreadCount, markAllAsRead } = useNotifications();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-caption font-medium text-muted-foreground">{t("unreadCount", { count: unreadCount })}</span>
        <Button type="button" variant="link" size="sm" disabled={unreadCount === 0} onClick={markAllAsRead}>{t("markAll")}</Button>
      </div>
      <div role="group" aria-label={t("title")} className="flex flex-wrap gap-2">
        {FILTERS.map((key) => (
          <Button key={key} type="button" size="sm" variant={filter === key ? "secondary" : "ghost"} aria-pressed={filter === key} onClick={() => setFilter(key)}>{t(key)}</Button>
        ))}
      </div>
    </div>
  );
}

export function NotificationPanel() {
  const t = useTranslations("Notifications");
  const shell = useTranslations("Shell");
  const { unreadCount, attentionCount } = useNotifications();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="relative shrink-0" aria-label={shell("unreadNotifications", { count: unreadCount })}>
          <Bell aria-hidden="true" className="size-5" />
          {unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[0.65rem] font-semibold text-primary-foreground">{unreadCount}</span>}
          {attentionCount > 0 && <span className="absolute bottom-1 right-1 size-2 rounded-full bg-emergency ring-2 ring-surface" aria-hidden="true" />}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[min(28rem,100vw)] gap-0 overflow-y-auto p-0 sm:max-w-md">
        <SheetHeader className="pr-12">
          <SheetTitle>{t("title")}</SheetTitle>
          <SheetDescription>{t("description")}</SheetDescription>
        </SheetHeader>
        <div className="space-y-5 px-4 pb-8">
          <NotificationControls filter={filter} setFilter={setFilter} />
          <NotificationFeed filter={filter} onNavigate={() => setOpen(false)} />
          <p className="text-caption text-muted-foreground">{t("readNote")}</p>
          <Button asChild variant="outline" className="w-full"><Link href="/notifications" onClick={() => setOpen(false)}>{t("viewAll")}</Link></Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function NotificationHistory() {
  const t = useTranslations("Notifications");
  const [filter, setFilter] = useState("all");
  return (
    <main id="main-content" className="space-y-7 p-4 md:p-6 lg:p-8">
      <div>
        <p className="text-caption font-semibold text-brand-accent-foreground">FamilyTree</p>
        <h1 className="mt-2 text-page font-bold">{t("title")}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">{t("description")}</p>
      </div>
      <div className="max-w-3xl space-y-6">
        <NotificationControls filter={filter} setFilter={setFilter} />
        <NotificationFeed filter={filter} />
        <p className="text-caption text-muted-foreground">{t("readNote")}</p>
      </div>
    </main>
  );
}
