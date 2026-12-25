"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  computeReadiness,
  getPersonFromMembers,
  getProtocolStage,
  isHeartbeatOverdue,
  isVaultLockedByReport,
} from "@/features/death-vault/utils";
import { useFamilySpaceMembers } from "@/features/family-management/client";
import { vaultRequest } from "@/features/death-vault/client";
import { mapApiVaultToUiState } from "@/features/death-vault/mappers";
import { countVaultCategories, filterVaultItems } from "@/features/death-vault/domain/workspace";
import { useVaultSimulation } from "@/features/death-vault/hooks/useVaultSimulation";

export function useDeathVaultWorkspace() {
  const t = useTranslations("DeathVault");
  const {
    sessionUserId,
    sessionUserName,
    sessionPending,
    loading: spacesLoading,
    error: spacesError,
    retry: retrySpaces,
    spaces,
    getMembersForSpace,
  } = useFamilySpaceMembers();

  const [apiPayload, setApiPayload] = useState(null);
  const [transientAccessKey, setTransientAccessKey] = useState("");
  const [vaultLoading, setVaultLoading] = useState(false);
  const [vaultError, setVaultError] = useState(false);

  const [tab, setTab] = useState("vault");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("updated");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [initialTemplate, setInitialTemplate] = useState(null);
  const [readingItem, setReadingItem] = useState(null);
  const [pendingDeleteItem, setPendingDeleteItem] = useState(null);
  const [accessKeyOpen, setAccessKeyOpen] = useState(false);

  const loadVault = useCallback(async () => {
    if (!sessionUserId) {
      setApiPayload(null);
      setVaultError(false);
      setVaultLoading(false);
      return null;
    }
    setVaultLoading(true);
    setVaultError(false);
    try {
      const res = await fetch("/api/death-vault", { cache: "no-store" });
      if (!res.ok) throw new Error("vault_fetch_failed");
      const data = await res.json();
      setApiPayload(data);
      return data;
    } catch {
      setVaultError(true);
      return null;
    } finally {
      setVaultLoading(false);
    }
  }, [sessionUserId]);

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    Promise.resolve().then(() => loadVault());
    return undefined;
  }, [sessionPending, sessionUserId, loadVault]);

  const state = useMemo(
    () => mapApiVaultToUiState(apiPayload, transientAccessKey),
    [apiPayload, transientAccessKey]
  );

  const { simState, handleUpdateProtocol, handleResetProtocol, clearSimulation } =
    useVaultSimulation(state, sessionUserName);

  const members = useMemo(
    () => getMembersForSpace(state.spaceId),
    [getMembersForSpace, state.spaceId]
  );
  const stage = useMemo(() => getProtocolStage(state), [state]);
  const lockedByReport = useMemo(() => isVaultLockedByReport(state), [state]);
  const readiness = useMemo(() => computeReadiness(state), [state]);
  const overdueHeartbeat = useMemo(() => isHeartbeatOverdue(state), [state]);

  const trustedVerifiers = useMemo(
    () =>
      state.trustedVerifierIds
        .map((id) => getPersonFromMembers(members, id))
        .filter(Boolean),
    [state.trustedVerifierIds, members]
  );

  const independentVerifierCount = useMemo(
    () =>
      state.trustedVerifierIds.filter((id) => !state.beneficiaryIds.includes(id))
        .length,
    [state.trustedVerifierIds, state.beneficiaryIds]
  );

  const filteredItems = useMemo(
    () => filterVaultItems(state.items, { categoryFilter, statusFilter, sortBy, query }),
    [state.items, categoryFilter, statusFilter, sortBy, query]
  );

  const categoryCounts = useMemo(() => countVaultCategories(state.items), [state.items]);

  async function apiJson(url, options, fallbackErrorKey = "actionError") {
    const result = await vaultRequest(url, options);
    if (!result.ok && fallbackErrorKey) toast.error(t(fallbackErrorKey));
    return result;
  }

  async function handleCreateVault({
    vaultTitle,
    spaceId,
    heartbeatDays,
    coolingDays,
    pin,
    requireAccessKey,
  }) {
    const res = await apiJson("/api/death-vault", {
      method: "POST",
      body: JSON.stringify({
        title: vaultTitle,
        spaceId,
        heartbeatDays,
        coolingDays,
        pin: pin || "",
        requireAccessKey,
      }),
    }, "onboarding.createError");
    if (!res.ok) return;
    if (res.data?.accessKey) setTransientAccessKey(res.data.accessKey);
    await loadVault();
    toast.success(t("onboarding.createdToast"));
    setAccessKeyOpen(true);
  }

  function openNewItem(template = null) {
    setEditingItem(null);
    setInitialTemplate(template);
    setEditorOpen(true);
  }

  function openEditItem(item) {
    setInitialTemplate(null);
    setEditingItem(item);
    setEditorOpen(true);
  }

  async function handleSaveItem(savedItem) {
    const isEdit = Boolean(editingItem?.id);
    const payload = {
      title: savedItem.title,
      category: String(savedItem.category || "letters").toUpperCase(),
      priority: String(savedItem.priority || "keepsake").toUpperCase(),
      note: savedItem.note || "",
      releaseRule: String(savedItem.rule || "verified").toUpperCase(),
      releaseDate: savedItem.releaseDate || null,
      beneficiaries: Array.isArray(savedItem.beneficiaries)
        ? savedItem.beneficiaries
        : [],
    };
    const res = await apiJson(
      isEdit
        ? `/api/death-vault/items/${encodeURIComponent(editingItem.id)}`
        : "/api/death-vault/items",
      {
        method: isEdit ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      }
    );
    if (!res.ok) return;
    const targetItemId = res.data?.item?.id || res.data?.id || editingItem?.id;
    let attachmentFailed = false;

    if (targetItemId) {
      const nextAttachments = Array.isArray(savedItem.attachments)
        ? savedItem.attachments
        : [];
      if (isEdit && Array.isArray(editingItem?.attachments)) {
        const keptIds = new Set(
          nextAttachments.filter((a) => !a.rawFile && a.id).map((a) => a.id)
        );
        for (const oldAtt of editingItem.attachments) {
          if (oldAtt?.id && !keptIds.has(oldAtt.id)) {
            const delRes = await fetch(
              `/api/death-vault/attachments/${encodeURIComponent(oldAtt.id)}`,
              { method: "DELETE" }
            ).catch(() => null);
            if (!delRes?.ok) attachmentFailed = true;
          }
        }
      }
      for (const att of nextAttachments) {
        if (att?.rawFile) {
          const formData = new FormData();
          formData.append("file", att.rawFile);
          const upRes = await fetch(
            `/api/death-vault/items/${encodeURIComponent(targetItemId)}/attachment`,
            { method: "POST", body: formData }
          ).catch(() => null);
          if (!upRes?.ok) attachmentFailed = true;
        }
      }
    }

    await loadVault();
    if (attachmentFailed) {
      toast.error(t("attachmentUploadError"));
    } else {
      toast.success(isEdit ? t("itemUpdatedToast") : t("saved"));
    }
    setEditingItem(null);
    setInitialTemplate(null);
  }

  async function handleConfirmDeleteItem() {
    if (!pendingDeleteItem) return;
    const res = await apiJson(
      `/api/death-vault/items/${encodeURIComponent(pendingDeleteItem.id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) return;
    setPendingDeleteItem(null);
    await loadVault();
    toast.success(t("itemDeletedToast"));
  }

  async function handleManualOwnerRelease(itemId) {
    const res = await apiJson(
      `/api/death-vault/items/${encodeURIComponent(itemId)}/manual-release`,
      { method: "POST" }
    );
    if (!res.ok) return;
    await loadVault();
    toast.success(t("manualOwnerReleasedToast"));
  }

  async function toggleBeneficiaryPerson(personId) {
    const isAlready = state.beneficiaryIds.includes(personId);
    const nextBen = isAlready
      ? state.beneficiaryIds.filter((id) => id !== personId)
      : [...state.beneficiaryIds, personId];
    const nextVer = !isAlready
      ? state.trustedVerifierIds.filter((id) => id !== personId)
      : state.trustedVerifierIds;
    const res = await apiJson("/api/death-vault/roles", {
      method: "PUT",
      body: JSON.stringify({ beneficiaryIds: nextBen, verifierIds: nextVer }),
    });
    if (!res.ok) return;
    await loadVault();
    toast.success(t("peopleTab.updatedToast"));
  }

  async function handleReinviteBeneficiary() {
    toast.success(t("peopleTab.reinvitedToast"));
  }

  async function toggleTrustedVerifier(personId) {
    if (state.beneficiaryIds.includes(personId)) {
      toast.error(t("peopleTab.conflictToast"));
      return;
    }
    const isAlready = state.trustedVerifierIds.includes(personId);
    const nextVer = isAlready
      ? state.trustedVerifierIds.filter((id) => id !== personId)
      : [...state.trustedVerifierIds, personId];
    const res = await apiJson("/api/death-vault/roles", {
      method: "PUT",
      body: JSON.stringify({
        beneficiaryIds: state.beneficiaryIds,
        verifierIds: nextVer,
      }),
    });
    if (!res.ok) return;
    await loadVault();
  }

  async function handleHeartbeatCheckIn() {
    const res = await apiJson("/api/death-vault", {
      method: "PATCH",
      body: JSON.stringify({ action: "heartbeat" }),
    });
    if (!res.ok) return;
    await loadVault();
    toast.success(t("safetyTab.heartbeatToast"));
  }

  async function handleDisputeAlive() {
    const res = await apiJson("/api/death-vault/protocol/dispute", {
      method: "POST",
      body: JSON.stringify({ action: "freeze" }),
    });
    if (!res.ok) return;
    await loadVault();
    toast.success(t("aliveAlert"));
  }

  async function handleRotateAccessKey() {
    const res = await apiJson("/api/death-vault", {
      method: "PATCH",
      body: JSON.stringify({ action: "rotateAccessKey" }),
    });
    if (!res.ok) return;
    if (res.data?.accessKey) setTransientAccessKey(res.data.accessKey);
    await loadVault();
    toast.success(t("accessKey.rotatedToast"));
  }

  async function handleSwitchSpace(targetSpace) {
    const res = await apiJson("/api/death-vault", {
      method: "PATCH",
      body: JSON.stringify({ spaceId: targetSpace.id }),
    });
    if (!res.ok) return;
    await loadVault();
    toast.success(
      t("safetyTab.spaceSwitchedToast", { space: targetSpace.name })
    );
  }

  async function handleDeleteVault() {
    const res = await apiJson("/api/death-vault", {
      method: "DELETE",
      body: JSON.stringify({}),
    });
    if (!res.ok) return;
    setTransientAccessKey("");
    clearSimulation();
    setTab("vault");
    await loadVault();
    toast.success(t("safetyTab.vaultDeletedToast"));
  }

  async function handleLockClick() {
    if (!state.hasPin) {
      setTab("safety");
      toast.info(t("safetyTab.enablePinFirstToast"));
      return;
    }
    const res = await apiJson("/api/death-vault/lock", { method: "POST" });
    if (!res.ok) return;
    await loadVault();
  }

  async function handleVerifyPin(pin) {
    const res = await apiJson(
      "/api/death-vault/verify-pin",
      { method: "POST", body: JSON.stringify({ pin }) },
      null
    );
    await loadVault();
    if (res.ok) toast.success(t("unlockedToast"));
    return res;
  }

  async function handleResetPinWithKey(accessKey, newPin) {
    const res = await apiJson(
      "/api/death-vault/reset-pin",
      { method: "POST", body: JSON.stringify({ accessKey, newPin }) },
      null
    );
    if (res.ok) {
      await loadVault();
      toast.success(t("pinResetSuccessToast"));
    }
    return res;
  }

  async function handleChangeHeartbeatDays(heartbeatDays) {
    const res = await apiJson("/api/death-vault", {
      method: "PATCH",
      body: JSON.stringify({ heartbeatDays }),
    });
    if (res.ok) await loadVault();
  }

  async function handleChangeCoolingDays(coolingDays) {
    const res = await apiJson("/api/death-vault", {
      method: "PATCH",
      body: JSON.stringify({ coolingDays }),
    });
    if (res.ok) await loadVault();
  }

  async function handleToggleRequireAccessKey(requireAccessKey) {
    const res = await apiJson("/api/death-vault", {
      method: "PATCH",
      body: JSON.stringify({ requireAccessKey }),
    });
    if (res.ok) await loadVault();
  }

  async function handleSavePin(nextPin) {
    const res = await apiJson("/api/death-vault", {
      method: "PATCH",
      body: JSON.stringify({ pin: nextPin || "" }),
    });
    if (!res.ok) return;
    await loadVault();
    toast.success(
      nextPin ? t("safetyTab.pinSavedToast") : t("safetyTab.pinRemovedToast")
    );
  }

  async function handleToggleFreeze() {
    const isFrozen = state.protocol.disputed;
    const res = await apiJson("/api/death-vault/protocol/dispute", {
      method: "POST",
      body: JSON.stringify({ action: isFrozen ? "clear" : "freeze" }),
    });
    if (res.ok) await loadVault();
  }

  const retry = useCallback(() => {
    retrySpaces();
    loadVault();
  }, [retrySpaces, loadVault]);

  return {
    sessionUserId,
    sessionUserName,
    sessionPending,
    loading: spacesLoading || vaultLoading,
    error: spacesError || vaultError,
    retry,
    spaces,
    state,
    simState,
    members,
    stage,
    lockedByReport,
    readiness,
    overdueHeartbeat,
    trustedVerifiers,
    independentVerifierCount,
    filteredItems,
    categoryCounts,
    tab,
    setTab,
    locked: state.locked,
    query,
    setQuery,
    categoryFilter,
    setCategoryFilter,
    statusFilter,
    setStatusFilter,
    sortBy,
    setSortBy,
    editorOpen,
    setEditorOpen,
    editingItem,
    setEditingItem,
    initialTemplate,
    setInitialTemplate,
    readingItem,
    setReadingItem,
    pendingDeleteItem,
    setPendingDeleteItem,
    accessKeyOpen,
    setAccessKeyOpen,
    handleCreateVault,
    openNewItem,
    openEditItem,
    handleSaveItem,
    handleConfirmDeleteItem,
    handleManualOwnerRelease,
    toggleBeneficiaryPerson,
    handleReinviteBeneficiary,
    toggleTrustedVerifier,
    handleHeartbeatCheckIn,
    handleDisputeAlive,
    handleRotateAccessKey,
    handleSwitchSpace,
    handleDeleteVault,
    handleLockClick,
    handleVerifyPin,
    handleResetPinWithKey,
    handleChangeHeartbeatDays,
    handleChangeCoolingDays,
    handleToggleRequireAccessKey,
    handleSavePin,
    handleToggleFreeze,
    handleUpdateProtocol,
    handleResetProtocol,
  };
}
