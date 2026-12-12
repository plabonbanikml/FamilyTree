"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileCheck2,
  HeartPulse,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  VAULT_PEOPLE,
  getAcceptedQuorumCount,
  getPerson,
  getProtocolStage,
  isEligibleQuorumVerifier,
  quorumStatus,
} from "@/features/death-vault/utils";

function logEntry(actionKey, actor) {
  return {
    id: globalThis.crypto?.randomUUID?.() || `log-${Date.now()}-${Math.random()}`,
    date: new Date().toISOString().slice(0, 10),
    actionKey,
    actor,
  };
}

export function VaultSimulationTab({ state, onUpdateProtocol, onResetProtocol }) {
  const t = useTranslations("DeathVault");
  const { protocol, trustedVerifierIds, beneficiaryIds } = state;
  const [evidenceInput, setEvidenceInput] = useState(protocol.evidenceName || "Hospital-Verification-Summary.pdf");

  const stage = getProtocolStage(state);
  const acceptedCount = getAcceptedQuorumCount(
    protocol.confirmations,
    protocol.reporterId,
    trustedVerifierIds,
    beneficiaryIds,
  );
  const hasQuorum = quorumStatus(
    protocol.confirmations,
    protocol.reporterId,
    trustedVerifierIds,
    beneficiaryIds,
  );
  const verified = hasQuorum && protocol.reviewerDecision === "approved";

  function submitReport() {
    const reporter = getPerson(protocol.reporterId);
    onUpdateProtocol((current) => ({
      ...current,
      reportSubmitted: true,
      disputed: false,
      evidenceName: evidenceInput.trim() || "Hospital-Verification-Summary.pdf",
      reviewerDecision: "pending",
      coolingComplete: false,
      auditLog: [logEntry("audit.reportSubmitted", reporter?.name || "Family member"), ...current.auditLog],
    }));
  }

  function voteVerifier(personId, decision) {
    if (!protocol.reportSubmitted) return;
    const person = getPerson(personId);
    onUpdateProtocol((current) => {
      const rest = current.confirmations.filter((entry) => entry.personId !== personId);
      return {
        ...current,
        confirmations: [...rest, { personId, status: decision }],
        auditLog: [
          logEntry(decision === "accepted" ? "audit.verifierConfirmed" : "audit.verifierRejected", person?.name || personId),
          ...current.auditLog,
        ],
      };
    });
  }

  function setReviewerDecision(decision) {
    onUpdateProtocol((current) => ({
      ...current,
      reviewerDecision: decision,
      auditLog: [logEntry(`audit.reviewer_${decision}`, "FamilyTree Trust Desk"), ...current.auditLog],
    }));
  }

  function completeCoolingAndRelease() {
    onUpdateProtocol((current) => ({
      ...current,
      coolingComplete: true,
      disputed: false,
      simulatedDate: "2026-12-20",
      auditLog: [logEntry("audit.releasedToBeneficiaries", "Protocol Engine"), ...current.auditLog],
    }));
  }

  function triggerOwnerAliveFreeze() {
    onUpdateProtocol((current) => ({
      ...current,
      disputed: true,
      coolingComplete: false,
      auditLog: [logEntry("audit.ownerAliveFreeze", "Sami Hasan"), ...current.auditLog],
    }));
  }

  const eligibleVerifiers = trustedVerifierIds.filter((id) =>
    isEligibleQuorumVerifier(id, protocol.reporterId, trustedVerifierIds, beneficiaryIds),
  );

  return (
    <div className="space-y-5">
      {/* Sandbox Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/75 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/40 dark:bg-amber-950/20 dark:text-amber-200">
        <div className="flex items-center gap-2.5">
          <ShieldAlert aria-hidden="true" className="size-4 shrink-0 text-amber-700" />
          <p>{t("simTab.banner")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onResetProtocol} className="h-8 gap-1.5 rounded-xl bg-white text-xs">
            <RotateCcw className="size-3.5" />
            {t("simTab.reset")}
          </Button>
          <Button asChild size="sm" className="h-8 gap-1.5 rounded-xl text-xs">
            <Link href="/beneficiary-access">
              {t("simTab.openBeneficiaryPortal")}
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.85fr)]">
        {/* Left: Interactive 4-Step Walkthrough */}
        <div className="space-y-4">
          {/* Step 1: Passing Report */}
          <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <span className="flex size-6 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                    1
                  </span>
                  {t("simTab.step1Title")}
                </h3>
                {protocol.reportSubmitted && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="size-3" />
                    {t("simTab.submitted")}
                  </span>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">{t("reporter")}</label>
                  <Select
                    value={protocol.reporterId}
                    disabled={protocol.reportSubmitted}
                    onValueChange={(val) => onUpdateProtocol((curr) => ({ ...curr, reporterId: val }))}
                  >
                    <SelectTrigger className="w-full rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VAULT_PEOPLE.filter((p) => p.id !== "owner" && p.role !== "reviewer").map((person) => (
                        <SelectItem key={person.id} value={person.id}>
                          {person.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">{t("evidence")}</label>
                  <Input
                    value={evidenceInput}
                    disabled={protocol.reportSubmitted}
                    onChange={(e) => setEvidenceInput(e.target.value)}
                    className="rounded-xl text-xs"
                  />
                </div>
              </div>

              {!protocol.reportSubmitted && (
                <Button type="button" size="sm" onClick={submitReport} className="gap-1.5 rounded-xl">
                  <FileCheck2 className="size-3.5" />
                  {t("submitReport")}
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Step 2: 2-of-3 Independent Quorum */}
          <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
            <CardContent className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <span className="flex size-6 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                    2
                  </span>
                  {t("simTab.step2Title")}
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    hasQuorum ? "bg-emerald-500/12 text-emerald-700" : "bg-secondary-surface text-muted-foreground"
                  }`}
                >
                  {t("quorum", { count: acceptedCount })}
                </span>
              </div>

              <p className="text-xs text-muted-foreground">{t("reviewerOnly")}</p>

              <div className="space-y-2">
                {eligibleVerifiers.map((id) => {
                  const person = getPerson(id);
                  if (!person) return null;
                  const vote = protocol.confirmations.find((c) => c.personId === id)?.status;
                  return (
                    <div
                      key={id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/75 bg-background/60 p-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="relative size-9 overflow-hidden rounded-full bg-primary-soft">
                          {person.portrait && (
                            <Image src={person.portrait} alt={person.name} fill sizes="36px" className="object-cover" />
                          )}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-foreground">{person.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {t(`relations.${person.relationKey}`)} · {t("simTab.independentVerifier")}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant={vote === "accepted" ? "default" : "outline"}
                          disabled={!protocol.reportSubmitted}
                          onClick={() => voteVerifier(id, "accepted")}
                          className="h-8 gap-1 rounded-lg text-xs"
                        >
                          <UserCheck className="size-3.5" />
                          {t("confirm")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={vote === "rejected" ? "destructive" : "ghost"}
                          disabled={!protocol.reportSubmitted}
                          onClick={() => voteVerifier(id, "rejected")}
                          className="h-8 gap-1 rounded-lg text-xs"
                        >
                          <XCircle className="size-3.5" />
                          {t("reject")}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Step 3 & Step 4: Reviewer + Cooling-Off Release */}
          <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
            <CardContent className="space-y-4 p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                  3
                </span>
                {t("simTab.step3Title")}
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">{t("reviewerDecision")}</label>
                  <Select
                    value={protocol.reviewerDecision}
                    disabled={!protocol.reportSubmitted || !hasQuorum}
                    onValueChange={setReviewerDecision}
                  >
                    <SelectTrigger className="w-full rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">{t("review.pending")}</SelectItem>
                      <SelectItem value="approved">{t("review.approved")}</SelectItem>
                      <SelectItem value="rejected">{t("review.rejected")}</SelectItem>
                      <SelectItem value="evidence">{t("review.evidence")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">{t("simulatedClock")}</label>
                  <Input
                    type="date"
                    value={protocol.simulatedDate}
                    onChange={(e) => onUpdateProtocol((curr) => ({ ...curr, simulatedDate: e.target.value }))}
                    className="rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                <Button
                  type="button"
                  size="sm"
                  disabled={!verified || stage === "released"}
                  onClick={completeCoolingAndRelease}
                  className="gap-1.5 rounded-xl"
                >
                  <ShieldCheck className="size-4" />
                  {t("simTab.completeCooling")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!protocol.reportSubmitted}
                  onClick={triggerOwnerAliveFreeze}
                  className="gap-1.5 rounded-xl border-red-300 text-red-700 hover:bg-red-50"
                >
                  <HeartPulse className="size-4" />
                  {t("iAmAlive")}
                </Button>
              </div>

              {stage === "released" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/75 p-3.5 text-xs text-emerald-950">
                  <p className="font-medium">{t("simTab.releasedBanner")}</p>
                  <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 rounded-lg bg-white text-xs">
                    <Link href="/beneficiary-access">
                      {t("simTab.viewUnlockedPortal")}
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Live Verification & Audit Trail */}
        <aside className="space-y-4">
          <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground">{t("verificationHistory")}</h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary-surface px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                  <Clock3 className="size-3" />
                  {protocol.auditLog.length}
                </span>
              </div>

              <ol className="max-h-[28rem] space-y-2.5 overflow-y-auto pr-1">
                {protocol.auditLog.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-xl border border-border/70 bg-background/60 p-3 text-xs"
                  >
                    <p className="font-semibold text-foreground">{t(entry.actionKey)}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {entry.actor} · {entry.date}
                    </p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
