"use client";

import { useFormatter, useTranslations } from "next-intl";
import {
  ArrowUpRight,
  BookHeart,
  CalendarDays,
  HeartHandshake,
  Network,
  QrCode,
  Siren,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useDemoUser } from "@/features/auth/hooks/useDemoUser";
import { useNotifications } from "@/features/notifications/context/NotificationContext";
import {
  DASHBOARD_ACTIVITY,
  DASHBOARD_EVENTS,
  DASHBOARD_SCHEDULE,
} from "@/mocks/application";
import { FAMILY_MEMBERS } from "@/features/landing/content";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

function SectionCard({ title, action, className = "", children }) {
  return (
    <Card
      className={`min-w-0 rounded-2xl border border-border/75 bg-surface shadow-[0_1px_2px_rgba(38,33,42,0.03)] transition-colors duration-150 hover:border-border ${className}`}
    >
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-card-heading font-semibold tracking-tight">
            {title}
          </h2>
          {action}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

function SmallLink({ href, children }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-9 items-center gap-1 rounded-md text-caption font-medium text-primary transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-ring"
    >
      {children}
      <ArrowUpRight aria-hidden="true" className="size-3.5" />
    </Link>
  );
}

export function DashboardPage() {
  const t = useTranslations("Dashboard");
  const notices = useTranslations("Notifications");
  const nav = useTranslations("AppNav");
  const format = useFormatter();
  const { user } = useDemoUser();
  const { notifications } = useNotifications();

  const notificationTitle = (item) =>
    notices(item.kind ? `kinds.${item.kind}.title` : `items.${item.key}.title`);
  const notificationDescription = (item) =>
    notices(
      item.kind
        ? `kinds.${item.kind}.description`
        : `items.${item.key}.description`
    );
  const pending = notifications.filter((item) => item.needsAction);
  const emergency = notifications.find(
    (item) => item.id === "emergency" && item.needsAction
  );

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-7 pb-10">
      {/* Ultra-Clean Minimalist Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-border/70 pb-6 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <p className="text-timestamp font-medium tracking-wide text-muted-foreground">
            {t("greeting", { name: user?.firstName || "Demo" })}
          </p>
          <h1 className="text-page font-semibold tracking-tight text-foreground">
            {t("title")}
          </h1>
          <p className="max-w-xl text-body text-muted-foreground">
            {t("description")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline" className="rounded-lg">
            <Link href="/family-tree">
              <Network aria-hidden="true" className="size-3.5" />
              {nav("familyTree")}
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="rounded-lg">
            <Link href="/emergency-bridge">
              <QrCode aria-hidden="true" className="size-3.5" />
              {nav("emergencyBridge")}
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="rounded-lg">
            <Link href="/memorial">
              <BookHeart aria-hidden="true" className="size-3.5" />
              {nav("memorial")}
            </Link>
          </Button>
        </div>
      </header>

      {/* Clean Minimalist Bento Grid */}
      <div className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <SectionCard
          title={t("attention")}
          className="xl:col-span-2"
          action={
            <SmallLink href="/notifications">
              {t("viewNotifications")}
            </SmallLink>
          }
        >
          <p className="text-caption text-muted-foreground">
            {t("attentionDescription")}
          </p>
          {pending.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {pending.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    item.important
                      ? "border-emergency/35 bg-emergency-soft/60"
                      : "border-border/70 bg-background/60 hover:bg-secondary-surface/60"
                  }`}
                >
                  <p className="text-nav font-medium text-foreground">
                    {notificationTitle(item)}
                  </p>
                  <p className="mt-1 text-caption text-muted-foreground">
                    {notificationDescription(item)}
                  </p>
                  <p
                    className={`mt-2.5 text-timestamp font-medium ${
                      item.important ? "text-emergency" : "text-primary"
                    }`}
                  >
                    {item.important ? t("urgent") : t("pending")}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-caption text-muted-foreground">
              {t("noAttention")}
            </p>
          )}
        </SectionCard>

        <SectionCard title={t("schedule")}>
          <div className="divide-y divide-border/70">
            {DASHBOARD_SCHEDULE.map((item) => (
              <div
                key={item.key}
                className="flex gap-3.5 py-3.5 first:pt-0 last:pb-0"
              >
                <span className="w-16 shrink-0 text-timestamp font-medium text-muted-foreground">
                  {format.dateTime(new Date(item.time), "time")}
                </span>
                <div className="min-w-0">
                  <p className="text-nav font-medium">
                    {t(`scheduleItems.${item.key}`)}
                  </p>
                  <p className="mt-0.5 text-caption text-muted-foreground">
                    {t(`scheduleItems.${item.key}Description`)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title={t("emergency")}>
          <div
            className={`rounded-xl border p-4 ${
              emergency
                ? "border-emergency/35 bg-emergency-soft/60"
                : "border-border/70 bg-background/60"
            }`}
          >
            <Siren
              aria-hidden="true"
              className={`size-4 ${
                emergency ? "text-emergency" : "text-muted-foreground"
              }`}
            />
            <p className="mt-2.5 text-nav font-medium">
              {emergency ? notices("items.emergency.title") : t("noEmergency")}
            </p>
            {emergency && (
              <p className="mt-1 text-caption text-muted-foreground">
                {notices("items.emergency.description")}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SmallLink href="/emergency">{nav("emergency")}</SmallLink>
            <SmallLink href="/emergency-bridge">
              {nav("emergencyBridge")}
            </SmallLink>
          </div>
        </SectionCard>

        <SectionCard title={t("care")}>
          <HeartHandshake aria-hidden="true" className="size-5 text-primary" />
          <p className="text-caption text-muted-foreground">
            {t("careSummary")}
          </p>
          <p className="text-caption font-medium text-primary">
            {t("carePending")}
          </p>
          <SmallLink href="/family-care">{nav("familyCare")}</SmallLink>
        </SectionCard>

        <SectionCard title={t("overview")}>
          <div className="flex -space-x-2" aria-hidden="true">
            {FAMILY_MEMBERS.slice(0, 5).map((member) => (
              <Avatar key={member.name} className="border-2 border-surface">
                <AvatarFallback className="bg-primary-soft text-timestamp font-medium text-primary">
                  {member.initials}
                </AvatarFallback>
              </Avatar>
            ))}
          </div>
          <p className="text-caption text-muted-foreground">
            {t("familySummary")}
          </p>
          <SmallLink href="/family-tree">{nav("familyTree")}</SmallLink>
        </SectionCard>

        <SectionCard title={t("events")}>
          <div className="space-y-2.5">
            {DASHBOARD_EVENTS.map((item) => (
              <div
                key={item.key}
                className="flex items-start gap-3 rounded-xl border border-border/60 bg-background/60 p-3"
              >
                <CalendarDays
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-primary"
                />
                <div>
                  <p className="text-nav font-medium">
                    {t(`eventItems.${item.key}`)}
                  </p>
                  <p className="text-timestamp text-muted-foreground">
                    {t(`eventItems.${item.when}`)}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <SmallLink href="/events">{t("seeAll")}</SmallLink>
        </SectionCard>

        <SectionCard
          title={t("activity")}
          className="md:col-span-2"
          action={
            <SmallLink href="/social-feed">{nav("socialFeed")}</SmallLink>
          }
        >
          <div className="divide-y divide-border/70">
            {DASHBOARD_ACTIVITY.map((item) => (
              <p
                key={item.key}
                className="py-3 text-nav first:pt-0 last:pb-0"
              >
                {t(`activityItems.${item.key}`, { name: item.person })}
              </p>
            ))}
          </div>
        </SectionCard>
      </div>
    </main>
  );
}
