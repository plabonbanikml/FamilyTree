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
import { createVaultActions } from "@/features/death-vault/hooks/createVaultActions";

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

  const apiJson = useCallback(
    async (url, options, fallbackErrorKey = "actionError") => {
      const result = await vaultRequest(url, options);
      if (!result.ok && fallbackErrorKey) toast.error(t(fallbackErrorKey));
      return result;
    },
    [t]
  );

  const actions = createVaultActions({
    t,
    state,
    editingItem,
    pendingDeleteItem,
    loadVault,
    apiJson,
    setTransientAccessKey,
    setAccessKeyOpen,
    setEditingItem,
    setInitialTemplate,
    setEditorOpen,
    setPendingDeleteItem,
    setTab,
    clearSimulation,
  });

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
    ...actions,
    handleUpdateProtocol,
    handleResetProtocol,
  };
}
