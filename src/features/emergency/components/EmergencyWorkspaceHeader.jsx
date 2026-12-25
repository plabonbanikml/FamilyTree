"use client";

import { useFormatter, useTranslations } from "next-intl";
import { ArrowLeft, MapPin, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supportStatus } from "@/features/emergency/utils/emergency";

export function EmergencyWorkspaceHeader({
  emergency,
  manage,
  busy,
  totalVolunteers,
  totalNeeded,
  pct,
  onBack,
  onPatchAlert,
  onOpenResolve,
}) {
  const t = useTranslations("EmergencyFeed");
  const format = useFormatter();

  return (
    <header
      className={`rounded-2xl border p-4 shadow-xs sm:p-6 ${
        ["critical", "urgent"].includes(emergency.priority) &&
        emergency.lifecycle === "active"
          ? "border-destructive/30 bg-destructive/5"
          : "border-border bg-card"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="outline" size="sm" onClick={onBack} className="rounded-xl">
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t("backToFeed")}
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {manage && emergency.lifecycle === "active" && (
            <>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10"
                  >
                    {t("cancelEmergency")}
                  </Button>
                </AlertDialogTrigger>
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
                      onClick={() => onPatchAlert({ action: "cancel" }, "cancelledLocal")}
                    >
                      {t("cancelEmergency")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button
                type="button"
                size="sm"
                className="rounded-xl"
                onClick={onOpenResolve}
              >
                {t("resolveEmergency")}
              </Button>
            </>
          )}
          {manage && emergency.lifecycle !== "active" && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="rounded-xl"
              disabled={busy}
              onClick={() => onPatchAlert({ action: "reopen" }, "savedLocal")}
            >
              {t("reopenCase")}
            </Button>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl space-y-2">
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-full bg-secondary-surface px-3 py-1 text-timestamp font-semibold text-foreground">
              {t(`priorities.${emergency.priority}`)}
            </span>
            <span className="rounded-full bg-secondary-surface px-3 py-1 text-timestamp text-foreground">
              {t(`categories.${emergency.category}`)}
            </span>
            <span className="rounded-full bg-primary-soft px-3 py-1 text-timestamp font-medium text-primary">
              {t(`lifecycle.${emergency.lifecycle}`)}
            </span>
            <span className="rounded-full bg-secondary-surface px-3 py-1 text-timestamp text-muted-foreground">
              {t(`support.${supportStatus(emergency)}`)}
            </span>
            {emergency.bloodGroup && (
              <span className="rounded-full border border-destructive/30 bg-destructive/12 px-3 py-1 text-timestamp font-bold text-destructive">
                {emergency.bloodGroup}
              </span>
            )}
          </div>
          <h1 className="text-page font-bold text-foreground">
            {emergency.title}
          </h1>
          <p className="text-body text-muted-foreground">
            {emergency.description}
          </p>
          <div className="flex flex-wrap gap-4 text-caption text-muted-foreground">
            {emergency.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin aria-hidden="true" className="size-4 text-primary" />
                {emergency.location}
              </span>
            )}
            {emergency.affectedMemberName && (
              <span className="inline-flex items-center gap-1">
                <UsersRound aria-hidden="true" className="size-4 text-primary" />
                {t("affectedMember")}: {emergency.affectedMemberName}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3.5">
          <div>
            <p className="text-timestamp text-muted-foreground">
              {t("supportCoverage")}
            </p>
            <p className="text-card-heading font-semibold text-foreground">
              {format.number(totalVolunteers)}/{format.number(totalNeeded)}{" "}
              {t("peopleCovered")}
            </p>
          </div>
          <div className="w-20">
            <Progress value={pct} />
          </div>
        </div>
      </div>
    </header>
  );
}
