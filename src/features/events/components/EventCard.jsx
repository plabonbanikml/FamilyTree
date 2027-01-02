"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { CalendarDays, Clock3, Copy, MapPin, MoreHorizontal, Pencil, Trash2, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import {
  findEventMember,
  formatLocalizedNumber,
  getDefaultCover,
} from "@/features/events/utils/events";

export function EventCard({
  event,
  members = [],
  onOpen,
  onEdit,
  onDuplicate,
  onRequestCancel,
  compact = false,
  locale,
  canManage = false,
}) {
  const t = useTranslations("Events");
  const start = new Date(event.start);
  const day = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-US", { day: "2-digit" }).format(start);
  const month = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-US", { month: "short" }).format(start);
  const date = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-US", {
    month: "short",
    day: "numeric",
    weekday: "short",
  }).format(start);
  const time = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(start);
  const coverSrc = event.cover || getDefaultCover(event.category);
  const guests = Array.isArray(event.guests) ? event.guests : [];

  return (
    <Card className={`group overflow-hidden rounded-2xl border border-border bg-surface shadow-2xs transition-all hover:border-primary/40 hover:shadow-sm ${compact ? "flex" : ""}`}>
      <button
        type="button"
        onClick={onOpen}
        className={`${compact ? "w-28 shrink-0" : "block w-full"} relative overflow-hidden bg-secondary-surface text-left focus-visible:outline-2 focus-visible:outline-ring`}
      >
        <div className={`relative w-full ${compact ? "h-full min-h-32" : "h-36 sm:h-40"}`}>
          <Image
            src={coverSrc}
            alt={event.name}
            fill
            sizes="(max-width: 768px) 100vw, 420px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            unoptimized={coverSrc.startsWith("data:") || coverSrc.startsWith("blob:")}
          />
        </div>
        {/* Semantic Dark-Mode-Safe Date Badge */}
        <span className="absolute left-3 top-3 flex size-11 flex-col items-center justify-center rounded-xl border border-border bg-surface/95 text-center shadow-xs backdrop-blur-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-primary">{month}</span>
          <span className="text-sm font-bold leading-none text-foreground">{day}</span>
        </span>
      </button>

      <div className={`min-w-0 flex-1 p-4 ${compact ? "sm:p-5" : ""}`}>
        <div className="flex items-start justify-between gap-2">
          <button type="button" onClick={onOpen} className="min-w-0 text-left">
            <span className="block text-sm font-bold leading-snug text-foreground group-hover:text-primary">
              {event.name}
            </span>
            <span className="mt-1.5 flex flex-wrap gap-1.5">
              <Badge variant="secondary" className="rounded-full text-[11px]">
                {t(`categories.${event.category}`)}
              </Badge>
              <Badge variant="outline" className="rounded-full text-[11px]">
                {t(event.mode === "planned" ? "plannedEvent" : "simpleEvent")}
              </Badge>
            </span>
          </button>

          {canManage && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="ghost" size="icon-sm" className="shrink-0" aria-label={t("eventOptions")}>
                  <MoreHorizontal aria-hidden="true" className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => onEdit?.(event)}>
                  <Pencil aria-hidden="true" className="size-3.5" />
                  {t("editEvent")}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onDuplicate?.(event)}>
                  <Copy aria-hidden="true" className="size-3.5" />
                  {t("duplicateEvent")}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => onRequestCancel?.(event)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />
                  {t("cancelEvent")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {event.description || t("noDescriptionShort")}
        </p>

        <div className="mt-3.5 grid gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
          <span className="flex items-center gap-1.5">
            <CalendarDays aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
            {date}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock3 aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
            {event.allDay ? t("allDay") : time}
          </span>
          {event.location && (
            <span className="flex items-center gap-1.5 sm:col-span-2">
              <MapPin aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
              <span className="truncate">{event.location}</span>
            </span>
          )}
        </div>

        <div className="mt-3.5 flex items-center justify-between border-t border-border pt-3">
          <div className="flex -space-x-1.5">
            {guests.slice(0, 4).map((guest, idx) => {
              const guestId = typeof guest === "string" ? guest : guest.id;
              const guestName = (typeof guest === "object" && guest?.name) || "";
              const lookupId =
                typeof guest === "object"
                  ? guest.userId || guest.personId || guestId
                  : guestId;
              const person = findEventMember(members, lookupId);
              const displayName = guestName || person?.name || t("familyMember");
              const avatar =
                person?.avatar || (typeof guest === "object" ? guest?.avatar : null) || null;
              return (
                <span
                  key={guestId || `guest-${idx}`}
                  title={displayName}
                  className="inline-flex rounded-full border-2 border-surface"
                >
                  <MemberAvatar
                    person={{ name: displayName, avatar }}
                    variant="compact"
                    sizeClass="size-7 text-[10px]"
                    sizes="28px"
                  />
                </span>
              );
            })}
            {guests.length > 4 && (
              <span className="flex size-7 items-center justify-center rounded-full border-2 border-surface bg-secondary-surface text-[10px] font-semibold text-foreground">
                +{formatLocalizedNumber(guests.length - 4, locale)}
              </span>
            )}
          </div>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <UsersRound aria-hidden="true" className="size-3.5" />
            {t("guestCount", { count: formatLocalizedNumber(guests.length, locale) })}
          </span>
        </div>
      </div>
    </Card>
  );
}
