"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  ArrowRight,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  Droplet,
  HeartHandshake,
  MessageSquare,
  MoreHorizontal,
  Phone,
  Pill,
  PlusSquare,
  Stethoscope,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EMERGENCY_MEMBERS } from "@/mocks/emergency";
import { canManageEmergency } from "@/features/emergency/utils/emergency";

const MEMBER_AVATARS = {
  "member-amina": "/images/family/Aysha_foyez_gen2.jpg",
  "member-tariq": "/images/family/Humayun_ahmed_gen3.jpg",
  "member-farah": "/images/family/Guliketin_gen3.png",
  "member-jalal": "/images/family/Muhammed_Zafar_Iqbal_gen3.jpg",
  "demo-user-001": "/images/family/Ahsan_Habib_gen3.jpg",
};

const CATEGORY_STYLES = {
  hospital: {
    pill: "bg-red-500/12 text-red-700 border-red-200 dark:text-red-300 dark:border-red-900",
    arrow: "text-red-600",
    icon: PlusSquare,
  },
  accident: {
    pill: "bg-amber-500/15 text-amber-800 border-amber-200 dark:text-amber-300 dark:border-amber-900",
    arrow: "text-amber-600",
    icon: Car,
  },
  medicine: {
    pill: "bg-sky-500/15 text-sky-700 border-sky-200 dark:text-sky-300 dark:border-sky-900",
    arrow: "text-sky-600",
    icon: Pill,
  },
  blood: {
    pill: "bg-rose-500/12 text-rose-700 border-rose-200 dark:text-rose-300 dark:border-rose-900",
    arrow: "text-emerald-600",
    icon: Droplet,
  },
  default: {
    pill: "bg-primary-soft text-primary border-primary/25",
    arrow: "text-primary",
    icon: Stethoscope,
  },
};

export function EmergencyCard({
  emergency,
  memberId,
  onOpen,
  onEdit,
  onCancel,
  onResolve,
}) {
  const t = useTranslations("EmergencyFeed");
  const locale = useLocale();

  const baseVotes =
    emergency.priority === "critical"
      ? 24
      : emergency.priority === "urgent"
        ? 17
        : emergency.priority === "high"
          ? 11
          : 8;

  const [voteDelta, setVoteDelta] = useState(0);
  const [helping, setHelping] = useState(false);

  const votes = baseVotes + voteDelta;
  const need = [
    ...emergency.slots
      .filter((slot) => slot.status !== "cancelled")
      .map((slot) => slot.capacity),
    ...emergency.tasks
      .filter((task) => task.status !== "cancelled")
      .map((task) => task.required),
  ].reduce((sum, item) => sum + item, 0);

  const covered = [
    ...emergency.slots
      .filter((slot) => slot.status !== "cancelled")
      .map(
        (slot) =>
          slot.volunteers.filter((person) => person.status === "accepted")
            .length
      ),
    ...emergency.tasks
      .filter((task) => task.status !== "cancelled")
      .map((task) =>
        task.status === "completed"
          ? task.required
          : task.volunteers.filter((person) => person.status === "accepted")
              .length
      ),
  ].reduce((sum, item) => sum + item, 0);

  const percent = need ? Math.min(100, Math.round((covered / need) * 100)) : 0;
  const critical =
    emergency.priority === "critical" && emergency.lifecycle === "active";

  const coordinator = EMERGENCY_MEMBERS.find(
    (person) => person.id === emergency.coordinatorId
  );
  const avatarSrc =
    MEMBER_AVATARS[emergency.coordinatorId] ||
    "/images/family/Aysha_foyez_gen2.jpg";

  const catStyle =
    CATEGORY_STYLES[emergency.category] || CATEGORY_STYLES.default;
  const CatIcon = catStyle.icon;

  const date = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(emergency.updatedAt));

  const roleChips = [
    ...emergency.slots.filter((s) => s.status !== "cancelled").map((s) => s.title),
    ...emergency.tasks.filter((tk) => tk.status !== "cancelled").map((tk) => tk.title),
  ].slice(0, 3);

  const responseCount =
    (emergency.updates?.length || 0) + (emergency.comments?.length || 0);

  const primaryCtaLabel =
    emergency.category === "blood"
      ? t("cardUi.iCanDonate")
      : emergency.category === "medicine"
        ? t("cardUi.callNow")
        : t("cardUi.iCanHelp");

  const PrimaryIcon =
    emergency.category === "blood"
      ? Droplet
      : emergency.category === "medicine"
        ? Phone
        : HeartHandshake;

  function handleHelpClick() {
    const next = !helping;
    setHelping(next);
    if (next) toast.success(t("cardUi.helpingToast"));
  }

  return (
    <article
      className={`overflow-hidden rounded-2xl border transition-shadow hover:shadow-md ${
        critical
          ? "border-red-300/80 bg-red-50/45 dark:border-red-900/60 dark:bg-red-950/20"
          : "border-border bg-surface shadow-xs"
      }`}
    >
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
        {/* LEFT RAIL: Priority Boost Votes */}
        <div className="flex flex-row items-center gap-1.5 sm:w-11 sm:flex-col sm:gap-0.5 sm:pt-1">
          <button
            type="button"
            onClick={() => setVoteDelta((d) => (d === 1 ? 0 : 1))}
            aria-label={t("cardUi.boostUrgency")}
            aria-pressed={voteDelta === 1}
            className={`flex size-7 items-center justify-center rounded-lg transition-colors hover:bg-secondary-surface ${
              voteDelta === 1 ? catStyle.arrow : "text-muted-foreground"
            }`}
          >
            <ChevronUp aria-hidden="true" className="size-5" />
          </button>
          <span className="text-nav font-bold tabular-nums text-foreground">
            {votes}
          </span>
          <button
            type="button"
            onClick={() => setVoteDelta((d) => (d === -1 ? 0 : -1))}
            aria-label={t("cardUi.lowerUrgency")}
            aria-pressed={voteDelta === -1}
            className={`flex size-7 items-center justify-center rounded-lg transition-colors hover:bg-secondary-surface ${
              voteDelta === -1 ? "text-primary" : "text-muted-foreground"
            }`}
          >
            <ChevronDown aria-hidden="true" className="size-5" />
          </button>
        </div>

        {/* CENTER CONTENT */}
        <div className="min-w-0 flex-1 space-y-2.5">
          {/* Author Row */}
          <div className="flex items-center gap-2.5">
            <div className="relative size-8 shrink-0 overflow-hidden rounded-full border border-border">
              <Image
                src={avatarSrc}
                alt={coordinator?.name || t("you")}
                fill
                sizes="32px"
                className="object-cover"
              />
            </div>
            <p className="truncate text-caption text-muted-foreground">
              <strong className="font-semibold text-foreground">
                {coordinator?.name || t("you")}
              </strong>{" "}
              · <time dateTime={emergency.updatedAt}>{date}</time>
            </p>
            {canManageEmergency(emergency, memberId) &&
              emergency.lifecycle === "active" && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="ml-auto size-7 rounded-lg"
                      aria-label={t("emergencyOptions")}
                    >
                      <MoreHorizontal aria-hidden="true" className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={onEdit}>
                      {t("editEmergency")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={onResolve}>
                      {t("resolveEmergency")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={onCancel}>
                      {t("cancelEmergency")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
          </div>

          {/* Title & Description */}
          <div>
            <button
              type="button"
              onClick={onOpen}
              className="text-left text-card-heading font-bold tracking-tight text-foreground transition-colors hover:text-primary"
            >
              {emergency.title}
            </button>
            <p className="mt-1 line-clamp-2 text-caption leading-relaxed text-muted-foreground">
              {emergency.description}
            </p>
          </div>

          {/* Needed Role Chips */}
          {roleChips.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {roleChips.map((chip, idx) => (
                <span
                  key={`${chip}-${idx}`}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.72rem] font-medium ${
                    idx === 0 && critical
                      ? "bg-red-500/12 text-red-700 dark:text-red-300"
                      : "bg-secondary-surface text-foreground"
                  }`}
                >
                  {chip}
                </span>
              ))}
            </div>
          )}

          {/* Green Responsibility Progress Bar */}
          {need > 0 && (
            <div className="flex items-center gap-2.5 pt-1">
              <span className="shrink-0 text-timestamp font-semibold text-foreground">
                {t("coveredCount", { covered, needed: need })}
              </span>
              <div className="h-2.5 min-w-20 flex-1 overflow-hidden rounded-full bg-secondary-surface">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <span className="shrink-0 text-timestamp font-semibold tabular-nums text-muted-foreground">
                {percent}%
              </span>
            </div>
          )}

          {/* Footer Counts */}
          <div className="flex flex-wrap items-center gap-4 pt-1 text-timestamp text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare aria-hidden="true" className="size-3.5" />
              {locale === "en" && responseCount === 1
                ? "1 Response"
                : t("cardUi.responsesCount", { count: responseCount })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UsersRound aria-hidden="true" className="size-3.5" />
              {locale === "en" && emergency.participants.length === 1
                ? "1 family member involved"
                : t("participantCount", { count: emergency.participants.length })}
            </span>
          </div>
        </div>

        {/* RIGHT ACTION COLUMN: Category Badge + 2 Stacked CTAs */}
        <div className="flex shrink-0 flex-col items-stretch gap-2 sm:w-44 sm:items-end">
          <span
            className={`inline-flex items-center justify-center gap-1.5 self-start rounded-full border px-3 py-1 text-[0.72rem] font-semibold sm:self-end ${catStyle.pill}`}
          >
            <CatIcon aria-hidden="true" className="size-3.5" />
            {t(`categories.${emergency.category}`)}
          </span>

          {emergency.lifecycle === "active" && (
            <Button
              type="button"
              size="sm"
              variant={helping ? "secondary" : "default"}
              onClick={handleHelpClick}
              className={`mt-1 h-9 w-full rounded-xl font-semibold ${
                helping ? "bg-success-soft text-success hover:bg-success-soft" : ""
              }`}
            >
              {helping ? (
                <Check aria-hidden="true" className="size-4" />
              ) : (
                <PrimaryIcon aria-hidden="true" className="size-4" />
              )}
              {helping ? t("cardUi.helping") : primaryCtaLabel}
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onOpen}
            className="h-9 w-full rounded-xl font-medium"
          >
            {t("cardUi.viewDetails")}
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Button>
        </div>
      </div>
    </article>
  );
}
