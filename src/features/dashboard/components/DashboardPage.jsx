"use client";

import { useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  ArrowUpRight,
  BookHeart,
  CalendarDays,
  Check,
  CheckCircle2,
  Heart,
  HeartHandshake,
  MessagesSquare,
  Network,
  QrCode,
  ShieldCheck,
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

function getGreetingKey() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

function attentionHref(item) {
  if (item.id === "emergency") return "/emergency";
  if (item.id === "care" || item.key?.toLowerCase().includes("care")) return "/family-care";
  if (item.id === "tree" || item.key?.toLowerCase().includes("tree")) return "/family-tree";
  return "/notifications";
}

function QuietLink({ href, children }) {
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
  const locale = useLocale();
  const { user } = useDemoUser();
  const { notifications } = useNotifications();

  const [checkedIn, setCheckedIn] = useState(false);
  const [completedSchedule, setCompletedSchedule] = useState({});

  const greetingKey = getGreetingKey();
  const todayLabel = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const notificationTitle = (item) =>
    notices(item.kind ? `kinds.${item.kind}.title` : `items.${item.key}.title`);
  const notificationDescription = (item) =>
    notices(
      item.kind
        ? `kinds.${item.kind}.description`
        : `items.${item.key}.description`
    );

  const pending = notifications.filter((item) => item.needsAction);
  const emergency = pending.find((item) => item.id === "emergency");
  const remainingScheduleCount = DASHBOARD_SCHEDULE.filter(
    (item) => !completedSchedule[item.key]
  ).length;

  function toggleScheduleDone(key) {
    setCompletedSchedule((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-7 pb-10">
      {/* ZONE 1: Warm Personal Greeting + Dynamic Ambient Pulse + 1-Tap Check-in */}
      <header className="space-y-4 border-b border-border/80 pb-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <p className="text-timestamp font-medium text-muted-foreground">
              {todayLabel}
            </p>
            <h1 className="text-page font-semibold tracking-tight text-foreground">
              {t(`timeGreeting.${greetingKey}`, {
                name: user?.firstName || "Demo",
              })}
            </h1>
            <p className="max-w-xl text-body text-muted-foreground">
              {t("warmSubtitle")}
            </p>
          </div>

          <Button
            type="button"
            variant={checkedIn ? "secondary" : "outline"}
            onClick={() => setCheckedIn((value) => !value)}
            className={`min-h-11 rounded-xl px-4 transition-all ${
              checkedIn
                ? "border-success/30 bg-success-soft text-success hover:bg-success-soft"
                : "border-border bg-surface hover:border-primary/40 hover:bg-primary-soft/50"
            }`}
          >
            {checkedIn ? (
              <CheckCircle2 aria-hidden="true" className="size-4" />
            ) : (
              <Heart aria-hidden="true" className="size-4 text-primary" />
            )}
            {checkedIn ? t("checkIn.done") : t("checkIn.cta")}
          </Button>
        </div>

        {/* Dynamic 1-Line Ambient Peace-of-Mind Pulse */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-caption ${
            emergency
              ? "border-emergency/30 bg-emergency-soft/60 text-foreground"
              : remainingScheduleCount > 0
                ? "border-border/80 bg-surface text-foreground"
                : "border-success/25 bg-success-soft/60 text-foreground"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={`size-2 shrink-0 rounded-full ${
                emergency
                  ? "animate-pulse bg-emergency"
                  : remainingScheduleCount > 0
                    ? "bg-brand-accent"
                    : "bg-success"
              }`}
            />
            <span>
              {emergency
                ? t("pulse.emergency")
                : remainingScheduleCount > 0
                  ? t("pulse.carePending", { count: remainingScheduleCount })
                  : t("pulse.allCalm")}
            </span>
          </div>

          <Link
            href={emergency ? "/emergency" : "/family-care"}
            className={`inline-flex items-center gap-1 font-medium hover:underline ${
              emergency ? "text-emergency" : "text-primary"
            }`}
          >
            {emergency ? t("pulse.openEmergency") : t("pulse.openCare")}
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </header>

      {/* ZONE 2: Clean 2-Column Living Room (60% / 40%) */}
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* Left Column: Today's Care & Waiting for You */}
        <div className="min-w-0 space-y-6">
          {/* Today's Care & Check-ins (Inline 1-Tap Action) */}
          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HeartHandshake
                  aria-hidden="true"
                  className="size-4 text-primary"
                />
                <h2 className="text-card-heading font-semibold">
                  {t("schedule")}
                </h2>
              </div>
              <QuietLink href="/family-care">{nav("familyCare")}</QuietLink>
            </div>

            <div className="mt-4 divide-y divide-border/70">
              {DASHBOARD_SCHEDULE.map((item) => {
                const done = Boolean(completedSchedule[item.key]);
                return (
                  <div
                    key={item.key}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span className="w-16 shrink-0 pt-0.5 text-timestamp font-medium text-muted-foreground">
                        {format.dateTime(new Date(item.time), "time")}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-nav font-medium ${
                            done
                              ? "text-muted-foreground line-through"
                              : "text-foreground"
                          }`}
                        >
                          {t(`scheduleItems.${item.key}`)}
                        </p>
                        <p className="mt-0.5 text-caption text-muted-foreground">
                          {done
                            ? t("handoffConfirmed")
                            : t(`scheduleItems.${item.key}Description`)}
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant={done ? "secondary" : "outline"}
                      onClick={() => toggleScheduleDone(item.key)}
                      className={`min-h-10 shrink-0 rounded-lg ${
                        done
                          ? "bg-success-soft text-success hover:bg-success-soft"
                          : ""
                      }`}
                    >
                      <Check aria-hidden="true" className="size-3.5" />
                      {done ? t("doneLabel") : t("markDone")}
                    </Button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Needs Your Attention (Clickable Action List) */}
          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-card-heading font-semibold">
                  {t("attention")}
                </h2>
                <p className="mt-0.5 text-caption text-muted-foreground">
                  {t("attentionDescription")}
                </p>
              </div>
              <QuietLink href="/notifications">
                {t("viewNotifications")}
              </QuietLink>
            </div>

            {pending.length ? (
              <div className="mt-4 space-y-2.5">
                {pending.slice(0, 4).map((item) => (
                  <Link
                    key={item.id}
                    href={attentionHref(item)}
                    className={`group flex min-h-14 items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                      item.important
                        ? "border-emergency/30 bg-emergency-soft/50 hover:bg-emergency-soft/80"
                        : "border-border/75 bg-background/60 hover:border-primary/30 hover:bg-primary-soft/30"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-nav font-medium text-foreground">
                        {notificationTitle(item)}
                      </p>
                      <p className="mt-0.5 text-caption text-muted-foreground">
                        {notificationDescription(item)}
                      </p>
                    </div>
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-caption text-muted-foreground">
                {t("noAttention")}
              </p>
            )}
          </section>
        </div>

        {/* Right Column: Family Circle, Special Days & Recent Moments */}
        <div className="min-w-0 space-y-6">
          {/* Family Circle & Quick Links */}
          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-card-heading font-semibold">
                {t("overview")}
              </h2>
              <QuietLink href="/family-tree">{nav("familyTree")}</QuietLink>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="flex -space-x-2" aria-hidden="true">
                {FAMILY_MEMBERS.slice(0, 5).map((member) => (
                  <Avatar
                    key={member.name}
                    className="size-10 border-2 border-surface"
                  >
                    <AvatarFallback className="bg-primary-soft text-timestamp font-semibold text-primary">
                      {member.initials}
                    </AvatarFallback>
                  </Avatar>
                ))}
              </div>
              <Button
                asChild
                size="sm"
                variant="outline"
                className="min-h-10 rounded-lg"
              >
                <Link href="/messages">
                  <MessagesSquare aria-hidden="true" className="size-3.5" />
                  {nav("messages")}
                </Link>
              </Button>
            </div>
            <p className="mt-3 text-caption text-muted-foreground">
              {t("familySummary")}
            </p>
          </section>

          {/* Upcoming Gatherings & Gentle Remembrance */}
          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-card-heading font-semibold">{t("events")}</h2>
              <QuietLink href="/events">{t("seeAll")}</QuietLink>
            </div>

            <div className="mt-4 space-y-2.5">
              {DASHBOARD_EVENTS.map((item) => (
                <div
                  key={item.key}
                  className="flex items-start gap-3 rounded-xl bg-secondary-surface/70 p-3"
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

              {/* Gentle Remembrance Note linking to Digital Memorial */}
              <Link
                href="/memorial"
                className="group flex items-start gap-3 rounded-xl border border-brand-accent/25 bg-brand-accent-soft/60 p-3 transition-colors hover:bg-brand-accent-soft"
              >
                <BookHeart
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-brand-accent-foreground"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-nav font-medium text-foreground">
                    {t("remembrance.title")}
                  </p>
                  <p className="text-timestamp text-muted-foreground">
                    {t("remembrance.subtitle")}
                  </p>
                </div>
                <ArrowRight
                  aria-hidden="true"
                  className="mt-1 size-3.5 shrink-0 text-brand-accent-foreground transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </div>
          </section>

          {/* Recent Family Moments */}
          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-card-heading font-semibold">
                {t("activity")}
              </h2>
              <QuietLink href="/social-feed">{nav("socialFeed")}</QuietLink>
            </div>
            <div className="mt-3 divide-y divide-border/70">
              {DASHBOARD_ACTIVITY.map((item) => (
                <p
                  key={item.key}
                  className="py-2.5 text-caption text-foreground/90 first:pt-0 last:pb-0"
                >
                  {t(`activityItems.${item.key}`, { name: item.person })}
                </p>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* ZONE 3: Quiet Safety & Legacy Trust Strip */}
      <footer className="grid gap-3 border-t border-border/70 pt-5 sm:grid-cols-2">
        <Link
          href="/emergency-bridge"
          className="group flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border/75 bg-surface px-4 py-3 transition-colors hover:border-primary/35 hover:bg-primary-soft/25"
        >
          <div className="flex min-w-0 items-center gap-3">
            <QrCode aria-hidden="true" className="size-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-caption font-semibold text-foreground">
                {t("trustStrip.bridgeTitle")}
              </p>
              <p className="truncate text-timestamp text-muted-foreground">
                {t("trustStrip.bridgeSubtitle")}
              </p>
            </div>
          </div>
          <ArrowRight
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
          />
        </Link>

        <Link
          href="/memorial"
          className="group flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border/75 bg-surface px-4 py-3 transition-colors hover:border-brand-accent/45 hover:bg-brand-accent-soft/40"
        >
          <div className="flex min-w-0 items-center gap-3">
            <ShieldCheck
              aria-hidden="true"
              className="size-4 shrink-0 text-brand-accent-foreground"
            />
            <div className="min-w-0">
              <p className="text-caption font-semibold text-foreground">
                {t("trustStrip.legacyTitle")}
              </p>
              <p className="truncate text-timestamp text-muted-foreground">
                {t("trustStrip.legacySubtitle")}
              </p>
            </div>
          </div>
          <ArrowRight
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand-accent-foreground"
          />
        </Link>
      </footer>
    </main>
  );
}
