"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  createEmptyVaultState,
  getAcceptedQuorumCount,
  getPersonFromMembers,
  getProtocolStage,
  isReportExpired,
  mapApiVaultToUiState,
  todayIso,
  useVaultFamilyMembers,
} from "@/features/death-vault/public/client";
import { readFileAsDataUrl } from "@/lib/browserFiles";

const MAX_REPORT_FILE_BYTES = 8 * 1024 * 1024;
const MAX_INLINE_IMAGE_BYTES = 512 * 1024;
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
    beneficiaries: Array.isArray(item.beneficiaries) ? item.beneficiaries : [],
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
    items: releasedItems,
    beneficiaryIds: isBen ? [sessionUserId] : [],
    trustedVerifierIds: isVer ? [sessionUserId] : [],
    acceptances: isBen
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

  async function setAcceptance(_personId, decision) {
    if (!state.vaultId || !activeAssigned) {
      toast.info(t("ownerPreviewNote"));
      return;
    }
    const status = decision === "accepted" ? "ACCEPTED" : "DECLINED";
    const res = await fetch(
      `/api/beneficiary-access/${encodeURIComponent(state.vaultId)}/acceptance`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }
    );
    if (res.ok) {
      await loadData();
      toast.success(
        decision === "accepted" ? t("acceptedToast") : t("declinedToast")
      );
    }
  }

  async function toggleTriage(beneficiaryId, stepKey) {
    if (!state.vaultId || !activeAssigned) return;
    const existing = Array.isArray(state.triageByUser?.[beneficiaryId])
      ? state.triageByUser[beneficiaryId]
      : [];
    const next = existing.includes(stepKey)
      ? existing.filter((item) => item !== stepKey)
      : [...existing, stepKey];
    const res = await fetch(
      `/api/beneficiary-access/${encodeURIComponent(state.vaultId)}/triage`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completedSteps: next }),
      }
    );
    if (res.ok) await loadData();
  }

  async function handleUnlockWithAccessKey(event) {
    event.preventDefault();
    if (!state.vaultId || !activeAssigned) return;
    const res = await fetch(
      `/api/beneficiary-access/${encodeURIComponent(state.vaultId)}/unlock-key`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessKey: keyInput.trim() }),
      }
    );
    if (!res.ok) {
      setKeyError(t("accessGate.invalidError"));
      return;
    }
    setKeyError("");
    setKeyInput("");
    await loadData();
    toast.success(t("accessGate.unlockedToast"));
  }

  async function handleReportEvidenceSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_REPORT_FILE_BYTES) {
      setReportError(vaultT("attachmentSizeError", { name: file.name }));
      return;
    }
    setReportError("");
    setReportFile(file);
    const inlineUrl =
      file.type?.startsWith("image/") && file.size <= MAX_INLINE_IMAGE_BYTES
        ? await readFileAsDataUrl(file)
        : null;
    setReportEvidence({
      name: file.name,
      type: file.type,
      size: file.size,
      url: inlineUrl,
    });
  }

  async function handleSubmitPassingReport(event) {
    event.preventDefault();
    if (!state.vaultId) return;
    let res;
    if (reportFile) {
      const formData = new FormData();
      formData.append("vaultId", state.vaultId);
      formData.append("evidence", reportFile);
      res = await fetch("/api/death-vault/protocol/report", {
        method: "POST",
        body: formData,
      });
    } else {
      res = await fetch("/api/death-vault/protocol/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vaultId: state.vaultId }),
      });
    }
    if (!res.ok) {
      setReportError(vaultT("actionError"));
      return;
    }
    setReportOpen(false);
    setReportEvidence(null);
    setReportFile(null);
    setReportError("");
    setPortalTab("verifiers");
    await loadData();
    toast.success(t("reportDialog.submittedToast"));
  }

  async function voteAsVerifier(_verifierId, decision) {
    if (!state.vaultId || !activeAssigned) return;
    const mapped =
      decision === "withdraw"
        ? "WITHDRAW"
        : decision === "rejected"
          ? "REJECTED"
          : "ACCEPTED";
    const res = await fetch("/api/death-vault/protocol/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vaultId: state.vaultId, decision: mapped }),
    });
    if (res.ok) await loadData();
  }

  async function toggleManualApproval(itemId) {
    const res = await fetch(
      `/api/death-vault/items/${encodeURIComponent(itemId)}/manual-release`,
      { method: "POST" }
    );
    if (res.ok) await loadData();
  }

  const activeBeneficiary = getPersonFromMembers(members, effectiveBeneficiaryId);
  const activeBundle = activeBeneficiary
    ? {
        unlockedItems: state.items.filter((i) =>
          activeAssigned
            ? true
            : i.beneficiaries.includes(activeBeneficiary.id) &&
              Boolean(i.manualReleasedAt || stage === "released")
        ),
        lockedItems: [],
        blockedByKey: Boolean(
          state.requireAccessKey && !state.accessKeyVerified[activeBeneficiary.id]
        ),
        blockedByAcceptance:
          (state.acceptances[activeBeneficiary.id] || "pending") !== "accepted",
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
    setAcceptance,
    toggleTriage,
    handleUnlockWithAccessKey,
    handleReportEvidenceSelect,
    handleSubmitPassingReport,
    voteAsVerifier,
    toggleManualApproval,
  };
}
