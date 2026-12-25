"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileCheck2,
  FileText,
  FlaskConical,
  Paperclip,
  RotateCcw,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ALLOWED_ATTACHMENT_ACCEPT,
  MAX_ATTACHMENT_BYTES,
  REPORT_EXPIRY_DAYS,
  addDaysIso,
  getAcceptedQuorumCount,
  getPersonFromMembers,
  getProtocolStage,
  isEligibleQuorumVerifier,
  isReportExpired,
  quorumStatus,
  todayIso,
} from "@/features/death-vault/utils";
import { VaultMemberAvatar } from "@/features/death-vault/components/VaultMemberAvatar";
import { VaultSimulationQuorumPanel } from "@/features/death-vault/components/VaultSimulationQuorumPanel";

function logEntry(actionKey, actor) {
  return {
    id: globalThis.crypto?.randomUUID?.() || `log-${Date.now()}-${Math.random()}`,
    date: todayIso(),
    actionKey,
    actor,
  };
}

export function VaultSimulationTab({
  state,
  members = [],
  ownerName = "Vault Owner",
  onUpdateProtocol,
  onResetProtocol,
}) {
  const t = useTranslations("DeathVault");
  const { protocol, trustedVerifierIds, beneficiaryIds, coolingDays, items } = state;

  const [evidenceFile, setEvidenceFile] = useState(null);
  const [evidenceError, setEvidenceError] = useState("");
  const [selectedReporterId, setSelectedReporterId] = useState(protocol.reporterId || "");

  const effectiveReporterId =
    selectedReporterId && members.some((m) => m.id === selectedReporterId)
      ? selectedReporterId
      : protocol.reporterId || members[0]?.id || "";

  const stage = getProtocolStage(state);
  const expired = isReportExpired(protocol, protocol.simulatedDate);
  const acceptedCount = getAcceptedQuorumCount(
    protocol.confirmations,
    protocol.reporterId,
    trustedVerifierIds,
    beneficiaryIds
  );
  const hasQuorum = quorumStatus(
    protocol.confirmations,
    protocol.reporterId,
    trustedVerifierIds,
    beneficiaryIds
  );

  const eligibleVerifiers = trustedVerifierIds.filter((id) =>
    isEligibleQuorumVerifier(id, protocol.reporterId, trustedVerifierIds, beneficiaryIds)
  );
  const manualItems = items.filter((item) => item.rule === "manual");

  function handleEvidenceSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setEvidenceError(t("attachmentSizeError", { name: file.name }));
      return;
    }
    setEvidenceError("");
    setEvidenceFile({
      name: file.name,
      type: file.type,
      size: file.size,
      url: file.type?.startsWith("image/") ? URL.createObjectURL(file) : null,
    });
  }

  function submitReport() {
    if (!effectiveReporterId) return;
    const reporter = getPersonFromMembers(members, effectiveReporterId);
    const today = todayIso();
    onUpdateProtocol((current) => ({
      ...current,
      reportSubmitted: true,
      reporterId: effectiveReporterId,
      reportedAt: today,
      expiresAt: addDaysIso(today, REPORT_EXPIRY_DAYS),
      evidence: evidenceFile || {
        name: "Family-Report-Note.txt",
        type: "text/plain",
        size: 0,
        url: null,
      },
      confirmations: [],
      disputed: false,
      coolingStartsAt: null,
      coolingEndsAt: null,
      coolingComplete: false,
      simulatedDate: today,
      auditLog: [
        logEntry("audit.reportSubmitted", reporter?.name || "Family member"),
        ...current.auditLog,
      ],
    }));
  }

  function voteVerifier(personId, decision) {
    if (!protocol.reportSubmitted || expired) return;
    const person = getPersonFromMembers(members, personId);
    onUpdateProtocol((current) => {
      const rest = (current.confirmations || []).filter(
        (entry) => entry.personId !== personId
      );
      const nextConfirmations =
        decision === "withdraw"
          ? rest
          : [...rest, { personId, status: decision, votedAt: todayIso() }];

      const nextHasQuorum = quorumStatus(
        nextConfirmations,
        current.reporterId,
        trustedVerifierIds,
        beneficiaryIds
      );
      const prevHadQuorum = quorumStatus(
        current.confirmations,
        current.reporterId,
        trustedVerifierIds,
        beneficiaryIds
      );

      let coolingStartsAt = current.coolingStartsAt;
      let coolingEndsAt = current.coolingEndsAt;
      let coolingComplete = current.coolingComplete;
      const newLogs = [];

      const actionKey =
        decision === "accepted"
          ? "audit.verifierConfirmed"
          : decision === "rejected"
            ? "audit.verifierRejected"
            : "audit.verifierWithdrawn";
      newLogs.push(logEntry(actionKey, person?.name || personId));

      if (nextHasQuorum && !prevHadQuorum) {
        const start = current.simulatedDate || todayIso();
        coolingStartsAt = start;
        coolingEndsAt = addDaysIso(start, coolingDays);
        coolingComplete = false;
        newLogs.unshift(logEntry("audit.coolingStarted", "Protocol Engine"));
      } else if (!nextHasQuorum && prevHadQuorum && !current.coolingComplete) {
        coolingStartsAt = null;
        coolingEndsAt = null;
        coolingComplete = false;
        newLogs.unshift(logEntry("audit.revertedToVerifying", "Protocol Engine"));
      }

      return {
        ...current,
        confirmations: nextConfirmations,
        coolingStartsAt,
        coolingEndsAt,
        coolingComplete,
        auditLog: [...newLogs, ...current.auditLog],
      };
    });
  }

  function completeCoolingAndRelease() {
    if (!hasQuorum || protocol.disputed) return;
    onUpdateProtocol((current) => {
      const releaseDate =
        current.coolingEndsAt ||
        addDaysIso(current.simulatedDate || todayIso(), coolingDays);
      return {
        ...current,
        coolingComplete: true,
        disputed: false,
        simulatedDate: releaseDate,
        auditLog: [
          logEntry("audit.releasedToBeneficiaries", "Protocol Engine"),
          ...current.auditLog,
        ],
      };
    });
  }

  function toggleManualItemVote(itemId, verifierId) {
    const verifier = getPersonFromMembers(members, verifierId);
    onUpdateProtocol((current) => {
      const map = { ...(current.manualItemVotes || {}) };
      const existing = Array.isArray(map[itemId]) ? map[itemId] : [];
      const hasVoted = existing.includes(verifierId);
      const nextVotes = hasVoted
        ? existing.filter((id) => id !== verifierId)
        : [...existing, verifierId];
      map[itemId] = nextVotes;
      return {
        ...current,
        manualItemVotes: map,
        auditLog: [
          logEntry(
            hasVoted ? "audit.manualVoteWithdrawn" : "audit.manualVoteApproved",
            verifier?.name || verifierId
          ),
          ...current.auditLog,
        ],
      };
    });
  }

  function triggerOwnerAliveFreeze() {
    onUpdateProtocol((current) => ({
      ...current,
      disputed: true,
      coolingComplete: false,
      auditLog: [
        logEntry("audit.ownerAliveFreeze", ownerName),
        ...current.auditLog,
      ],
    }));
  }

  const reporter = getPersonFromMembers(members, protocol.reporterId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-accent/40 bg-warning-soft/75 px-4 py-3 text-xs text-warning">
        <div className="flex items-center gap-2.5">
          <FlaskConical aria-hidden="true" className="size-4 shrink-0" />
          <div>
            <p className="font-bold">{t("simTab.dryRunTitle")}</p>
            <p className="mt-0.5 text-[11px] opacity-90">{t("simTab.banner")}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetProtocol}
            className="h-8 gap-1.5 rounded-xl bg-surface text-xs"
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            {t("simTab.reset")}
          </Button>
          <Button asChild size="sm" className="h-8 gap-1.5 rounded-xl text-xs">
            <Link href="/beneficiary-access">
              {t("simTab.openBeneficiaryPortal")}
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {members.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <p className="text-sm font-semibold text-foreground">
            {t("peopleTab.noLinkedMembersTitle")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("simTab.needMembersHint")}
          </p>
        </Card>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.85fr)]">
          <div className="space-y-4">
            <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
                    <span className="flex size-6 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                      1
                    </span>
                    {t("simTab.step1Title")}
                  </h3>
                  {protocol.reportSubmitted && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        expired
                          ? "bg-destructive/10 text-destructive"
                          : "bg-success-soft text-success"
                      }`}
                    >
                      <CheckCircle2 className="size-3" />
                      {expired ? t("simTab.expiredBadge") : t("simTab.submitted")}
                    </span>
                  )}
                </div>

                {!protocol.reportSubmitted ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-muted-foreground">
                          {t("reporter")}
                        </Label>
                        <Select
                          value={effectiveReporterId}
                          onValueChange={setSelectedReporterId}
                        >
                          <SelectTrigger className="w-full rounded-xl">
                            <SelectValue placeholder={t("simTab.selectReporter")} />
                          </SelectTrigger>
                          <SelectContent>
                            {members.map((person) => (
                              <SelectItem key={person.id} value={person.id}>
                                {person.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-muted-foreground">
                          {t("evidence")}
                        </Label>
                        <label className="flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border bg-secondary-surface/50 px-3 text-xs text-foreground transition-colors hover:border-primary/50">
                          <Paperclip aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                          <span className="truncate">
                            {evidenceFile
                              ? evidenceFile.name
                              : t("simTab.attachEvidenceBtn")}
                          </span>
                          <input
                            type="file"
                            accept={ALLOWED_ATTACHMENT_ACCEPT}
                            className="sr-only"
                            onChange={handleEvidenceSelect}
                          />
                        </label>
                      </div>
                    </div>
                    {evidenceError && (
                      <p className="text-xs font-medium text-destructive">
                        {evidenceError}
                      </p>
                    )}
                    <p className="text-[11px] text-muted-foreground">
                      {t("simTab.expiryNote", { days: REPORT_EXPIRY_DAYS })}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={submitReport}
                      className="gap-1.5 rounded-xl"
                    >
                      <FileCheck2 aria-hidden="true" className="size-3.5" />
                      {t("submitReport")}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-xl border border-border bg-secondary-surface/50 p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <VaultMemberAvatar
                          person={reporter || { name: "?" }}
                          sizeClass="size-7"
                          sizes="28px"
                        />
                        <span className="font-semibold text-foreground">
                          {reporter?.name || t("unknownMember")}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {t("simTab.expiresOn", { date: protocol.expiresAt || "—" })}
                      </span>
                    </div>

                    {protocol.evidence && (
                      <div className="overflow-hidden rounded-lg border border-border bg-surface">
                        {protocol.evidence.type?.startsWith("image/") &&
                        protocol.evidence.url ? (
                          <div className="relative h-36 w-full">
                            <Image
                              src={protocol.evidence.url}
                              alt={protocol.evidence.name}
                              fill
                              sizes="420px"
                              className="object-cover"
                              unoptimized
                            />
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 px-3 py-2">
                            <FileText aria-hidden="true" className="size-4 shrink-0 text-primary" />
                            <span className="truncate font-medium text-foreground">
                              {protocol.evidence.name}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                    <p className="text-[11px] text-muted-foreground">
                      {t("simTab.evidenceVisibilityNote")}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <VaultSimulationQuorumPanel
              state={state}
              members={members}
              stage={stage}
              expired={expired}
              acceptedCount={acceptedCount}
              hasQuorum={hasQuorum}
              eligibleVerifiers={eligibleVerifiers}
              manualItems={manualItems}
              onVoteVerifier={voteVerifier}
              onSimulatedDateChange={(simulatedDate) =>
                onUpdateProtocol((curr) => ({ ...curr, simulatedDate }))
              }
              onCompleteCooling={completeCoolingAndRelease}
              onTriggerAliveFreeze={triggerOwnerAliveFreeze}
              onToggleManualItemVote={toggleManualItemVote}
            />
          </div>

          <aside className="space-y-4">
            <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground">
                    {t("verificationHistory")}
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary-surface px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                    <Clock3 aria-hidden="true" className="size-3" />
                    {protocol.auditLog.length}
                  </span>
                </div>

                {protocol.auditLog.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                    {t("noReport")}
                  </p>
                ) : (
                  <ol className="max-h-[28rem] space-y-2.5 overflow-y-auto pr-1">
                    {protocol.auditLog.map((entry) => (
                      <li
                        key={entry.id}
                        className="rounded-xl border border-border bg-background/60 p-3 text-xs"
                      >
                        <p className="font-semibold text-foreground">
                          {t(entry.actionKey)}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {entry.actor} · {entry.date}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
