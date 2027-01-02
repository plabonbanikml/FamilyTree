"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  CheckCircle2,
  FileCheck2,
  FileText,
  ShieldCheck,
  Undo2,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  VaultMemberAvatar,
  getManualItemVoteCount,
  isManualItemApproved,
} from "@/features/death-vault/public/client";

export function VerifierDutiesTab({
  state,
  stage,
  expired,
  verifiers,
  effectiveVerifierId,
  onSelectVerifier,
  activeVerifier,
  reporter,
  quorumCount,
  manualItems,
  canSubmitReport,
  onOpenReport,
  onSetAcceptance,
  onVoteAsVerifier,
  onToggleManualApproval,
}) {
  const t = useTranslations("BeneficiaryAccess");
  const vaultT = useTranslations("DeathVault");

  if (verifiers.length === 0) {
    return (
      <Card className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
        <ShieldCheck className="mx-auto size-10 text-muted-foreground/60" />
        <p className="mt-3 text-sm font-semibold text-foreground">
          {t("noVerifiersAssigned")}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-2xs">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-foreground">
            {t("selectVerifierLabel")}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {t("selectMemberHint")}
          </p>
        </div>
        <Select value={effectiveVerifierId} onValueChange={onSelectVerifier}>
          <SelectTrigger className="w-full max-w-[18rem] rounded-xl text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {verifiers.map((person) => (
              <SelectItem key={person.id} value={person.id}>
                {person.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {activeVerifier && (
        <div className="space-y-5">
          <Card className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-primary-soft/50 p-5">
              <div className="flex items-center gap-3.5">
                <VaultMemberAvatar
                  person={activeVerifier}
                  sizeClass="size-14 rounded-2xl"
                  sizes="56px"
                  className="ring-2 ring-primary/30"
                />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("verifierPortal.eyebrow")}
                  </p>
                  <h2 className="text-lg font-bold text-foreground">
                    {activeVerifier.name}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {vaultT("quorum", { count: quorumCount })}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(state.acceptances?.[activeVerifier.id] || "pending") !==
                "accepted" ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      className="rounded-xl text-xs"
                      onClick={() =>
                        onSetAcceptance?.(activeVerifier.id, "accepted")
                      }
                    >
                      {t("acceptRole")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-xl text-xs"
                      onClick={() =>
                        onSetAcceptance?.(activeVerifier.id, "declined")
                      }
                    >
                      {t("declineRole")}
                    </Button>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1.5 text-xs font-semibold text-success">
                    <CheckCircle2 aria-hidden="true" className="size-4" />
                    {t("roleAccepted")}
                  </span>
                )}
                {canSubmitReport && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={onOpenReport}
                    className="gap-1.5 rounded-xl text-xs"
                  >
                    <FileCheck2 aria-hidden="true" className="size-3.5" />
                    {t("reportDialog.triggerBtn")}
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {!state.protocol?.reportSubmitted ? (
            <Card className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
              <ShieldCheck className="mx-auto size-10 text-muted-foreground/60" />
              <p className="mt-3 text-sm font-semibold text-foreground">
                {t("verifierPortal.noReportTitle")}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("verifierPortal.noReportDesc")}
              </p>
              {canSubmitReport && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onOpenReport}
                  className="mt-4 gap-1.5 rounded-xl text-xs"
                >
                  <FileCheck2 aria-hidden="true" className="size-3.5" />
                  {t("reportDialog.triggerBtn")}
                </Button>
              )}
            </Card>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
                <CardContent className="space-y-4 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-foreground">
                      {t("verifierPortal.evidenceTitle")}
                    </h3>
                    <span className="text-[11px] text-muted-foreground">
                      {vaultT("simTab.expiresOn", {
                        date: state.protocol.expiresAt || "—",
                      })}
                    </span>
                  </div>

                  <div className="rounded-xl border border-border bg-secondary-surface/50 p-3.5 text-xs">
                    <p className="text-muted-foreground">
                      {vaultT("reporter")}:{" "}
                      <span className="font-semibold text-foreground">
                        {reporter?.name || vaultT("unknownMember")}
                      </span>
                    </p>
                    {state.protocol.evidence && (
                      <div className="mt-2.5 overflow-hidden rounded-lg border border-border bg-surface">
                        {state.protocol.evidence.type?.startsWith("image/") &&
                        state.protocol.evidence.url ? (
                          <div className="relative h-44 w-full">
                            <Image
                              src={state.protocol.evidence.url}
                              alt={state.protocol.evidence.name}
                              fill
                              sizes="420px"
                              className="object-cover"
                              unoptimized
                            />
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2 p-3">
                            <span className="flex min-w-0 items-center gap-2">
                              <FileText className="size-4 shrink-0 text-primary" />
                              <span className="truncate font-medium text-foreground">
                                {state.protocol.evidence.name}
                              </span>
                            </span>
                            {state.protocol.evidence.url && (
                              <a
                                href={state.protocol.evidence.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 rounded-lg border border-border bg-secondary-surface px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary-soft/40"
                              >
                                {t("verifierPortal.downloadEvidence")}
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {state.protocol.reporterId === activeVerifier.id ? (
                    <p className="rounded-xl bg-warning-soft/75 p-3 text-xs text-warning">
                      {t("verifierPortal.reporterCannotVote")}
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {(() => {
                        const myVote = state.protocol.confirmations?.find(
                          (c) => c.personId === activeVerifier.id
                        )?.status;
                        return (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant={myVote === "accepted" ? "default" : "outline"}
                              disabled={expired || stage === "released"}
                              onClick={() =>
                                onVoteAsVerifier(activeVerifier.id, "accepted")
                              }
                              className="gap-1.5 rounded-xl text-xs"
                            >
                              <UserCheck className="size-3.5" />
                              {vaultT("confirm")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant={
                                myVote === "rejected" ? "destructive" : "outline"
                              }
                              disabled={expired || stage === "released"}
                              onClick={() =>
                                onVoteAsVerifier(activeVerifier.id, "rejected")
                              }
                              className="gap-1.5 rounded-xl text-xs"
                            >
                              <XCircle className="size-3.5" />
                              {vaultT("reject")}
                            </Button>
                            {myVote && stage !== "released" && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  onVoteAsVerifier(activeVerifier.id, "withdraw")
                                }
                                className="gap-1.5 rounded-xl text-xs text-muted-foreground"
                              >
                                <Undo2 className="size-3.5" />
                                {vaultT("simTab.withdrawVote")}
                              </Button>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
                <CardContent className="space-y-3 p-5">
                  <h3 className="text-sm font-bold text-foreground">
                    {t("verifierPortal.manualTitle")}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {t("verifierPortal.manualDesc")}
                  </p>
                  {stage !== "released" || manualItems.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                      {t("verifierPortal.manualEmpty")}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {manualItems.map((item) => {
                        const voters =
                          state.protocol.manualItemVotes?.[item.id] || [];
                        const hasVoted = voters.includes(activeVerifier.id);
                        const count = getManualItemVoteCount(
                          item.id,
                          state.protocol.manualItemVotes,
                          state.trustedVerifierIds,
                          state.beneficiaryIds
                        );
                        const approved = isManualItemApproved(state, item);
                        return (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/60 p-3"
                          >
                            <div>
                              <p className="text-xs font-semibold text-foreground">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {approved
                                  ? vaultT("simTab.ownerReleasedBadge")
                                  : vaultT("simTab.manualVoteProgress", { count })}
                              </p>
                            </div>
                            {!item.manualReleasedAt && (
                              <Button
                                type="button"
                                size="sm"
                                variant={hasVoted ? "default" : "outline"}
                                onClick={() =>
                                  onToggleManualApproval(
                                    item.id,
                                    activeVerifier.id
                                  )
                                }
                                className="h-8 rounded-lg text-xs"
                              >
                                {hasVoted
                                  ? t("verifierPortal.revokeApproval")
                                  : t("verifierPortal.approveItem")}
                              </Button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
