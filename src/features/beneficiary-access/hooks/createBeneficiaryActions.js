import { toast } from "sonner";
import { readFileAsDataUrl } from "@/lib/browserFiles";

const MAX_REPORT_FILE_BYTES = 8 * 1024 * 1024;
const MAX_INLINE_IMAGE_BYTES = 512 * 1024;

export function createBeneficiaryActions({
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
}) {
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
      const isVerifier = activeAssigned?.role === "TRUSTED_VERIFIER";
      toast.success(
        isVerifier
          ? decision === "accepted"
            ? t("verifierAcceptedToast")
            : t("verifierDeclinedToast")
          : decision === "accepted"
            ? t("acceptedToast")
            : t("declinedToast")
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

  return {
    setAcceptance,
    toggleTriage,
    handleUnlockWithAccessKey,
    handleReportEvidenceSelect,
    handleSubmitPassingReport,
    voteAsVerifier,
    toggleManualApproval,
  };
}
