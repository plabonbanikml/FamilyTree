"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/features/memorial/utils";

function formatDate(value, formatter) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return formatter.dateTime(date, { dateStyle: "medium" });
}

export function ProtocolReportCard({ report, pendingAction, onVote }) {
  const t = useTranslations("Memorial");
  const locale = useLocale();
  const formatter = useFormatter();

  return (
    <div className="space-y-3 rounded-xl border border-border bg-secondary-surface/40 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-foreground">
            {report.displayName}
          </p>
          {report.spaceName && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {report.spaceName}
            </p>
          )}
        </div>
        <span className="rounded-full bg-warning-soft px-2.5 py-1 text-[11px] font-semibold text-warning">
          {t(`protocolInbox.status.${report.status.toLowerCase()}`)}
        </span>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {formatDate(report.reportedAt, formatter) && (
          <span>
            {t("protocolInbox.reportedOn", {
              date: formatDate(report.reportedAt, formatter),
            })}
          </span>
        )}
        {report.status === "VERIFYING" &&
          formatDate(report.expiresAt, formatter) && (
            <span>
              {t("protocolInbox.expiresOn", {
                date: formatDate(report.expiresAt, formatter),
              })}
            </span>
          )}
        {report.status === "COOLING" &&
          formatDate(report.coolingEndsAt, formatter) && (
            <span>
              {t("protocolInbox.coolingEndsOn", {
                date: formatDate(report.coolingEndsAt, formatter),
              })}
            </span>
          )}
      </div>
      {report.evidenceName && (
        <p className="break-words text-xs text-muted-foreground">
          <span className="font-semibold">
            {t("protocolInbox.evidenceLabel")}:
          </span>{" "}
          {report.evidenceName}
        </p>
      )}
      <p className="text-xs font-medium text-foreground">
        {t("protocolInbox.quorumProgress", {
          count: formatNumber(report.quorumCount, locale),
          required: formatNumber(2, locale),
        })}
      </p>
      {report.canVote ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            loading={pendingAction === `${report.profileId}:ACCEPTED`}
            disabled={Boolean(pendingAction) || report.myVote === "ACCEPTED"}
            onClick={() => void onVote(report, "ACCEPTED")}
            className="rounded-xl text-xs"
          >
            {t("protocolInbox.confirmVote")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            loading={pendingAction === `${report.profileId}:REJECTED`}
            disabled={Boolean(pendingAction) || report.myVote === "REJECTED"}
            onClick={() => void onVote(report, "REJECTED")}
            className="rounded-xl text-xs"
          >
            {t("protocolInbox.rejectVote")}
          </Button>
          {report.myVote && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              loading={pendingAction === `${report.profileId}:WITHDRAW`}
              disabled={Boolean(pendingAction)}
              onClick={() => void onVote(report, "WITHDRAW")}
              className="rounded-xl text-xs"
            >
              {t("protocolInbox.withdrawVote")}
            </Button>
          )}
          {report.myVote && (
            <p className="self-center text-xs text-muted-foreground">
              {t(`protocolInbox.currentVote.${report.myVote.toLowerCase()}`)}
            </p>
          )}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          {t("protocolInbox.reporterCannotVote")}
        </p>
      )}
    </div>
  );
}
