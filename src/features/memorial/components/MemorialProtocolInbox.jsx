"use client";

import { useLocale, useTranslations } from "next-intl";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useMemorialProtocolInbox } from "@/features/memorial/hooks/useMemorialProtocolInbox";
import { formatNumber } from "@/features/memorial/utils";
import { ProtocolReportCard } from "@/features/memorial/components/ProtocolReportCard";

export function MemorialProtocolInbox({ sessionUserId, sessionPending }) {
  const t = useTranslations("Memorial");
  const locale = useLocale();
  const {
    inbox,
    hasActions,
    loading,
    loadError,
    pendingAction,
    reportProfile,
    evidenceName,
    setEvidenceName,
    loadInbox,
    openReportDialog,
    handleReportDialogChange,
    handleSubmitReport,
    handleVote,
  } = useMemorialProtocolInbox({ sessionUserId, sessionPending });

  if (sessionPending || !sessionUserId) return null;

  return (
    <>
      <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
        <CardContent className="space-y-5 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <ShieldCheck aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0 space-y-1">
                <h2 className="text-base font-bold text-foreground">
                  {t("protocolInbox.title")}
                </h2>
                <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground">
                  {t("protocolInbox.description")}
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              loading={loading}
              disabled={Boolean(pendingAction)}
              onClick={() => void loadInbox()}
              className="rounded-xl text-xs"
            >
              <RefreshCw aria-hidden="true" className="size-3.5" />
              {t("protocolInbox.refresh")}
            </Button>
          </div>

          {loading && !hasActions && !loadError && (
            <p role="status" className="text-xs text-muted-foreground">
              {t("protocolInbox.loading")}
            </p>
          )}

          {loadError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3"
            >
              <p className="text-xs text-destructive">
                {t("protocolInbox.loadError")}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                loading={loading}
                onClick={() => void loadInbox()}
                className="rounded-xl text-xs"
              >
                {t("protocolInbox.retry")}
              </Button>
            </div>
          ) : (
            <>
              <section className="space-y-3" aria-labelledby="memorial-reportable-title">
                <div>
                  <h3
                    id="memorial-reportable-title"
                    className="text-sm font-semibold text-foreground"
                  >
                    {t("protocolInbox.reportableTitle")}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("protocolInbox.reportableDescription")}
                  </p>
                </div>
                {inbox.reportableProfiles.length ? (
                  <div className="grid gap-3 md:grid-cols-2">
                    {inbox.reportableProfiles.map((profile) => {
                      const eligible = profile.eligibleVerifierCount >= 2;
                      return (
                        <div
                          key={profile.profileId}
                          className="space-y-3 rounded-xl border border-border bg-secondary-surface/40 p-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-foreground">
                              {profile.displayName}
                            </p>
                            {profile.spaceName && (
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {profile.spaceName}
                              </p>
                            )}
                          </div>
                          <p
                            className={`text-xs ${
                              eligible ? "text-muted-foreground" : "text-warning"
                            }`}
                          >
                            {eligible
                              ? t("protocolInbox.eligibleVerifierCount", {
                                  count: formatNumber(
                                    profile.eligibleVerifierCount,
                                    locale
                                  ),
                                })
                              : t("protocolInbox.insufficientVerifiers")}
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={!eligible || Boolean(pendingAction)}
                            onClick={() => openReportDialog(profile)}
                            className="rounded-xl text-xs"
                          >
                            {t("protocolInbox.reportButton")}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
                    {t("protocolInbox.noReportableProfiles")}
                  </p>
                )}
              </section>

              <section className="space-y-3" aria-labelledby="memorial-reviews-title">
                <h3
                  id="memorial-reviews-title"
                  className="text-sm font-semibold text-foreground"
                >
                  {t("protocolInbox.reviewsTitle")}
                </h3>
                {inbox.activeReports.length ? (
                  <div className="space-y-3">
                    {inbox.activeReports.map((report) => (
                      <ProtocolReportCard
                        key={report.profileId}
                        report={report}
                        pendingAction={pendingAction}
                        onVote={handleVote}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
                    {t("protocolInbox.noActiveReports")}
                  </p>
                )}
              </section>
            </>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={Boolean(reportProfile)}
        onOpenChange={handleReportDialogChange}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("protocolInbox.confirmReportTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("protocolInbox.confirmReportDescription", {
                name: reportProfile?.displayName || "",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label
              htmlFor="memorial-evidence-name"
              className="text-xs font-medium text-foreground"
            >
              {t("protocolInbox.evidenceInputLabel")}
            </label>
            <Input
              id="memorial-evidence-name"
              value={evidenceName}
              maxLength={200}
              onChange={(event) => setEvidenceName(event.target.value)}
              placeholder={t("protocolInbox.evidencePlaceholder")}
              aria-describedby="memorial-evidence-hint"
            />
            <p
              id="memorial-evidence-hint"
              className="text-xs text-muted-foreground"
            >
              {t("protocolInbox.evidenceHint")}
            </p>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={Boolean(pendingAction)}>
              {t("actions.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={Boolean(pendingAction)}
              onClick={(event) => {
                event.preventDefault();
                void handleSubmitReport();
              }}
            >
              {t("protocolInbox.submitReport")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
