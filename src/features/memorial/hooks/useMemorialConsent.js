"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  MAX_INLINE_PREVIEW_BYTES,
  MAX_MEDIA_BYTES,
  REPORT_EXPIRY_DAYS,
  addDaysIso,
  buildAiBiography,
  generateInviteToken,
  getAcceptedQuorumCount,
  getMemorialStage,
  getPersonFromMembers,
  hasQuorum,
  isEligibleVerifier,
  isReportExpired,
  todayIso,
} from "@/features/memorial/utils";
import { readFileAsDataUrl } from "@/lib/browserFiles";

function makeLog(actionKey, actor) {
  return {
    id: globalThis.crypto?.randomUUID?.() || `log-${Date.now()}-${Math.random()}`,
    date: todayIso(),
    actionKey,
    actor,
  };
}

export function useMemorialConsent({
  state,
  members = [],
  ownerName = "Owner",
  onUpdateState,
}) {
  const t = useTranslations("Memorial");
  const locale = useLocale();
  const [verifierQuery, setVerifierQuery] = useState("");
  const [reporterId, setReporterId] = useState("");
  const [portraitError, setPortraitError] = useState("");
  const [evidenceDraft, setEvidenceDraft] = useState(null);
  const [evidenceError, setEvidenceError] = useState("");

  const { consent, protocol, items } = state;
  const stage = getMemorialStage(state);
  const expired = isReportExpired(protocol, protocol.simulatedDate);
  const consentedItems = useMemo(
    () => items.filter((item) => item.visibility === "memorial"),
    [items]
  );
  const aiBioPreview = useMemo(
    () => (consent.allowAiCompanion ? buildAiBiography(items, locale) : null),
    [consent.allowAiCompanion, items, locale]
  );

  const acceptedQuorumCount = getAcceptedQuorumCount(
    protocol.confirmations,
    protocol.reporterId,
    consent.verifierIds
  );
  const quorumMet = hasQuorum(
    protocol.confirmations,
    protocol.reporterId,
    consent.verifierIds
  );
  const eligibleVerifiers = consent.verifierIds.filter((id) =>
    isEligibleVerifier(id, protocol.reporterId, consent.verifierIds)
  );

  const filteredMembers = useMemo(() => {
    const q = verifierQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter((p) =>
      `${p.name} ${p.uid || ""}`.toLowerCase().includes(q)
    );
  }, [members, verifierQuery]);

  const nonVerifierMember = members.find(
    (m) => !consent.verifierIds.includes(m.id)
  );
  const effectiveReporterId =
    reporterId && members.some((m) => m.id === reporterId)
      ? reporterId
      : protocol.reporterId || nonVerifierMember?.id || members[0]?.id || "";

  const canAutoPublish =
    consent.publishMemorial &&
    consent.verifierIds.length >= 2 &&
    consentedItems.length > 0;

  const invitePreviewUrl = consent.inviteToken
    ? `/memorial/invite/${consent.inviteToken}`
    : "";

  function patchConsent(patch) {
    onUpdateState((curr) => ({
      ...curr,
      consent: { ...curr.consent, ...patch },
    }));
  }

  function handleAudienceChange(audience) {
    if (audience === "invite" && !consent.inviteToken) {
      patchConsent({ audience, inviteToken: generateInviteToken() });
    } else {
      patchConsent({ audience });
    }
  }

  async function handleCopyInviteLink() {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${invitePreviewUrl}`
        : invitePreviewUrl;
    try {
      await navigator.clipboard.writeText(fullUrl);
      toast.success(t("consent.inviteCopiedToast"));
    } catch {
      toast.info(fullUrl);
    }
  }

  function handleRotateInviteLink() {
    patchConsent({ inviteToken: generateInviteToken() });
    toast.success(t("consent.inviteRotatedToast"));
  }

  async function handlePortraitUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_INLINE_PREVIEW_BYTES) {
      setPortraitError(t("consent.portraitSizeError"));
      return;
    }
    setPortraitError("");
    const dataUrl = await readFileAsDataUrl(file);
    if (!dataUrl) {
      setPortraitError(t("consent.portraitReadError"));
      return;
    }
    onUpdateState((curr) => ({ ...curr, portrait: dataUrl }));
    toast.success(t("consent.portraitUpdatedToast"));
  }

  function handleRemovePortrait() {
    onUpdateState((curr) => ({ ...curr, portrait: null }));
  }

  function handleUpdateDisplayName(displayName) {
    onUpdateState((curr) => ({ ...curr, displayName }));
  }

  function handleUpdateEpitaph(epitaph) {
    onUpdateState((curr) => ({ ...curr, epitaph }));
  }

  async function handleEvidenceSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_MEDIA_BYTES) {
      setEvidenceError(t("dialog.fileSizeError", { name: file.name }));
      return;
    }
    setEvidenceError("");
    const inlineUrl =
      file.type?.startsWith("image/") && file.size <= MAX_INLINE_PREVIEW_BYTES
        ? await readFileAsDataUrl(file)
        : null;
    setEvidenceDraft({
      name: file.name,
      type: file.type,
      size: file.size,
      url: inlineUrl,
    });
  }

  function toggleVerifier(personId) {
    onUpdateState((curr) => {
      const exists = curr.consent.verifierIds.includes(personId);
      const next = exists
        ? curr.consent.verifierIds.filter((id) => id !== personId)
        : [...curr.consent.verifierIds, personId];
      return {
        ...curr,
        consent: { ...curr.consent, verifierIds: next },
      };
    });
  }

  function handleSaveSettings() {
    onUpdateState((curr) => ({
      ...curr,
      protocol: {
        ...curr.protocol,
        auditLog: [makeLog("audit.consentSaved", ownerName), ...curr.protocol.auditLog],
      },
    }));
    toast.success(t("consent.savedToast"));
  }

  function submitSimulatedReport() {
    if (!effectiveReporterId) return;
    const reporter = getPersonFromMembers(members, effectiveReporterId);
    const today = todayIso();
    onUpdateState((curr) => ({
      ...curr,
      protocol: {
        ...curr.protocol,
        reportSubmitted: true,
        reporterId: effectiveReporterId,
        evidence: evidenceDraft || {
          name: "Family-Report-Note.txt",
          type: "text/plain",
          size: 0,
          url: null,
        },
        reportedAt: today,
        expiresAt: addDaysIso(today, REPORT_EXPIRY_DAYS),
        confirmations: [],
        disputed: false,
        coolingStartsAt: null,
        coolingEndsAt: null,
        coolingComplete: false,
        simulatedDate: today,
        publishedAt: null,
        auditLog: [
          makeLog("audit.reportSubmitted", reporter?.name || "Family member"),
          ...curr.protocol.auditLog,
        ],
      },
    }));
    setEvidenceDraft(null);
    setEvidenceError("");
  }

  function voteVerifier(personId, decision) {
    if (!protocol.reportSubmitted || expired) return;
    const person = getPersonFromMembers(members, personId);
    onUpdateState((curr) => {
      const existingVote = (curr.protocol.confirmations || []).find(
        (e) => e.personId === personId
      );
      if (decision !== "withdraw" && existingVote?.status === decision) return curr;
      if (decision === "withdraw" && !existingVote) return curr;

      const rest = (curr.protocol.confirmations || []).filter(
        (e) => e.personId !== personId
      );
      const nextConfirmations =
        decision === "withdraw"
          ? rest
          : [...rest, { personId, status: decision, votedAt: todayIso() }];

      const prevHad = hasQuorum(
        curr.protocol.confirmations,
        curr.protocol.reporterId,
        curr.consent.verifierIds
      );
      const nextHas = hasQuorum(
        nextConfirmations,
        curr.protocol.reporterId,
        curr.consent.verifierIds
      );

      let coolingStartsAt = curr.protocol.coolingStartsAt;
      let coolingEndsAt = curr.protocol.coolingEndsAt;
      let coolingComplete = curr.protocol.coolingComplete;
      const newLogs = [
        makeLog(
          decision === "accepted"
            ? "audit.verifierConfirmed"
            : decision === "rejected"
              ? "audit.verifierRejected"
              : "audit.verifierWithdrawn",
          person?.name || personId
        ),
      ];

      if (nextHas && !prevHad) {
        const start = curr.protocol.simulatedDate || todayIso();
        coolingStartsAt = start;
        coolingEndsAt = addDaysIso(start, curr.consent.coolingDays || 7);
        coolingComplete = false;
        newLogs.unshift(makeLog("audit.coolingStarted", "Protocol Engine"));
      } else if (!nextHas && prevHad && !curr.protocol.coolingComplete) {
        coolingStartsAt = null;
        coolingEndsAt = null;
        coolingComplete = false;
        newLogs.unshift(makeLog("audit.revertedToVerifying", "Protocol Engine"));
      }

      return {
        ...curr,
        protocol: {
          ...curr.protocol,
          confirmations: nextConfirmations,
          coolingStartsAt,
          coolingEndsAt,
          coolingComplete,
          auditLog: [...newLogs, ...curr.protocol.auditLog],
        },
      };
    });
  }

  function completeCoolingAndPublish() {
    if (!quorumMet || protocol.disputed) return;
    onUpdateState((curr) => {
      const pubDate =
        curr.protocol.coolingEndsAt ||
        addDaysIso(
          curr.protocol.simulatedDate || todayIso(),
          curr.consent.coolingDays || 7
        );
      return {
        ...curr,
        protocol: {
          ...curr.protocol,
          coolingComplete: true,
          disputed: false,
          simulatedDate: pubDate,
          publishedAt: pubDate,
          auditLog: [
            makeLog("audit.memorialPublished", "Protocol Engine"),
            ...curr.protocol.auditLog,
          ],
        },
      };
    });
    toast.success(t("sim.publishedToast"));
  }

  function freezeAsAlive() {
    onUpdateState((curr) => ({
      ...curr,
      protocol: {
        ...curr.protocol,
        disputed: true,
        coolingComplete: false,
        publishedAt: null,
        auditLog: [
          makeLog("audit.ownerAliveFreeze", ownerName),
          ...curr.protocol.auditLog,
        ],
      },
    }));
    toast.success(t("sim.frozenToast"));
  }

  function resetDryRun() {
    const today = todayIso();
    onUpdateState((curr) => ({
      ...curr,
      protocol: {
        reportSubmitted: false,
        reporterId: null,
        evidence: null,
        reportedAt: null,
        expiresAt: null,
        confirmations: [],
        disputed: false,
        coolingStartsAt: null,
        coolingEndsAt: null,
        coolingComplete: false,
        simulatedDate: today,
        publishedAt: null,
        auditLog: [makeLog("audit.protocolReset", ownerName), ...curr.protocol.auditLog],
      },
    }));
    toast.success(t("sim.resetToast"));
  }

  return {
    stage,
    expired,
    consentedItems,
    aiBioPreview,
    acceptedQuorumCount,
    quorumMet,
    eligibleVerifiers,
    filteredMembers,
    effectiveReporterId,
    canAutoPublish,
    invitePreviewUrl,
    verifierQuery,
    setVerifierQuery,
    setReporterId,
    portraitError,
    evidenceDraft,
    evidenceError,
    patchConsent,
    handleAudienceChange,
    handleCopyInviteLink,
    handleRotateInviteLink,
    handlePortraitUpload,
    handleRemovePortrait,
    handleUpdateDisplayName,
    handleUpdateEpitaph,
    handleEvidenceSelect,
    toggleVerifier,
    handleSaveSettings,
    submitSimulatedReport,
    voteVerifier,
    completeCoolingAndPublish,
    freezeAsAlive,
    resetDryRun,
  };
}
