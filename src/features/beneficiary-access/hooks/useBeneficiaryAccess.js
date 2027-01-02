"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  createEmptyVaultState,
  getAcceptedQuorumCount,
  getBeneficiaryItems,
  getPersonFromMembers,
  getProtocolStage,
  isReportExpired,
  mapApiVaultToUiState,
  todayIso,
  useVaultFamilyMembers,
} from "@/features/death-vault/public/client";
import { createBeneficiaryActions } from "@/features/beneficiary-access/hooks/createBeneficiaryActions";

export const REPORT_EXPIRY_DAYS = 30;

function mapAssignedVaultToUiState(assigned, sessionUserId) {
  const status = assigned.status || "ACTIVE";
  const isBen = assigned.role === "BENEFICIARY";
  const isVer = assigned.role === "TRUSTED_VERIFIER";
  const releasedItems = (Array.isArray(assigned.releasedItems)
    ? assigned.releasedItems
    : []
  ).map((item) => ({
    id: item.id,
    title: item.title,
    category: String(item.category || "LETTERS").toLowerCase(),
    priority: String(item.priority || "KEEPSAKE").toLowerCase(),
    note: item.note ?? "",
    rule: String(item.releaseRule || "VERIFIED").toLowerCase(),
    releaseDate: item.releaseDate || "",
    manualReleasedAt: item.manualReleasedAt
      ? item.manualReleasedAt.slice(0, 10)
      : null,
    beneficiaries: isBen
      ? [...new Set([...(Array.isArray(item.beneficiaries) ? item.beneficiaries : []), sessionUserId])]
      : Array.isArray(item.beneficiaries)
        ? item.beneficiaries
        : [],
    attachments: (Array.isArray(item.attachments) ? item.attachments : []).map(
      (a) => ({
        id: a.id,
        name: a.originalName,
        type: a.mimeType,
        size: a.sizeBytes,
        url: `/api/death-vault/attachments/${a.id}`,
      })
    ),
    updatedAt: item.updatedAt ? item.updatedAt.slice(0, 10) : todayIso(),
  }));

  return {
    ...createEmptyVaultState(assigned.ownerName),
    vaultId: assigned.vaultId,
    vaultCreated: true,
    vaultTitle: assigned.title,
    spaceName: assigned.spaceName || "",
    requireAccessKey: Boolean(assigned.requireAccessKey),
    assignedItemCount:
      typeof assigned.assignedItemCount === "number"
        ? assigned.assignedItemCount
        : releasedItems.length,
    items: releasedItems,
    beneficiaryIds: isBen ? [sessionUserId] : [],
    trustedVerifierIds: isVer ? [sessionUserId] : [],
    acceptances: isBen || isVer
      ? { [sessionUserId]: String(assigned.acceptanceStatus || "PENDING").toLowerCase() }
      : {},
    accessKeyVerified: assigned.accessKeyVerified ? { [sessionUserId]: true } : {},
    triageByUser: isBen
      ? { [sessionUserId]: assigned.triageCompleted || [] }
      : {},
    protocol: {
      reportSubmitted:
        status === "VERIFYING" || status === "COOLING" || status === "RELEASED",
      reporterId: assigned.reporterUserId || null,
      evidence:
        assigned.hasEvidence && assigned.releaseCaseId
          ? {
              name: assigned.evidenceName || "Evidence",
              type: "",
              size: 0,
              url: `/api/death-vault/protocol/evidence/${encodeURIComponent(assigned.releaseCaseId)}`,
            }
          : null,
      reportedAt: assigned.reportedAt ? assigned.reportedAt.slice(0, 10) : null,
      expiresAt: assigned.expiresAt ? assigned.expiresAt.slice(0, 10) : null,
      confirmations: (Array.isArray(assigned.votes) ? assigned.votes : []).map(
        (v) => ({
          personId: v.verifierUserId,
          status: String(v.decision || "ACCEPTED").toLowerCase(),
          votedAt: v.votedAt ? v.votedAt.slice(0, 10) : todayIso(),
        })
      ),
      disputed: status === "FROZEN",
      disputeReason: "",
      coolingStartsAt: null,
      coolingEndsAt: assigned.coolingEndsAt
        ? assigned.coolingEndsAt.slice(0, 10)
        : null,
      coolingComplete: status === "RELEASED",
      manualItemVotes: {},
      simulatedDate: todayIso(),
      auditLog: [],
    },
  };
}

export function useBeneficiaryAccess() {
  const t = useTranslations("BeneficiaryAccess");
  const vaultT = useTranslations("DeathVault");
  const {
    sessionUserId,
    sessionUserName,
    sessionPending,
    loading: spacesLoading,
    getMembersForSpace,
  } = useVaultFamilyMembers();

  const [assignedVaults, setAssignedVaults] = useState([]);
  const [ownerPayload, setOwnerPayload] = useState(null);
  const [apiLoading, setApiLoading] = useState(false);

  const [portalTab, setPortalTab] = useState("overview");
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState("");
  const [selectedVerifierId, setSelectedVerifierId] = useState("");
  const [readingItem, setReadingItem] = useState(null);
  const [keyInput, setKeyInput] = useState("");
  const [keyError, setKeyError] = useState("");

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReporterId, setReportReporterId] = useState("");
  const [reportEvidence, setReportEvidence] = useState(null);
  const [reportFile, setReportFile] = useState(null);
  const [reportError, setReportError] = useState("");

  const loadData = useCallback(async () => {
    if (!sessionUserId) {
      setAssignedVaults([]);
      setOwnerPayload(null);
      setApiLoading(false);
      return;
    }
    setApiLoading(true);
    try {
      const [benRes, ownerRes] = await Promise.all([
        fetch("/api/beneficiary-access", { cache: "no-store" }),
        fetch("/api/death-vault", { cache: "no-store" }),
      ]);
      const benData = benRes.ok ? await benRes.json().catch(() => null) : null;
      const ownData = ownerRes.ok ? await ownerRes.json().catch(() => null) : null;
      setAssignedVaults(Array.isArray(benData?.vaults) ? benData.vaults : []);
      setOwnerPayload(ownData);
    } finally {
      setApiLoading(false);
    }
  }, [sessionUserId]);

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    Promise.resolve().then(() => loadData());
    return undefined;
  }, [sessionPending, sessionUserId, loadData]);

  const activeAssigned = assignedVaults[0] || null;
  const state = useMemo(() => {
    if (activeAssigned && sessionUserId) {
      return mapAssignedVaultToUiState(activeAssigned, sessionUserId);
    }
    if (ownerPayload?.vaultCreated) {
      return mapApiVaultToUiState(ownerPayload);
    }
    return createEmptyVaultState();
  }, [activeAssigned, ownerPayload, sessionUserId]);

  const members = useMemo(() => {
    if (activeAssigned && sessionUserId) {
      return [
        {
          id: sessionUserId,
          name: sessionUserName || "Family member",
          role: activeAssigned.role,
        },
      ];
    }
    return getMembersForSpace(state.spaceId);
  }, [activeAssigned, sessionUserId, sessionUserName, getMembersForSpace, state.spaceId]);

  const stage = useMemo(() => getProtocolStage(state), [state]);
  const expired = isReportExpired(state.protocol, state.protocol?.simulatedDate);

  const beneficiaries = useMemo(
    () =>
      state.beneficiaryIds
        .map((id) => getPersonFromMembers(members, id))
        .filter(Boolean),
    [state.beneficiaryIds, members]
  );
  const verifiers = useMemo(
    () =>
      state.trustedVerifierIds
        .filter((id) => !state.beneficiaryIds.includes(id))
        .map((id) => getPersonFromMembers(members, id))
        .filter(Boolean),
    [state.trustedVerifierIds, state.beneficiaryIds, members]
  );

  const effectiveBeneficiaryId =
    selectedBeneficiaryId && beneficiaries.some((p) => p.id === selectedBeneficiaryId)
      ? selectedBeneficiaryId
      : beneficiaries[0]?.id || "";
  const effectiveVerifierId =
    selectedVerifierId && verifiers.some((p) => p.id === selectedVerifierId)
      ? selectedVerifierId
      : verifiers[0]?.id || "";
  const effectiveReporterId =
    reportReporterId && members.some((p) => p.id === reportReporterId)
      ? reportReporterId
      : members[0]?.id || "";

  const acceptedCount = state.beneficiaryIds.filter(
    (id) => state.acceptances[id] === "accepted"
  ).length;
  const pendingCount = state.beneficiaryIds.filter(
    (id) => (state.acceptances[id] || "pending") === "pending"
  ).length;

  const actions = createBeneficiaryActions({
    t,
    vaultT,
    state,
    activeAssigned,
    keyInput,
    reportFile,
    loadData,
    setKeyError,
    setKeyInput,
    setReportError,
    setReportFile,
    setReportEvidence,
    setReportOpen,
    setPortalTab,
  });

  const activeBeneficiary = getPersonFromMembers(members, effectiveBeneficiaryId);
  const baseBundle = activeBeneficiary
    ? getBeneficiaryItems(state, activeBeneficiary.id)
    : null;
  const activeBundle = baseBundle
    ? {
        ...baseBundle,
        assignedCount:
          activeAssigned && typeof state.assignedItemCount === "number"
            ? Math.max(baseBundle.assigned.length, state.assignedItemCount)
            : baseBundle.assigned.length,
      }
    : null;
  const checkedTriageSteps = activeBeneficiary
    ? state.triageByUser?.[activeBeneficiary.id] || []
    : [];

  const activeVerifier = getPersonFromMembers(members, effectiveVerifierId);
  const manualItems = state.items.filter((item) => item.rule === "manual");
  const reporter = getPersonFromMembers(members, state.protocol?.reporterId);
  const quorumCount = getAcceptedQuorumCount(
    state.protocol?.confirmations || [],
    state.protocol?.reporterId,
    state.trustedVerifierIds,
    state.beneficiaryIds
  );

  return {
    sessionUserId,
    sessionUserName,
    sessionPending,
    loading: spacesLoading || apiLoading,
    state,
    members,
    stage,
    expired,
    beneficiaries,
    verifiers,
    acceptedCount,
    pendingCount,
    quorumCount,
    manualItems,
    reporter,
    activeBeneficiary,
    activeBundle,
    checkedTriageSteps,
    activeVerifier,
    portalTab,
    setPortalTab,
    effectiveBeneficiaryId,
    setSelectedBeneficiaryId,
    effectiveVerifierId,
    setSelectedVerifierId,
    effectiveReporterId,
    setReportReporterId,
    readingItem,
    setReadingItem,
    keyInput,
    setKeyInput,
    keyError,
    setKeyError,
    reportOpen,
    setReportOpen,
    reportEvidence,
    reportError,
    canSubmitReport: Boolean(activeAssigned) && !state.protocol?.reportSubmitted,
    ...actions,
  };
}
