"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import {
  ArrowRight,
  Car,
  ChevronDown,
  ChevronUp,
  Droplet,
  HeartHandshake,
  MapPin,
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { canManageEmergency } from "@/features/emergency/utils/emergency";

const CATEGORY_STYLES = {
  hospital: {
    pill: "bg-destructive/12 text-destructive border-destructive/25",
    icon: PlusSquare,
  },
  accident: {
    pill: "bg-warning-soft text-warning border-warning/30",
    icon: Car,
  },
  medicine: {
    pill: "bg-primary-soft text-primary border-primary/25",
    icon: Pill,
  },
  blood: {
    pill: "bg-destructive/12 text-destructive border-destructive/25",
    icon: Droplet,
  },
  default: {
    pill: "bg-primary-soft text-primary border-primary/25",
    icon: Stethoscope,
  },
};

export function EmergencyCard({
  emergency,
  currentUserId,
  onOpen,
  onCancel,
  onResolve,
  onBoostUrgency,
}) {
  const t = useTranslations("EmergencyFeed");
  const format = useFormatter();
  const [confirmCancel, setConfirmCancel] = useState(false);

  const slots = (emergency.slots || []).filter((s) => s.status !== "cancelled");
  const tasks = emergency.tasks || [];

  const need =
    slots.reduce((sum, s) => sum + Number(s.capacity || 0), 0) + tasks.length;
  const covered =
    slots.reduce(
      (sum, s) => sum + (Array.isArray(s.volunteers) ? s.volunteers.length : 0),
      0
    ) +
    tasks.filter(
      (task) =>
        task.status === "done" ||
        task.status === "claimed" ||
        task.status === "completed"
    ).length;

  const percent = need ? Math.min(100, Math.round((covered / need) * 100)) : 0;
  const critical =
    emergency.priority === "critical" && emergency.lifecycle === "active";
  const manage = canManageEmergency(emergency, currentUserId);

  const catStyle =
    CATEGORY_STYLES[emergency.category] || CATEGORY_STYLES.default;
  const CatIcon = catStyle.icon;

  const responseCount =
    (emergency.updates?.length || 0) + (emergency.comments?.length || 0);

  const roleChips = [
    ...slots.map((s) => s.title),
    ...tasks.map((tk) => tk.title),
  ].slice(0, 3);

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

  return (
    <article
      className={`overflow-hidden rounded-2xl border transition-shadow hover:shadow-md ${
        critical
          ? "border-destructive/35 bg-destructive/5"
          : "border-border bg-card shadow-xs"
      }`}
    >
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
        {/* LEFT RAIL: Urgency Score */}
        <div className="flex flex-row items-center gap-1.5 sm:w-11 sm:flex-col sm:gap-0.5 sm:pt-1">
          <button
            type="button"
            onClick={() => onBoostUrgency?.(emergency.id, 1)}
            aria-label={t("cardUi.boostUrgency")}
            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary-surface hover:text-destructive"
          >
            <ChevronUp aria-hidden="true" className="size-5" />
          </button>
          <span className="text-nav font-bold tabular-nums text-foreground">
            {format.number(emergency.urgencyScore ?? 0)}
          </span>
          <button
            type="button"
            onClick={() => onBoostUrgency?.(emergency.id, -1)}
            aria-label={t("cardUi.lowerUrgency")}
            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary-surface hover:text-primary"
          >
            <ChevronDown aria-hidden="true" className="size-5" />
          </button>
        </div>

        {/* CENTER CONTENT */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <MemberAvatar
              person={{
                name: emergency.authorName,
                avatar: emergency.authorAvatar || null,
              }}
              variant="compact"
              sizeClass="size-8 text-[0.7rem]"
              sizes="32px"
            />
            <p className="min-w-0 truncate text-caption text-muted-foreground">
              <strong className="font-semibold text-foreground">
                {emergency.authorName}
              </strong>{" "}
              ·{" "}
              <time dateTime={emergency.updatedAt}>
                {format.dateTime(new Date(emergency.updatedAt), "short")} ·{" "}
                {format.dateTime(new Date(emergency.updatedAt), "time")}
              </time>
            </p>
            {manage && emergency.lifecycle === "active" && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="ml-auto size-7 shrink-0 rounded-lg"
                    aria-label={t("emergencyOptions")}
                  >
                    <MoreHorizontal aria-hidden="true" className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={onResolve}>
                    {t("resolveEmergency")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onSelect={() => setConfirmCancel(true)}
                  >
                    {t("cancelEmergency")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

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
            {emergency.location && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-timestamp text-muted-foreground">
                <MapPin aria-hidden="true" className="size-3.5 text-primary" />
                {emergency.location}
              </p>
            )}
          </div>

          {roleChips.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {roleChips.map((chip, idx) => (
                <span
                  key={`${chip}-${idx}`}
                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-[0.72rem] font-medium ${
                    idx === 0 && critical
                      ? "bg-destructive/12 text-destructive"
                      : "bg-secondary-surface text-foreground"
                  }`}
                >
                  {chip}
                </span>
              ))}
            </div>
          )}

          {need > 0 && (
            <div className="flex items-center gap-2.5 pt-1">
              <span className="shrink-0 text-timestamp font-semibold text-foreground">
                {t("coveredCount", {
                  covered: format.number(covered),
                  needed: format.number(need),
                })}
              </span>
              <div className="h-2.5 min-w-16 flex-1 overflow-hidden rounded-full bg-secondary-surface">
                <div
                  className="h-full rounded-full bg-success transition-all duration-300"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <span className="shrink-0 text-timestamp font-semibold tabular-nums text-muted-foreground">
                {format.number(percent)}%
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-1 text-timestamp text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare aria-hidden="true" className="size-3.5" />
              {t("cardUi.responsesCount", {
                count: responseCount,
              })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UsersRound aria-hidden="true" className="size-3.5" />
              {t("participantCount", {
                count: (emergency.participants || []).length,
              })}
            </span>
          </div>
        </div>

        {/* RIGHT ACTION COLUMN */}
        <div className="flex shrink-0 flex-col items-stretch gap-2 sm:w-44 sm:items-end">
          <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
            {emergency.bloodGroup && (
              <span className="inline-flex items-center rounded-full border border-destructive/30 bg-destructive/12 px-2.5 py-1 text-[0.72rem] font-bold text-destructive">
                {emergency.bloodGroup}
              </span>
            )}
            <span
              className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-1 text-[0.72rem] font-semibold whitespace-nowrap ${catStyle.pill}`}
            >
              <CatIcon aria-hidden="true" className="size-3.5" />
              {t(`categories.${emergency.category}`)}
            </span>
          </div>

          {emergency.lifecycle === "active" && (
            <Button
              type="button"
              size="sm"
              onClick={onOpen}
              className="mt-1 h-9 w-full rounded-xl font-semibold whitespace-nowrap"
            >
              <PrimaryIcon aria-hidden="true" className="size-4 shrink-0" />
              {primaryCtaLabel}
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onOpen}
            className="h-9 w-full rounded-xl font-medium whitespace-nowrap"
          >
            {t("cardUi.viewDetails")}
            <ArrowRight aria-hidden="true" className="size-3.5 shrink-0" />
          </Button>
        </div>
      </div>

      <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("cancelCaseTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("cancelCaseDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("keepActive")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => onCancel?.(emergency.id)}
            >
              {t("cancelEmergency")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}
