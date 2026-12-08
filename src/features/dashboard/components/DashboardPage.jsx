"use client";

import { useState } from "react";
import Image from "next/image";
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
import { useSocialFeed } from "@/features/social-feed/context/SocialFeedContext";
import {
  DASHBOARD_EVENTS,
  DASHBOARD_SCHEDULE,
} from "@/mocks/application";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

const FAMILY_CIRCLE = [
  { id: "c1", name: "Amina Rahman", roleKey: "contacts.sister", avatar: "/images/family/Aysha_foyez_gen2.jpg" },
  { id: "c2", name: "Tariq Rahman", roleKey: "contacts.father", avatar: "/images/family/Humayun_ahmed_gen3.jpg" },
  { id: "c3", name: "Mariam Begum", roleKey: "contacts.grandmother", avatar: "/images/family/Fatemabegum_1stgen.jpg" },
  { id: "c4", name: "Nuhash", roleKey: "contacts.cousin", avatar: "/images/family/Nuhash_humayun_gen4.png" },
  { id: "c5", name: "Jalal Uddin", roleKey: "contacts.uncle", avatar: "/images/family/Muhammed_Zafar_Iqbal_gen3.jpg" },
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

  // Always show up to 3 clean preview posts from Social Feed
  const previewPosts = [
    ...posts.slice(0, 3),
    ...(posts.length < 3 ? [THIRD_PREVIEW_POST] : []),
  ].slice(0, 3);

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* ZONE 1: Warm Personal Greeting + 1-Tap Check-in + Dynamic Ambient Pulse */}
      <header className="space-y-4">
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
            className={`min-h-10 rounded-xl px-4 transition-all ${
              checkedIn
                ? "border-success/30 bg-success-soft text-success hover:bg-success-soft"
                : "border-border bg-surface hover:border-primary/40 hover:bg-primary-soft/40"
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

        {/* 1-Line Ambient Peace-of-Mind Pulse */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-caption shadow-[0_1px_2px_rgba(38,33,42,0.05)] ${
            emergency
              ? "border border-emergency/25 bg-emergency-soft/75 text-foreground"
              : remainingCareCount > 0
                ? "bg-surface text-foreground"
                : "border border-success/25 bg-success-soft/70 text-foreground"
          }`}
        >
          <div className="flex items-center gap-2.5">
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
            className={`inline-flex items-center gap-1 font-medium hover:underline ${
              emergency ? "text-emergency" : "text-primary"
            }`}
          >
            {emergency ? t("pulse.openEmergency") : t("pulse.openCare")}
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </header>

      {/* MAIN 2-COLUMN ORIGINAL FAMILYTREE LAYOUT (Clean Floating Cards + Open Right Rail) */}
      <div className="grid min-w-0 items-start gap-7 lg:grid-cols-[minmax(0,1fr)_19.5rem]">
        {/* LEFT / MAIN COLUMN: Today's Care + 3-Post Social Feed Preview */}
        <div className="min-w-0 space-y-6">
          {/* Today's Care & Check-ins */}
          <section className="rounded-2xl bg-surface p-5 shadow-[0_1px_3px_rgba(38,33,42,0.07)] sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HeartHandshake
                  aria-hidden="true"
                  className="size-4 text-primary"
                />
                <h2 className="text-card-heading font-semibold">
                  {t("schedule")}
                </h2>
              </div>
              <Link
                href="/family-care"
                className="inline-flex items-center gap-1 text-caption font-medium text-primary hover:underline"
              >
                {nav("familyCare")}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>

            <div className="mt-4 divide-y divide-border/70">
              {DASHBOARD_SCHEDULE.map((item) => {
                const done = Boolean(completedCare[item.key]);
                return (
                  <div
                    key={item.key}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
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
                      onClick={() =>
                        setCompletedCare((c) => ({
                          ...c,
                          [item.key]: !c[item.key],
                        }))
                      }
                      className={`h-9 shrink-0 rounded-lg ${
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

          {/* Recent Family Moments — Strictly 3 Preview Posts + "See more" Button */}
          <section className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-card-heading font-semibold text-foreground">
                {t("feed.previewHeading")}
              </h2>
              <Link
                href="/social-feed"
                className="inline-flex items-center gap-1 text-caption font-medium text-primary hover:underline"
              >
                {nav("socialFeed")}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>

            <div className="space-y-4">
              {previewPosts.map((post) => {
                const avatarSrc = POST_AVATARS[post.author?.id];
                const photoSrc =
                  post.photo || POST_REAL_PHOTOS[post.id] || post.image?.src;
                const text = post.contentKey ? t(post.contentKey) : post.content;

                return (
                  <article
                    key={post.id}
                    className="overflow-hidden rounded-2xl bg-surface shadow-[0_1px_3px_rgba(38,33,42,0.07)] transition-shadow duration-150 hover:shadow-[0_4px_14px_rgba(38,33,42,0.08)]"
                  >
                    <div className="flex items-center gap-3 px-5 pt-4">
                      {avatarSrc ? (
                        <div className="relative size-9 shrink-0 overflow-hidden rounded-full">
                          <Image
                            src={avatarSrc}
                            alt={post.author?.name || ""}
                            fill
                            sizes="36px"
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <Avatar className="size-9 shrink-0">
                          <AvatarFallback className="bg-primary-soft text-timestamp font-semibold text-primary">
                            {post.author?.initials || "FM"}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-nav font-semibold text-foreground">
                          {post.author?.name}
                        </p>
                        <p className="text-timestamp text-muted-foreground">
                          {format.dateTime(new Date(post.createdAt), {
                            month: "short",
                            day: "numeric",
                          })}{" "}
                          · {t("feed.familyOnly")}
                        </p>
                      </div>
                    </div>

                    <p className="px-5 py-3 text-body text-foreground/95">
                      {text}
                    </p>

                    {photoSrc && (
                      <div className="relative aspect-[16/9] w-full bg-muted">
                        <Image
                          src={photoSrc}
                          alt={post.author?.name || ""}
                          fill
                          unoptimized={
                            photoSrc.startsWith("data:") ||
                            photoSrc.startsWith("blob:")
                          }
                          sizes="(max-width: 768px) 100vw, 720px"
                          className="object-cover"
                        />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {/* Clean "See more" Button -> /social-feed */}
            <div className="flex justify-center pt-1">
              <Button
                asChild
                variant="outline"
                className="min-h-11 rounded-xl border-border bg-surface px-6 font-medium shadow-[0_1px_2px_rgba(38,33,42,0.05)] hover:border-primary/40 hover:bg-primary-soft/30"
              >
                <Link href="/social-feed">
                  {t("feed.seeMoreButton")}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            </div>
          </section>
        </div>

        {/* OPEN RIGHT RAIL: Calm & Borderless */}
        <aside className="space-y-6 lg:sticky lg:top-20">
          {/* Waiting for You (Compact clickable links) */}
          {pending.length > 0 && (
            <section className="space-y-2.5 border-b border-border/75 pb-5">
              <div className="flex items-center justify-between">
                <h2 className="text-caption font-semibold text-muted-foreground">
                  {t("attention")}
                </h2>
                <Link
                  href="/notifications"
                  className="text-timestamp font-medium text-primary hover:underline"
                >
                  {t("seeAll")}
                </Link>
              </div>
              <div className="space-y-1.5">
                {pending.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    href={attentionHref(item)}
                    className="group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-caption transition-colors hover:bg-surface"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`size-1.5 shrink-0 rounded-full ${
                          item.important ? "bg-emergency" : "bg-primary"
                        }`}
                      />
                      <span className="truncate font-medium text-foreground">
                        {notificationTitle(item)}
                      </span>
                    </span>
                    <ArrowRight
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Upcoming Gatherings & Gentle Remembrance */}
          <section className="space-y-2.5 border-b border-border/75 pb-5">
            <h2 className="text-caption font-semibold text-muted-foreground">
              {t("rightRail.specialDaysTitle")}
            </h2>

            {DASHBOARD_EVENTS.slice(0, 1).map((item) => (
              <Link
                key={item.key}
                href="/events"
                className="flex items-start gap-2.5 rounded-xl p-2 transition-colors hover:bg-surface"
              >
                <CalendarDays
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-primary"
                />
                <div className="min-w-0">
                  <p className="text-caption font-medium text-foreground">
                    {t(`eventItems.${item.key}`)}
                  </p>
                  <p className="text-timestamp text-muted-foreground">
                    {t(`eventItems.${item.when}`)}
                  </p>
                </div>
              </Link>
            ))}

            <Link
              href="/memorial"
              className="flex items-start gap-2.5 rounded-xl bg-brand-accent-soft/65 p-2.5 transition-colors hover:bg-brand-accent-soft"
            >
              <BookHeart
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-brand-accent-foreground"
              />
              <div className="min-w-0">
                <p className="text-caption font-medium text-foreground">
                  {t("remembrance.title")}
                </p>
                <p className="text-timestamp text-muted-foreground">
                  {t("remembrance.subtitle")}
                </p>
              </div>
            </Link>
          </section>

          {/* Family Circle (Real Portraits + Tree & Messages) */}
          <section className="space-y-2 border-b border-border/75 pb-5">
            <div className="flex items-center justify-between pb-1">
              <h2 className="text-caption font-semibold text-muted-foreground">
                {t("rightRail.contactsTitle")}
              </h2>
              <Link
                href="/family-tree"
                className="inline-flex items-center gap-1 text-timestamp font-medium text-primary hover:underline"
              >
                <Network aria-hidden="true" className="size-3.5" />
                {nav("familyTree")}
              </Link>
            </div>

            {FAMILY_CIRCLE.map((person) => (
              <Link
                key={person.id}
                href="/messages"
                className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-surface"
              >
                <div className="relative size-9 shrink-0 overflow-hidden rounded-full">
                  <Image
                    src={person.avatar}
                    alt={person.name}
                    fill
                    sizes="36px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-caption font-medium text-foreground">
                    {person.name}
                  </p>
                  <p className="text-timestamp text-muted-foreground">
                    {t(person.roleKey)}
                  </p>
                </div>
                <MessagesSquare
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-muted-foreground/70"
                />
              </Link>
            ))}
          </section>

          {/* Quiet Safety & Legacy Shortcuts */}
          <section className="space-y-2">
            <Link
              href="/emergency-bridge"
              className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3.5 py-2.5 text-caption font-medium text-foreground shadow-[0_1px_2px_rgba(38,33,42,0.05)] transition-colors hover:bg-primary-soft/35"
            >
              <span className="flex items-center gap-2">
                <QrCode aria-hidden="true" className="size-4 text-primary" />
                {nav("emergencyBridge")}
              </span>
              <ArrowRight aria-hidden="true" className="size-3.5 text-muted-foreground" />
            </Link>

            <Link
              href="/death-vault"
              className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3.5 py-2.5 text-caption font-medium text-foreground shadow-[0_1px_2px_rgba(38,33,42,0.05)] transition-colors hover:bg-brand-accent-soft/50"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck
                  aria-hidden="true"
                  className="size-4 text-brand-accent-foreground"
                />
                {nav("deathVault")}
              </span>
              <ArrowRight aria-hidden="true" className="size-3.5 text-muted-foreground" />
            </Link>
          </section>
        </aside>
      </div>
    </main>
  );
}
