"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  ArrowUpRight,
  BookHeart,
  CalendarDays,
  Check,
  Heart,
  HeartHandshake,
  MessagesSquare,
  Network,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useNotifications } from "@/features/notifications/context/NotificationContext";
import { FamilyMomentsCarousel } from "@/features/dashboard/components/FamilyMomentsCarousel";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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

export function DashboardPage() {
  const t = useTranslations("Dashboard");
  const notices = useTranslations("Notifications");
  const nav = useTranslations("AppNav");
  const format = useFormatter();
  const locale = useLocale();
  const { notifications } = useNotifications();

  const [dbOverview, setDbOverview] = useState(null);

  useEffect(() => {
    let active = true;
    fetch("/api/dashboard/overview")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user) setDbOverview(data);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const displayFirstName = dbOverview?.user?.displayName?.trim().split(/\s+/)[0] || "";

  const familyCircleItems = (dbOverview?.familyCircle || []).slice(0, 6).map((person) => ({
          id: person.id,
          name: person.name,
          initials: person.name
            .trim()
            .split(/\s+/)
            .map((part) => part[0])
            .slice(0, 2)
            .join("")
            .toUpperCase(),
          roleLabel: person.birthYear ? String(person.birthYear) : null,
          online: Boolean(person.linkedUserId),
          avatar: null,
        }));

  const dbUpcomingEvent = dbOverview?.upcomingEvents?.[0] || null;

  const carouselPosts = dbOverview?.recentPosts?.length
      ? [
          ...dbOverview.recentPosts.map((p) => {
            const name = p.author?.displayName || "Family member";
            return {
              id: p.id,
              author: {
                id: p.id,
                name,
                initials: name
                  .trim()
                  .split(/\s+/)
                  .map((s) => s[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase(),
              },
              content: p.content,
              createdAt: p.createdAt,
            };
          }),
        ]
      : [];

  const greetingKey = getGreetingKey();
  const todayLabel = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const notificationTitle = (item) =>
    notices(item.kind ? `kinds.${item.kind}.title` : `items.${item.key}.title`);

  const pending = notifications.filter((item) => item.needsAction);
  const emergency = pending.find((item) => item.id === "emergency");
  const remainingCareCount = dbOverview
    ? (dbOverview.careTasks || []).filter((item) => item.status !== "completed").length
    : null;

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* ROW 1: Crisp Header + 1-Tap Check-in + Clear Status Bar */}
      <section className="space-y-3.5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-timestamp font-medium text-muted-foreground">
              {todayLabel}
            </p>
            <h1 className="mt-0.5 text-page font-bold tracking-tight text-foreground">
              {t(`timeGreeting.${greetingKey}`, {
                name: displayFirstName,
              })}
            </h1>
            <p className="mt-1 text-caption text-muted-foreground">
              {t("warmSubtitle")}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled
            className="min-h-10 shrink-0 rounded-xl border-border bg-surface px-4 font-medium text-foreground shadow-xs"
          >
            {
              <Heart aria-hidden="true" className="size-4 text-primary" />
            }
            {t("checkIn.cta")}
          </Button>
        </div>

        {/* High-Clarity 1-Line Status Strip */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-caption ${
            emergency
              ? "border-emergency/40 bg-emergency-soft text-foreground"
              : remainingCareCount === null
                ? "border-border bg-surface text-foreground"
                : remainingCareCount > 0
                ? "border-border bg-surface text-foreground"
                : "border-success/35 bg-success-soft text-foreground"
          }`}
        >
          <div className="flex items-center gap-2.5 font-medium">
            <span
              aria-hidden="true"
              className={`size-2 shrink-0 rounded-full ${
                emergency
                  ? "animate-pulse bg-emergency"
                  : remainingCareCount === null
                    ? "bg-muted-foreground"
                    : remainingCareCount > 0
                    ? "bg-brand-accent"
                    : "bg-success"
              }`}
            />
            <span>
              {emergency
                ? t("pulse.emergency")
                : remainingCareCount === null
                  ? t("pulse.loading")
                  : remainingCareCount > 0
                  ? t("pulse.carePending", { count: remainingCareCount })
                  : t("pulse.allCalm")}
            </span>
          </div>

          <Link
            href={emergency ? "/emergency" : "/family-care"}
            className={`inline-flex items-center gap-1 font-semibold hover:underline ${
              emergency ? "text-emergency" : "text-primary"
            }`}
          >
            {emergency ? t("pulse.openEmergency") : t("pulse.openCare")}
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </section>

      {/* ROW 2: Balanced 2-Column Family Hub (Fits cleanly above the fold) */}
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Card A: Today's Care + Waiting for You */}
        <section className="flex min-w-0 flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2.5 text-card-heading font-semibold text-foreground">
                <span className="flex size-8 items-center justify-center rounded-lg bg-teal-500/12 text-teal-700 dark:text-teal-400">
                  <HeartHandshake aria-hidden="true" className="size-4" />
                </span>
                {t("schedule")}
              </h2>
              <Link
                href="/family-care"
                className="inline-flex items-center gap-1 text-timestamp font-semibold text-primary hover:underline"
              >
                {nav("familyCare")}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>

            <div className="mt-3.5 divide-y divide-border/80">
              {(dbOverview?.careTasks || []).map((item) => {
                const done = item.status === "completed";
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-baseline gap-3">
                      <span className="w-15 shrink-0 text-timestamp font-semibold text-primary">
                        {format.dateTime(new Date(item.time), "time")}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`truncate text-nav font-medium ${
                            done
                              ? "text-muted-foreground line-through"
                              : "text-foreground"
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="truncate text-timestamp text-muted-foreground">
                          {done
                            ? t("handoffConfirmed")
                            : item.instructions || ""}
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant={done ? "secondary" : "outline"}
                      disabled
                      className={`h-8 shrink-0 rounded-lg px-2.5 text-timestamp ${
                        done
                          ? "bg-success-soft text-success hover:bg-success-soft"
                          : ""
                      }`}
                    >
                      <Check aria-hidden="true" className="size-3" />
                      {done ? t("doneLabel") : t("markDone")}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pending Family Requests inside same crisp hub */}
          {pending.length > 0 && (
            <div className="mt-4 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-caption font-semibold text-foreground">
                  {t("attention")}
                </h3>
                <Link
                  href="/notifications"
                  className="text-timestamp font-semibold text-primary hover:underline"
                >
                  {t("seeAll")}
                </Link>
              </div>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {pending.slice(0, 2).map((item) => (
                  <Link
                    key={item.id}
                    href={attentionHref(item)}
                    className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-caption transition-colors ${
                      item.important
                        ? "border-emergency/35 bg-emergency-soft/70 hover:bg-emergency-soft"
                        : "border-border bg-secondary-surface/60 hover:border-primary/40 hover:bg-primary-soft/35"
                    }`}
                  >
                    <span className="truncate font-medium text-foreground">
                      {notificationTitle(item)}
                    </span>
                    <ArrowRight
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Card B: Family Circle + Special Days + Safety/Legacy */}
        <section className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs">
          {/* Family Portraits & Primary Links */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2.5 text-card-heading font-semibold text-foreground">
                <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
                  <Network aria-hidden="true" className="size-4" />
                </span>
                {t("overview")}
              </h2>
              <div className="flex items-center gap-2">
                <Button asChild size="sm" variant="outline" className="h-8 rounded-lg px-2.5 text-timestamp">
                  <Link href="/family-tree">
                    <Network aria-hidden="true" className="size-3.5" />
                    {nav("familyTree")}
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline" className="h-8 rounded-lg px-2.5 text-timestamp">
                  <Link href="/messages">
                    <MessagesSquare aria-hidden="true" className="size-3.5" />
                    {nav("messages")}
                  </Link>
                </Button>
              </div>
            </div>

            <div className="mt-3.5 flex items-center gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {familyCircleItems.map((person) => (
                <Tooltip key={person.id}>
                  <TooltipTrigger asChild>
                    <Link
                      href="/messages"
                      className="group flex shrink-0 flex-col items-center gap-1"
                    >
                      <div className="relative size-11">
                        <div className="relative flex size-11 items-center justify-center overflow-hidden rounded-full border-2 border-primary/20 bg-primary-soft text-xs font-bold text-primary transition-colors group-hover:border-primary">
                          {person.avatar ? (
                            <Image
                              src={person.avatar}
                              alt={person.name}
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          ) : (
                            <span>{person.initials || person.name.slice(0, 2).toUpperCase()}</span>
                          )}
                        </div>
                        {person.online && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-surface bg-success"
                          />
                        )}
                      </div>
                      <span className="max-w-18 truncate text-timestamp font-medium text-muted-foreground group-hover:text-foreground">
                        {person.name.split(" ")[0]}
                      </span>
                      <span className="text-[10px] text-muted-foreground/80">
                        {person.roleKey ? t(person.roleKey) : person.roleLabel || ""}
                      </span>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent>
                    {person.name}{person.roleKey ? ` · ${t(person.roleKey)}` : person.roleLabel ? ` · ${person.roleLabel}` : ""}
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          </div>

          {/* Upcoming Event + Grandfather Remembrance */}
          <div className="grid gap-2 border-t border-border pt-3.5 sm:grid-cols-2">
            {dbUpcomingEvent ? (
              <Link
                href="/events"
                className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary-surface/55 p-3 transition-colors hover:border-primary/40"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400">
                  <CalendarDays aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-caption font-semibold text-foreground">
                    {dbUpcomingEvent.name}
                  </p>
                  <p className="truncate text-timestamp text-muted-foreground">
                    {new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(new Date(dbUpcomingEvent.startAt))}
                    {dbUpcomingEvent.location ? ` · ${dbUpcomingEvent.location}` : ""}
                  </p>
                </div>
              </Link>
            ) : (
              (dbOverview?.upcomingEvents || []).slice(0, 1).map((item) => (
                <Link
                  key={item.key}
                  href="/events"
                  className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary-surface/55 p-3 transition-colors hover:border-primary/40"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400">
                    <CalendarDays aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-caption font-semibold text-foreground">
                    {item.name}
                    </p>
                    <p className="truncate text-timestamp text-muted-foreground">
                      {t(`eventItems.${item.when}`)}
                    </p>
                  </div>
                </Link>
              ))
            )}

            <Link
              href="/memorial"
              className="flex items-start gap-2.5 rounded-xl border border-brand-accent/35 bg-brand-accent-soft/75 p-3 transition-colors hover:bg-brand-accent-soft"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fuchsia-500/12 text-fuchsia-700 dark:text-fuchsia-400">
                <BookHeart aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-caption font-semibold text-foreground">
                  {t("remembrance.title")}
                </p>
                <p className="truncate text-timestamp text-muted-foreground">
                  {nav("memorial")}
                </p>
              </div>
            </Link>
          </div>

          {/* Safety & Legacy Quick Row */}
          <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
            <Link
              href="/emergency-bridge"
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/70 px-3 py-2 text-timestamp font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft/35"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-rose-500/12 text-rose-600 dark:text-rose-400">
                  <QrCode aria-hidden="true" className="size-3.5" />
                </span>
                <span className="truncate">{nav("emergencyBridge")}</span>
              </span>
              <ArrowRight aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
            </Link>

            <Link
              href="/death-vault"
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/70 px-3 py-2 text-timestamp font-semibold text-foreground transition-colors hover:border-brand-accent/45 hover:bg-brand-accent-soft/45"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-amber-700/12 text-amber-800 dark:text-amber-300">
                  <ShieldCheck aria-hidden="true" className="size-3.5" />
                </span>
                <span className="truncate">{nav("deathVault")}</span>
              </span>
              <ArrowRight aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
            </Link>
          </div>
        </section>
      </div>

      {/* ROW 3: Live Rightward-Sliding Family Moments Carousel + "See more" Button */}
      <FamilyMomentsCarousel posts={carouselPosts} />
    </main>
  );
}
