"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Clock3, FlaskConical, RotateCcw } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  MAX_ATTACHMENT_BYTES,
  getAcceptedQuorumCount,
  getPersonFromMembers,
  getProtocolStage,
  isEligibleQuorumVerifier,
  isReportExpired,
  quorumStatus,
} from "@/features/death-vault/utils";
import {
  applySimulatedAliveFreeze,
  applySimulatedCoolingRelease,
  applySimulatedManualVote,
  applySimulatedReport,
  applySimulatedVerifierVote,
} from "@/features/death-vault/domain/simulationProtocol";
import { VaultSimulationReportCard } from "@/features/death-vault/components/VaultSimulationReportCard";
import { VaultSimulationQuorumPanel } from "@/features/death-vault/components/VaultSimulationQuorumPanel";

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
    onUpdateProtocol((current) =>
      applySimulatedReport(current, {
        reporterId: effectiveReporterId,
        reporterName: reporter?.name,
        evidenceFile,
      })
    );
  }

  function voteVerifier(personId, decision) {
    if (!protocol.reportSubmitted || expired) return;
    const person = getPersonFromMembers(members, personId);
    onUpdateProtocol((current) =>
      applySimulatedVerifierVote(current, {
        personId,
        personName: person?.name,
        decision,
        trustedVerifierIds,
        beneficiaryIds,
        coolingDays,
      })
    );
  }

  function completeCoolingAndRelease() {
    if (!hasQuorum || protocol.disputed) return;
    onUpdateProtocol((current) =>
      applySimulatedCoolingRelease(current, { coolingDays })
    );
  }

  function toggleManualItemVote(itemId, verifierId) {
    const verifier = getPersonFromMembers(members, verifierId);
    onUpdateProtocol((current) =>
      applySimulatedManualVote(current, {
        itemId,
        verifierId,
        verifierName: verifier?.name,
      })
    );
  }

  function triggerOwnerAliveFreeze() {
    onUpdateProtocol((current) =>
      applySimulatedAliveFreeze(current, { ownerName })
    );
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
            <VaultSimulationReportCard
              protocol={protocol}
              members={members}
              reporter={reporter}
              expired={expired}
              effectiveReporterId={effectiveReporterId}
              onSelectReporter={setSelectedReporterId}
              evidenceFile={evidenceFile}
              evidenceError={evidenceError}
              onEvidenceSelect={handleEvidenceSelect}
              onSubmitReport={submitReport}
            />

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
