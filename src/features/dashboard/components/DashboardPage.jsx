"use client";

import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import {
  ArrowUpRight,
  BookHeart,
  CalendarDays,
  HeartHandshake,
  Network,
  QrCode,
  Siren,
  Sparkles,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useDemoUser } from "@/features/auth/hooks/useDemoUser";
import { useNotifications } from "@/features/notifications/context/NotificationContext";
import {
  DASHBOARD_ACTIVITY,
  DASHBOARD_EVENTS,
  DASHBOARD_SCHEDULE,
} from "@/mocks/application";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const SPOTLIGHT_PORTRAITS = [
  { name: "Humayun Ahmed", src: "/images/family/Humayun_ahmed_gen3.jpg" },
  { name: "Aysha Foyez", src: "/images/family/Aysha_foyez_gen2.jpg" },
  { name: "Faizur Rahman", src: "/images/family/Faizur_Rahman_Ahmed_gen2.jpg" },
  { name: "Nuhash Humayun", src: "/images/family/Nuhash_humayun_gen4.png" },
  { name: "Zafar Iqbal", src: "/images/family/Muhammed_Zafar_Iqbal_gen3.jpg" },
];

function SectionCard({ title, action, className = "", children }) {
  return (
    <Card
      className={`min-w-0 overflow-hidden rounded-3xl border border-border/80 bg-surface/95 shadow-[var(--elevation-small)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--elevation-medium)] ${className}`}
    >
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

function SmallLink({ href, children, light = false }) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-10 items-center gap-1 rounded-lg text-caption font-semibold transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-ring ${
        light ? "text-[#e5bf91] hover:text-white" : "text-primary"
      }`}
    >
      {children}
      <ArrowUpRight aria-hidden="true" className="size-4" />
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
    <main id="main-content" className="space-y-6 pb-8">
      {/* Cinematic Photographic Hero Banner */}
      <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#1a1122] text-white shadow-[var(--elevation-large)]">
        <Image
          src="/images/scenes/hero-family.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 1200px"
          className="object-cover object-center opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#170f1f]/95 via-[#241632]/82 to-[#170f1f]/35"
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c49a6c]/40 bg-white/10 px-3 py-1 text-timestamp font-semibold tracking-wider text-[#e5bf91] backdrop-blur-md">
              <Sparkles aria-hidden="true" className="size-3.5" />
              {t("eyebrow")}
            </span>
            <p className="text-nav text-white/80">
              {t("greeting", { name: user?.firstName || "Demo" })}
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {t("title")}
            </h1>
            <p className="text-body text-white/80">{t("description")}</p>
            <p className="text-timestamp text-white/60">{t("demoNotice")}</p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button
              asChild
              size="sm"
              className="rounded-xl bg-[#c49a6c] font-semibold text-[#1a1122] shadow-md hover:bg-[#d4ae82]"
            >
              <Link href="/family-tree">
                <Network aria-hidden="true" className="size-4" />
                {nav("familyTree")}
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="rounded-xl border-white/25 bg-white/10 text-white backdrop-blur-md hover:bg-white/20 hover:text-white"
            >
              <Link href="/emergency-bridge">
                <QrCode aria-hidden="true" className="size-4" />
                {nav("emergencyBridge")}
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="rounded-xl border-white/25 bg-white/10 text-white backdrop-blur-md hover:bg-white/20 hover:text-white"
            >
              <Link href="/memorial">
                <BookHeart aria-hidden="true" className="size-4" />
                {nav("memorial")}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Editorial Bento Grid */}
      <div className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {/* Needs Your Attention */}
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
                  className={`rounded-2xl border border-l-4 p-4 transition-all duration-150 hover:-translate-y-0.5 ${
                    item.important
                      ? "border-emergency/35 border-l-emergency bg-emergency-soft/90"
                      : "border-border/80 border-l-primary bg-secondary-surface/70 hover:bg-secondary-surface"
                  }`}
                >
                  <p className="text-nav font-semibold">
                    {notificationTitle(item)}
                  </p>
                  <p className="mt-1 text-caption text-muted-foreground">
                    {notificationDescription(item)}
                  </p>
                  <p
                    className={`mt-2.5 text-timestamp font-semibold ${
                      item.important ? "text-emergency" : "text-primary"
                    }`}
                  >
                    {item.important ? t("urgent") : t("pending")}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">{t("noAttention")}</p>
          )}
        </SectionCard>

        {/* Today's Schedule (Timeline Rail) */}
        <SectionCard title={t("schedule")}>
          <div className="relative space-y-5 pl-5 before:absolute before:bottom-2 before:left-1.5 before:top-2 before:w-px before:bg-border">
            {DASHBOARD_SCHEDULE.map((item, idx) => (
              <div key={item.key} className="relative">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[1.22rem] top-1.5 size-2.5 rounded-full ring-4 ring-surface ${
                    idx === 0 ? "bg-[#c49a6c]" : "bg-primary"
                  }`}
                />
                <span className="text-timestamp font-semibold text-primary">
                  {format.dateTime(new Date(item.time), "time")}
                </span>
                <p className="mt-0.5 text-nav font-semibold">
                  {t(`scheduleItems.${item.key}`)}
                </p>
                <p className="text-caption text-muted-foreground">
                  {t(`scheduleItems.${item.key}Description`)}
                </p>
              </div>
            ))}
          </div>
        </SectionCard>

        {/* Dark Cinematic Family Spotlight Card */}
        <article className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#23172e] via-[#2f1e3f] to-[#191122] p-6 text-white shadow-[var(--elevation-medium)] transition-all duration-200 hover:-translate-y-0.5">
          <Image
            src="/images/editorial/heritage-roots.webp"
            alt=""
            fill
            sizes="420px"
            className="object-cover opacity-15"
          />
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-section font-semibold text-white">
                {t("overview")}
              </h2>
              <Network aria-hidden="true" className="size-5 text-[#e5bf91]" />
            </div>

            <div className="flex -space-x-3">
              {SPOTLIGHT_PORTRAITS.map((person) => (
                <div
                  key={person.name}
                  className="relative size-11 overflow-hidden rounded-full border-2 border-[#23172e] bg-[#3a264d] shadow-md"
                >
                  <Image
                    src={person.src}
                    alt={person.name}
                    fill
                    sizes="44px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>

            <p className="text-body text-white/80">{t("familySummary")}</p>
            <p className="text-caption text-white/65">{t("treeSummary")}</p>
          </div>

          <div className="relative z-10 mt-5 border-t border-white/15 pt-3">
            <SmallLink href="/family-tree" light>
              {nav("familyTree")}
            </SmallLink>
          </div>
        </article>

        {/* Family Care Editorial Photo Card */}
        <article className="flex flex-col overflow-hidden rounded-3xl border border-border/80 bg-surface/95 shadow-[var(--elevation-small)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--elevation-medium)]">
          <div className="relative h-28 w-full overflow-hidden">
            <Image
              src="/images/scenes/care.jpg"
              alt=""
              fill
              sizes="420px"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#1c1324]/85 via-[#1c1324]/30 to-transparent"
            />
            <div className="absolute bottom-3 left-5 flex items-center gap-2 text-white">
              <HeartHandshake aria-hidden="true" className="size-5 text-[#e5bf91]" />
              <h2 className="text-card-heading font-semibold">{t("care")}</h2>
            </div>
          </div>
          <div className="flex flex-1 flex-col justify-between gap-3 p-5">
            <div className="space-y-1.5">
              <p className="text-body text-muted-foreground">{t("careSummary")}</p>
              <p className="text-caption font-semibold text-primary">
                {t("carePending")}
              </p>
            </div>
            <SmallLink href="/family-care">{nav("familyCare")}</SmallLink>
          </div>
        </article>

        {/* Emergency Status Card */}
        <SectionCard title={t("emergency")}>
          <div
            className={`rounded-2xl border p-4 ${
              emergency
                ? "border-emergency/50 bg-emergency-soft"
                : "bg-secondary-surface"
            }`}
          >
            <div className="flex items-center gap-2">
              <Siren
                aria-hidden="true"
                className={`size-5 ${
                  emergency ? "text-emergency" : "text-muted-foreground"
                }`}
              />
              {emergency && (
                <span className="size-2 animate-pulse rounded-full bg-emergency" />
              )}
            </div>
            <p className="mt-3 text-nav font-semibold">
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

        {/* Events Editorial Card */}
        <article className="flex flex-col overflow-hidden rounded-3xl border border-border/80 bg-surface/95 shadow-[var(--elevation-small)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--elevation-medium)]">
          <div className="relative h-24 w-full overflow-hidden">
            <Image
              src="/images/editorial/festival-lights.jpg"
              alt=""
              fill
              sizes="420px"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#1c1324]/85 via-[#1c1324]/30 to-transparent"
            />
            <div className="absolute bottom-3 left-5 flex items-center gap-2 text-white">
              <CalendarDays aria-hidden="true" className="size-5 text-[#e5bf91]" />
              <h2 className="text-card-heading font-semibold">{t("events")}</h2>
            </div>
          </div>
          <div className="flex flex-1 flex-col justify-between gap-3 p-5">
            <div className="space-y-2.5">
              {DASHBOARD_EVENTS.map((item) => (
                <div
                  key={item.key}
                  className="rounded-xl bg-secondary-surface/80 px-3.5 py-2.5"
                >
                  <p className="text-nav font-semibold">
                    {t(`eventItems.${item.key}`)}
                  </p>
                  <p className="text-caption text-muted-foreground">
                    {t(`eventItems.${item.when}`)}
                  </p>
                </div>
              ))}
            </div>
            <SmallLink href="/events">{t("seeAll")}</SmallLink>
          </div>
        </article>

        {/* Family Activity */}
        <SectionCard
          title={t("activity")}
          className="md:col-span-2"
          action={
            <SmallLink href="/social-feed">{nav("socialFeed")}</SmallLink>
          }
        >
          <div className="space-y-3">
            {DASHBOARD_ACTIVITY.map((item) => (
              <p
                key={item.key}
                className="border-b pb-3 text-nav last:border-0 last:pb-0"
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
