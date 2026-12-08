"use client";

import { useFormatter, useTranslations } from "next-intl";
import { ArrowUpRight, BookHeart, CalendarDays, HeartHandshake, Network, QrCode, Siren } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useDemoUser } from "@/features/auth/hooks/useDemoUser";
import { useNotifications } from "@/features/notifications/context/NotificationContext";
import { DASHBOARD_ACTIVITY, DASHBOARD_EVENTS, DASHBOARD_SCHEDULE } from "@/mocks/application";
import { FAMILY_MEMBERS } from "@/features/landing/content";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

function SectionCard({ title, action, className = "", children }) {
  return (
    <Card className={`min-w-0 rounded-2xl border border-border/80 bg-surface/95 shadow-[var(--elevation-small)] transition-all duration-200 hover:shadow-[var(--elevation-medium)] ${className}`}>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-section font-semibold">{title}</h2>
          {action}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

function SmallLink({ href, children }) {
  return <Link href={href} className="inline-flex min-h-11 items-center gap-1 rounded text-caption font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring">{children}<ArrowUpRight aria-hidden="true" className="size-4" /></Link>;
}

export function DashboardPage() {
  const t = useTranslations("Dashboard");
  const notices = useTranslations("Notifications");
  const nav = useTranslations("AppNav");
  const format = useFormatter();
  const { user } = useDemoUser();
  const { notifications } = useNotifications();
  const notificationTitle = (item) => notices(item.kind ? `kinds.${item.kind}.title` : `items.${item.key}.title`);
  const notificationDescription = (item) => notices(item.kind ? `kinds.${item.kind}.description` : `items.${item.key}.description`);
  const pending = notifications.filter((item) => item.needsAction);
  const emergency = notifications.find((item) => item.id === "emergency" && item.needsAction);

  return (
    <main id="main-content" className="space-y-7">
      <header className="heirloom-hero-surface rounded-2xl border border-border/80 p-6 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-caption font-semibold tracking-wide text-brand-accent-foreground">{t("eyebrow")}</p>
            <p className="text-nav text-muted-foreground">{t("greeting", { name: user?.firstName || "Demo" })}</p>
            <h1 className="text-page font-bold">{t("title")}</h1>
            <p className="max-w-2xl text-body text-muted-foreground">{t("description")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm"><Link href="/family-tree"><Network aria-hidden="true" className="size-4" />{nav("familyTree")}</Link></Button>
            <Button asChild size="sm" variant="outline"><Link href="/emergency-bridge"><QrCode aria-hidden="true" className="size-4" />{nav("emergencyBridge")}</Link></Button>
            <Button asChild size="sm" variant="outline"><Link href="/memorial"><BookHeart aria-hidden="true" className="size-4" />{nav("memorial")}</Link></Button>
          </div>
        </div>
        <p className="mt-3 text-timestamp text-muted-foreground/85">{t("demoNotice")}</p>
      </header>
      <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <SectionCard title={t("attention")} className="xl:col-span-2" action={<SmallLink href="/notifications">{t("viewNotifications")}</SmallLink>}>
          <p className="text-caption text-muted-foreground">{t("attentionDescription")}</p>
          {pending.length ? <div className="grid gap-3 sm:grid-cols-2">
            {pending.slice(0, 4).map((item) => (
              <div key={item.id} className={`rounded-xl border p-4 transition-colors ${item.important ? "border-emergency/50 bg-emergency-soft" : "bg-secondary-surface/75 hover:bg-secondary-surface"}`}>
                <p className="text-nav font-semibold">{notificationTitle(item)}</p>
                <p className="mt-1 text-caption text-muted-foreground">{notificationDescription(item)}</p>
                <p className={`mt-2 text-timestamp font-semibold ${item.important ? "text-emergency" : "text-primary"}`}>{item.important ? t("urgent") : t("pending")}</p>
              </div>
            ))}
          </div> : <p className="text-muted-foreground">{t("noAttention")}</p>}
        </SectionCard>
        <SectionCard title={t("schedule")}>
          <div className="space-y-4">
            {DASHBOARD_SCHEDULE.map((item) => (
              <div key={item.key} className="flex gap-4 border-b pb-4 last:border-0 last:pb-0">
                <span className="w-16 shrink-0 text-caption font-semibold text-primary">{format.dateTime(new Date(item.time), "time")}</span>
                <div className="min-w-0">
                  <p className="text-nav font-semibold">{t(`scheduleItems.${item.key}`)}</p>
                  <p className="text-caption text-muted-foreground">{t(`scheduleItems.${item.key}Description`)}</p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
        <SectionCard title={t("emergency")}>
          <div className={`rounded-md border p-4 ${emergency ? "border-emergency bg-emergency-soft" : "bg-secondary-surface"}`}>
            <Siren aria-hidden="true" className={`size-5 ${emergency ? "text-emergency" : "text-muted-foreground"}`} />
            <p className="mt-3 text-nav font-semibold">{emergency ? notices("items.emergency.title") : t("noEmergency")}</p>
            {emergency && <p className="mt-1 text-caption text-muted-foreground">{notices("items.emergency.description")}</p>}
          </div>
          <SmallLink href="/emergency">{nav("emergency")}</SmallLink>
        </SectionCard>
        <SectionCard title={t("care")}>
          <HeartHandshake aria-hidden="true" className="size-6 text-primary" />
          <p className="text-body text-muted-foreground">{t("careSummary")}</p>
          <p className="text-caption font-medium text-primary">{t("carePending")}</p>
          <SmallLink href="/family-care">{nav("familyCare")}</SmallLink>
        </SectionCard>
        <SectionCard title={t("overview")}>
          <div className="flex -space-x-2" aria-hidden="true">
            {FAMILY_MEMBERS.slice(0, 5).map((member) => <Avatar key={member.name} className="border-2 border-surface"><AvatarFallback className="bg-primary-soft text-timestamp font-semibold text-primary">{member.initials}</AvatarFallback></Avatar>)}
          </div>
          <p className="text-body text-muted-foreground">{t("familySummary")}</p>
        </SectionCard>
        <SectionCard title={t("events")}>
          <div className="space-y-3">
            {DASHBOARD_EVENTS.map((item) => (
              <div key={item.key} className="flex items-start gap-3 rounded-md bg-secondary-surface p-3">
                <CalendarDays aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
                <div><p className="text-nav font-semibold">{t(`eventItems.${item.key}`)}</p><p className="text-caption text-muted-foreground">{t(`eventItems.${item.when}`)}</p></div>
              </div>
            ))}
          </div>
          <SmallLink href="/events">{t("seeAll")}</SmallLink>
        </SectionCard>
        <SectionCard title={t("activity")}>
          <div className="space-y-3">
            {DASHBOARD_ACTIVITY.map((item) => <p key={item.key} className="border-b pb-3 text-nav last:border-0 last:pb-0">{t(`activityItems.${item.key}`, { name: item.person })}</p>)}
          </div>
          <SmallLink href="/social-feed">{nav("socialFeed")}</SmallLink>
        </SectionCard>
        <SectionCard title={t("tree")}>
          <Network aria-hidden="true" className="size-6 text-primary" />
          <p className="text-body text-muted-foreground">{t("treeSummary")}</p>
          <SmallLink href="/family-tree">{nav("familyTree")}</SmallLink>
        </SectionCard>
        <SectionCard title={t("quick")} className="md:col-span-2 xl:col-span-3">
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="secondary"><Link href="/family-tree"><Network aria-hidden="true" className="size-4" />{t("quickTree")}</Link></Button>
            <Button asChild variant="secondary"><Link href="/family-care"><HeartHandshake aria-hidden="true" className="size-4" />{t("quickCare")}</Link></Button>
            <Button asChild variant="secondary"><Link href="/events"><CalendarDays aria-hidden="true" className="size-4" />{t("quickEvent")}</Link></Button>
            <Button asChild variant="secondary"><Link href="/emergency-bridge"><QrCode aria-hidden="true" className="size-4" />{nav("emergencyBridge")}</Link></Button>
            <Button asChild variant="secondary"><Link href="/memorial"><BookHeart aria-hidden="true" className="size-4" />{nav("memorial")}</Link></Button>
          </div>
        </SectionCard>
      </div>
    </main>
  );
}
