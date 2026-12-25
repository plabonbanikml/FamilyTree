"use client";

import { useTranslations } from "next-intl";
import { Lock } from "lucide-react";
import { useMemorialConsent } from "@/features/memorial/hooks/useMemorialConsent";
import { MemorialIdentitySettingsCard } from "@/features/memorial/components/MemorialIdentitySettingsCard";
import { MemorialVerifiersCard } from "@/features/memorial/components/MemorialVerifiersCard";
import { MemorialPublishPreviewCard } from "@/features/memorial/components/MemorialPublishPreviewCard";
import { MemorialDryRunSimulator } from "@/features/memorial/components/MemorialDryRunSimulator";
import {
  MemorialAuditLogCard,
  MemorialDangerZoneCard,
} from "@/features/memorial/components/MemorialAuditAndDangerCard";

export function MemorialConsentTab({
  state,
  members = [],
  spaces = [],
  isLocked = false,
  ownerName = "Owner",
  onUpdateState,
  onSwitchSpace,
  onDeleteArchive,
  onOpenPublishedMemorial,
}) {
  const t = useTranslations("Memorial");
  const mc = useMemorialConsent({ state, members, ownerName, onUpdateState });

  return (
    <div className="space-y-5">
      {isLocked && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/35 bg-destructive/10 px-4 py-3 text-xs text-destructive">
          <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>{t("consent.lockedByProtocolNotice")}</p>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="space-y-5">
          <MemorialIdentitySettingsCard
            state={state}
            isLocked={isLocked}
            portraitError={mc.portraitError}
            invitePreviewUrl={mc.invitePreviewUrl}
            onPortraitUpload={mc.handlePortraitUpload}
            onRemovePortrait={mc.handleRemovePortrait}
            onUpdateDisplayName={mc.handleUpdateDisplayName}
            onUpdateEpitaph={mc.handleUpdateEpitaph}
            onPatchConsent={mc.patchConsent}
            onAudienceChange={mc.handleAudienceChange}
            onCopyInviteLink={mc.handleCopyInviteLink}
            onRotateInviteLink={mc.handleRotateInviteLink}
            onSaveSettings={mc.handleSaveSettings}
          />

          <MemorialVerifiersCard
            members={members}
            filteredMembers={mc.filteredMembers}
            verifierIds={state.consent.verifierIds}
            verifierQuery={mc.verifierQuery}
            onVerifierQueryChange={mc.setVerifierQuery}
            isLocked={isLocked}
            onToggleVerifier={mc.toggleVerifier}
          />
        </div>

        <div className="space-y-5">
          <MemorialPublishPreviewCard
            state={state}
            stage={mc.stage}
            canAutoPublish={mc.canAutoPublish}
            consentedItemsCount={mc.consentedItems.length}
            aiBioPreview={mc.aiBioPreview}
          />

          <MemorialDryRunSimulator
            state={state}
            members={members}
            stage={mc.stage}
            expired={mc.expired}
            acceptedQuorumCount={mc.acceptedQuorumCount}
            quorumMet={mc.quorumMet}
            eligibleVerifiers={mc.eligibleVerifiers}
            effectiveReporterId={mc.effectiveReporterId}
            onReporterChange={mc.setReporterId}
            evidenceDraft={mc.evidenceDraft}
            evidenceError={mc.evidenceError}
            onEvidenceSelect={mc.handleEvidenceSelect}
            onSubmitReport={mc.submitSimulatedReport}
            onVoteVerifier={mc.voteVerifier}
            onPublishNow={mc.completeCoolingAndPublish}
            onFreezeAlive={mc.freezeAsAlive}
            onResetDryRun={mc.resetDryRun}
            onOpenPublishedMemorial={onOpenPublishedMemorial}
          />

          <MemorialAuditLogCard auditLog={state.protocol.auditLog} />
        </div>
      </div>

      <MemorialDangerZoneCard
        spaceId={state.spaceId}
        spaceName={state.spaceName}
        spaces={spaces}
        stage={mc.stage}
        isLocked={isLocked}
        onSwitchSpace={onSwitchSpace}
        onDeleteArchive={onDeleteArchive}
      />
    </div>
  );
}
