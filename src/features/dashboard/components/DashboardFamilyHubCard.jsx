"use client";

import { useFormatter, useTranslations } from "next-intl";
import {
  ArrowRight,
  BookHeart,
  CalendarDays,
  MessagesSquare,
  Network,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function DashboardFamilyHubCard({
  familyCircleItems,
  dbUpcomingEvent,
  memorialSummary = null,
}) {
  const t = useTranslations("Dashboard");
  const nav = useTranslations("AppNav");
  const format = useFormatter();
  const memorialTitle = memorialSummary?.publishedMemorial?.displayName
    ? t("remembrance.honoring", {
        name: memorialSummary.publishedMemorial.displayName,
      })
    : memorialSummary?.hasOwnArchive
      ? t("remembrance.ownArchiveTitle")
      : t("remembrance.emptyTitle");

  return (
    <section className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2.5 text-card-heading font-semibold text-foreground">
            <span className="flex size-8 items-center justify-center rounded-lg bg-success-soft text-success">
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

        {familyCircleItems.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border bg-secondary-surface/40 p-4 text-center text-caption text-muted-foreground">
            {t("emptyFamilyCircle")}
          </p>
        ) : (
          <div className="mt-3.5 flex items-center gap-3.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {familyCircleItems.map((person) => {
              const href = person.linkedUserId
                ? `/messages?userId=${encodeURIComponent(person.linkedUserId)}`
                : "/family-tree";
              const yearLabel = person.birthYear
                ? format.number(person.birthYear, { useGrouping: false })
                : "";
              return (
                <Tooltip key={person.id}>
                  <TooltipTrigger asChild>
                    <Link
                      href={href}
                      className="group flex min-w-14 shrink-0 flex-col items-center gap-1"
                    >
                      <div className="relative size-11">
                        <MemberAvatar
                          person={{ name: person.name, avatar: person.avatar }}
                          className="size-11 border-2 border-primary/20 text-xs transition-colors group-hover:border-primary"
                          sizes="44px"
                        />
                        {person.online && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-card bg-success"
                          />
                        )}
                      </div>
                      <span className="max-w-20 truncate text-timestamp font-medium text-muted-foreground group-hover:text-foreground">
                        {person.name.split(" ")[0]}
                      </span>
                      {yearLabel && (
                        <span className="text-[0.65rem] text-muted-foreground/80">
                          {yearLabel}
                        </span>
                      )}
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent>
                    {person.name}
                    {yearLabel ? ` · ${yearLabel}` : ""}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid gap-2 border-t border-border pt-3.5 sm:grid-cols-2">
        <Link
          href="/events"
          className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary-surface/55 p-3 transition-colors hover:border-primary/40"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-warning-soft text-warning">
            <CalendarDays aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-caption font-semibold text-foreground">
              {dbUpcomingEvent ? dbUpcomingEvent.name : t("noUpcomingEvent")}
            </p>
            <p className="truncate text-timestamp text-muted-foreground">
              {dbUpcomingEvent
                ? format.dateTime(new Date(dbUpcomingEvent.startAt), "short")
                : nav("events")}
            </p>
          </div>
        </Link>

        <Link
          href="/memorial"
          className="flex items-start gap-2.5 rounded-xl border border-brand-accent/35 bg-brand-accent-soft/75 p-3 transition-colors hover:bg-brand-accent-soft"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <BookHeart aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-caption font-semibold text-foreground">
              {memorialTitle}
            </p>
            <p className="truncate text-timestamp text-muted-foreground">
              {nav("memorial")}
            </p>
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
        <Link
          href="/emergency-bridge"
          className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-timestamp font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft/35"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-destructive/12 text-destructive">
              <QrCode aria-hidden="true" className="size-3.5" />
            </span>
            <span className="truncate">{nav("emergencyBridge")}</span>
          </span>
          <ArrowRight aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
        </Link>

        <Link
          href="/death-vault"
          className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-timestamp font-semibold text-foreground transition-colors hover:border-brand-accent/45 hover:bg-brand-accent-soft/45"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-accent-soft text-brand-accent-foreground">
              <ShieldCheck aria-hidden="true" className="size-3.5" />
            </span>
            <span className="truncate">{nav("deathVault")}</span>
          </span>
          <ArrowRight aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
        </Link>
      </div>
    </section>
  );
}
