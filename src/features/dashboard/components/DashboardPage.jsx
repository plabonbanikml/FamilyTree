"use client";

import { useState } from "react";
import Image from "next/image";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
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
import { useSocialFeed } from "@/features/social-feed/context/SocialFeedContext";
import {
  DASHBOARD_EVENTS,
  DASHBOARD_SCHEDULE,
} from "@/mocks/application";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const FAMILY_CIRCLE = [
  { id: "c1", name: "Amina", roleKey: "contacts.sister", online: true, avatar: "/images/family/Aysha_foyez_gen2.jpg" },
  { id: "c2", name: "Tariq", roleKey: "contacts.father", online: true, avatar: "/images/family/Humayun_ahmed_gen3.jpg" },
  { id: "c3", name: "Mariam", roleKey: "contacts.grandmother", online: false, avatar: "/images/family/Fatemabegum_1stgen.jpg" },
  { id: "c4", name: "Nuhash", roleKey: "contacts.cousin", online: true, avatar: "/images/family/Nuhash_humayun_gen4.png" },
  { id: "c5", name: "Jalal", roleKey: "contacts.uncle", online: false, avatar: "/images/family/Muhammed_Zafar_Iqbal_gen3.jpg" },
];

const POST_AVATARS = {
  "member-amina": "/images/family/Aysha_foyez_gen2.jpg",
  "member-mariam": "/images/family/Fatemabegum_1stgen.jpg",
  "member-tariq": "/images/family/Humayun_ahmed_gen3.jpg",
};

const POST_REAL_PHOTOS = {
  "post-2": "/images/editorial/vintage-sofa.jpg",
  "post-1": "/images/editorial/multigen-garden.avif",
};

const THIRD_PREVIEW_POST = {
  id: "preview-post-3",
  author: { id: "member-tariq", name: "Tariq Rahman", initials: "TR" },
  createdAt: "2026-11-20T18:15:00+06:00",
  contentKey: "feed.thirdPreviewText",
  photo: "/images/editorial/festival-lights.jpg",
};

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
  const { user } = useDemoUser();
  const { notifications } = useNotifications();
  const { posts } = useSocialFeed();

  const [checkedIn, setCheckedIn] = useState(false);
  const [completedCare, setCompletedCare] = useState({});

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
  const remainingCareCount = DASHBOARD_SCHEDULE.filter(
    (item) => !completedCare[item.key]
  ).length;

  const previewPosts = [
    ...posts.slice(0, 3),
    ...(posts.length < 3 ? [THIRD_PREVIEW_POST] : []),
  ].slice(0, 3);

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* ROW 1: Crisp Header + 1-Tap Check-in + Clear Status Bar */}
      <header className="space-y-3.5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-timestamp font-medium text-muted-foreground">
              {todayLabel}
            </p>
            <h1 className="mt-0.5 text-page font-bold tracking-tight text-foreground">
              {t(`timeGreeting.${greetingKey}`, {
                name: user?.firstName || "Demo",
              })}
            </h1>
            <p className="mt-1 text-caption text-muted-foreground">
              {t("warmSubtitle")}
            </p>
          </div>

          <Button
            type="button"
            variant={checkedIn ? "secondary" : "outline"}
            onClick={() => {
              const next = !checkedIn;
              setCheckedIn(next);
              if (next) toast.success(t("checkIn.done"));
            }}
            className={`min-h-10 shrink-0 rounded-xl px-4 font-medium ${
              checkedIn
                ? "border border-success/35 bg-success-soft text-success hover:bg-success-soft"
                : "border-border bg-surface text-foreground shadow-xs hover:border-primary/50 hover:bg-primary-soft/40"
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

        {/* High-Clarity 1-Line Status Strip */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-caption ${
            emergency
              ? "border-emergency/40 bg-emergency-soft text-foreground"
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
                  : remainingCareCount > 0
                    ? "bg-brand-accent"
                    : "bg-success"
              }`}
            />
            <span>
              {emergency
                ? t("pulse.emergency")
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
      </header>

      {/* ROW 2: Balanced 2-Column Family Hub (Fits cleanly above the fold) */}
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Card A: Today's Care + Waiting for You */}
        <section className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-xs">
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
              {DASHBOARD_SCHEDULE.map((item) => {
                const done = Boolean(completedCare[item.key]);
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
                          {t(`scheduleItems.${item.key}`)}
                        </p>
                        <p className="truncate text-timestamp text-muted-foreground">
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
                      onClick={() => {
                        const nextDone = !done;
                        setCompletedCare((c) => ({
                          ...c,
                          [item.key]: nextDone,
                        }));
                        if (nextDone) toast.success(t("handoffConfirmed"));
                      }}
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
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs">
          {/* Family Portraits & Primary Links */}
          <div>
            <div className="flex items-center justify-between gap-2">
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

            <div className="mt-3.5 flex items-center gap-3 overflow-x-auto pb-1">
              {FAMILY_CIRCLE.map((person) => (
                <Tooltip key={person.id}>
                  <TooltipTrigger asChild>
                    <Link
                      href="/messages"
                      className="group flex shrink-0 flex-col items-center gap-1"
                    >
                      <div className="relative size-11">
                        <div className="relative size-11 overflow-hidden rounded-full border-2 border-primary/20 transition-colors group-hover:border-primary">
                          <Image
                            src={person.avatar}
                            alt={person.name}
                            fill
                            sizes="44px"
                            className="object-cover"
                          />
                        </div>
                        {person.online && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-surface bg-success"
                          />
                        )}
                      </div>
                      <span className="text-timestamp font-medium text-muted-foreground group-hover:text-foreground">
                        {person.name}
                      </span>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent>
                    {person.name} · {t(person.roleKey)}
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          </div>

          {/* Upcoming Event + Grandfather Remembrance */}
          <div className="grid gap-2 border-t border-border pt-3.5 sm:grid-cols-2">
            {DASHBOARD_EVENTS.slice(0, 1).map((item) => (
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
                    {t(`eventItems.${item.key}`)}
                  </p>
                  <p className="truncate text-timestamp text-muted-foreground">
                    {t(`eventItems.${item.when}`)}
                  </p>
                </div>
              </Link>
            ))}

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

      {/* ROW 3: Strictly 3 Social Feed Preview Posts Side-by-Side + "See more" Button */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-section font-semibold tracking-tight text-foreground">
            {t("feed.previewHeading")}
          </h2>
          <Link
            href="/social-feed"
            className="inline-flex items-center gap-1 text-caption font-semibold text-primary hover:underline"
          >
            {nav("socialFeed")}
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {previewPosts.map((post) => {
            const avatarSrc = POST_AVATARS[post.author?.id];
            const photoSrc =
              post.photo || POST_REAL_PHOTOS[post.id] || post.image?.src;
            const text = post.contentKey ? t(post.contentKey) : post.content;

            return (
              <Link
                key={post.id}
                href="/social-feed"
                className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                {photoSrc && (
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                    <Image
                      src={photoSrc}
                      alt={post.author?.name || ""}
                      fill
                      unoptimized={
                        photoSrc.startsWith("data:") ||
                        photoSrc.startsWith("blob:")
                      }
                      sizes="(max-width: 768px) 100vw, 380px"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between p-4">
                  <p className="line-clamp-3 text-caption leading-relaxed text-foreground">
                    {text}
                  </p>

                  <div className="mt-4 flex items-center gap-2.5 border-t border-border/70 pt-3">
                    {avatarSrc ? (
                      <div className="relative size-7 shrink-0 overflow-hidden rounded-full">
                        <Image
                          src={avatarSrc}
                          alt={post.author?.name || ""}
                          fill
                          sizes="28px"
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <Avatar className="size-7 shrink-0">
                        <AvatarFallback className="bg-primary-soft text-[0.65rem] font-semibold text-primary">
                          {post.author?.initials || "FM"}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-timestamp font-semibold text-foreground">
                        {post.author?.name}
                      </p>
                      <p className="text-[0.7rem] text-muted-foreground">
                        {format.dateTime(new Date(post.createdAt), {
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="flex justify-center pt-1">
          <Button
            asChild
            variant="outline"
            className="min-h-10 rounded-xl border-border bg-surface px-6 font-semibold shadow-xs hover:border-primary/50 hover:bg-primary-soft/35"
          >
            <Link href="/social-feed">
              {t("feed.seeMoreButton")}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
