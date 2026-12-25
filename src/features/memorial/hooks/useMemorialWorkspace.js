"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { memorialRequest } from "@/features/memorial/client";
import {
  computeDatasetStats,
  createEmptyMemorialState,
  getMemorialStage,
  isMemorialLockedByReport,
  sortTimelineChronologically,
  todayIso,
} from "@/features/memorial/utils";
import { mapMemorialPayload } from "@/features/memorial/mappers";
import { getMemorialWorkspaceChanges } from "@/features/memorial/workspaceState";
import { useFamilySpaceMembers } from "@/features/family-management/client";

export function mapApiMemorialToUiState(payload) {
  return mapMemorialPayload(payload, todayIso()) || createEmptyMemorialState();
}

export { mapMemorialPayload } from "@/features/memorial/mappers";

const makeId = () =>
  globalThis.crypto?.randomUUID?.() || `mem-${Date.now()}-${Math.random()}`;

export function makeMemorialLog(actionKey, actor) {
  return {
    id: makeId(),
    date: todayIso(),
    actionKey,
    actor,
  };
}

export function useMemorialWorkspace() {
  const t = useTranslations("Memorial");
  const {
    sessionUserId,
    sessionUserName,
    sessionUserImage,
    sessionPending,
    loading: spacesLoading,
    error: spacesError,
    retry: retrySpaces,
    spaces,
    getMembersForSpace,
  } = useFamilySpaceMembers();

  const [apiPayload, setApiPayload] = useState(null);
  const [memLoading, setMemLoading] = useState(false);
  const [memError, setMemError] = useState(false);
  const [simProtocolOverride, setSimProtocolOverride] = useState(null);

  const [tab, setTab] = useState("archive");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [visibilityFilter, setVisibilityFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [readingItem, setReadingItem] = useState(null);
  const [pendingDeleteItem, setPendingDeleteItem] = useState(null);

  const loadMemorial = useCallback(async () => {
    if (!sessionUserId) {
      setApiPayload(null);
      setMemError(false);
      setMemLoading(false);
      return null;
    }
    setMemLoading(true);
    setMemError(false);
    try {
      const data = await memorialRequest("/api/memorial", { cache: "no-store" });
      setApiPayload(data);
      return data;
    } catch {
      setMemError(true);
      return null;
    } finally {
      setMemLoading(false);
    }
  }, [sessionUserId]);

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    Promise.resolve().then(() => loadMemorial());
    return undefined;
  }, [sessionPending, sessionUserId, loadMemorial]);

  const baseState = useMemo(() => mapApiMemorialToUiState(apiPayload), [apiPayload]);
  const state = useMemo(
    () =>
      simProtocolOverride
        ? { ...baseState, protocol: simProtocolOverride }
        : baseState,
    [baseState, simProtocolOverride]
  );

  const members = useMemo(
    () => getMembersForSpace(state.spaceId),
    [getMembersForSpace, state.spaceId]
  );
  const stage = useMemo(() => getMemorialStage(state), [state]);
  const isLocked = useMemo(() => isMemorialLockedByReport(baseState), [baseState]);
  const stats = useMemo(() => computeDatasetStats(state.items), [state.items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = state.items.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (visibilityFilter === "memorial" && item.visibility !== "memorial") return false;
      if (visibilityFilter === "private" && item.visibility === "memorial") return false;
      if (
        visibilityFilter === "ai" &&
        !(item.visibility === "memorial" && item.allowAi)
      ) {
        return false;
      }
      if (!q) return true;
      return `${item.title} ${item.summary} ${item.year || ""}`
        .toLowerCase()
        .includes(q);
    });

    if (sortBy === "chronological") return sortTimelineChronologically(filtered);
    if (sortBy === "title") {
      return [...filtered].sort((a, b) =>
        (a.title || "").localeCompare(b.title || "")
      );
    }
    return filtered;
  }, [state.items, categoryFilter, visibilityFilter, sortBy, query]);

  async function apiCall(url, options) {
    try {
      return await memorialRequest(url, options);
    } catch {
      toast.error(t("notices.actionError"));
      return null;
    }
  }

  async function handleCreateArchive({
    displayName,
    spaceId,
    epitaph,
    coolingDays,
  }) {
    const res = await apiCall("/api/memorial", {
      method: "POST",
      body: JSON.stringify({
        displayName,
        spaceId,
        epitaph: epitaph || "",
        coolingDays,
        portraitUrl: sessionUserImage || null,
      }),
    });
    if (!res) return;
    await loadMemorial();
    toast.success(t("onboarding.createdToast"));
  }

  async function handleSaveItem(saved) {
    const isEdit = Boolean(saved.id);
    const payload = {
      category: String(saved.category || "notes").toUpperCase(),
      title: saved.title,
      year: saved.year || "",
      summary: saved.summary,
      visibility: String(saved.visibility || "private").toUpperCase(),
      allowAi: Boolean(saved.allowAi),
      media: Array.isArray(saved.media)
        ? saved.media.map((item) => ({
            id: item.id,
            kind: item.kind,
            name: item.name,
            type: item.type,
            size: item.size,
            url: item.url,
          }))
        : [],
    };
    const res = await apiCall(
      isEdit
        ? `/api/memorial/entries/${encodeURIComponent(saved.id)}`
        : "/api/memorial/entries",
      { method: isEdit ? "PATCH" : "POST", body: JSON.stringify(payload) }
    );
    if (!res) return;
    await loadMemorial();
    toast.success(isEdit ? t("notices.itemUpdated") : t("notices.itemAdded"));
    setEditingItem(null);
  }

  async function handleConfirmDeleteItem() {
    if (!pendingDeleteItem) return;
    const res = await apiCall(
      `/api/memorial/entries/${encodeURIComponent(pendingDeleteItem.id)}`,
      { method: "DELETE" }
    );
    if (!res) return;
    setPendingDeleteItem(null);
    await loadMemorial();
    toast.success(t("notices.itemDeleted"));
  }

  async function toggleItemMemorial(id) {
    if (isLocked) return;
    const item = baseState.items.find((e) => e.id === id);
    if (!item) return;
    const nextVisibility = item.visibility === "memorial" ? "PRIVATE" : "MEMORIAL";
    const res = await apiCall(`/api/memorial/entries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({
        visibility: nextVisibility,
        allowAi: nextVisibility === "MEMORIAL" ? item.allowAi : false,
      }),
    });
    if (res) await loadMemorial();
  }

  async function toggleItemAi(id) {
    if (isLocked) return;
    const item = baseState.items.find((e) => e.id === id);
    if (!item || item.visibility !== "memorial") return;
    const res = await apiCall(`/api/memorial/entries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ allowAi: !item.allowAi }),
    });
    if (res) await loadMemorial();
  }

  function openPromptDialog(prompt) {
    if (isLocked) return;
    setEditingItem({
      id: null,
      category: prompt.category,
      title: t(`prompts.${prompt.id}.title`),
      year: prompt.year,
      summary: "",
      visibility: "private",
      allowAi: false,
      media: [],
    });
    setDialogOpen(true);
  }

  async function handleDisputeAlive() {
    const res = await apiCall("/api/memorial/reports/dispute", {
      method: "POST",
      body: JSON.stringify({ action: "freeze" }),
    });
    if (!res) return;
    setSimProtocolOverride(null);
    await loadMemorial();
    toast.success(t("sim.frozenToast"));
  }

  async function handleSwitchSpace(targetSpace) {
    const res = await apiCall("/api/memorial", {
      method: "PATCH",
      body: JSON.stringify({ spaceId: targetSpace.id }),
    });
    if (!res) return;
    await loadMemorial();
    toast.success(t("consent.spaceSwitchedToast", { space: targetSpace.name }));
  }

  async function handleDeleteArchive() {
    const res = await apiCall("/api/memorial", { method: "DELETE" });
    if (!res) return;
    setSimProtocolOverride(null);
    setTab("archive");
    await loadMemorial();
    toast.success(t("consent.archiveDeletedToast"));
  }

  async function handleToggleCandle() {
    if (!baseState.profileId || baseState.stage !== "published") return;
    const res = await apiCall(
      `/api/memorial/public/${encodeURIComponent(baseState.profileId)}/candle`,
      { method: "POST", body: "{}" }
    );
    if (res) await loadMemorial();
  }

  async function handleAddTribute(tribute) {
    if (!baseState.profileId) return;
    const res = await apiCall(
      `/api/memorial/public/${encodeURIComponent(baseState.profileId)}/tributes`,
      {
        method: "POST",
        body: JSON.stringify({
          relationLabel: tribute.relation || null,
          message: tribute.message || "",
        }),
      }
    );
    if (res) {
      await loadMemorial();
      toast.success(t("notices.tributePosted"));
    }
  }

  async function handleDeleteTribute(tributeId) {
    if (!baseState.profileId) return;
    const res = await apiCall(
      `/api/memorial/public/${encodeURIComponent(baseState.profileId)}/tributes/${encodeURIComponent(tributeId)}`,
      { method: "DELETE" }
    );
    if (res) {
      await loadMemorial();
      toast.success(t("family.tributeDeletedToast"));
    }
  }

  // Handles both real DB consent/settings updates and local Dry-Run Simulation updates
  function updateMemorialState(updater) {
    const next = updater(state);
    if (!next) return;

    const changes = getMemorialWorkspaceChanges(state, next);
    if (changes.dryRunProtocol) {
      setSimProtocolOverride(changes.dryRunProtocol);
      return;
    }

    if (changes.verifierIds) {
      apiCall("/api/memorial/verifiers", {
        method: "PUT",
        body: JSON.stringify({ verifierIds: changes.verifierIds }),
      }).then((res) => {
        if (res) loadMemorial();
      });
    }

    if (changes.profileUpdate) {
      apiCall("/api/memorial", {
        method: "PATCH",
        body: JSON.stringify(changes.profileUpdate),
      }).then((res) => {
        if (res) loadMemorial();
      });
    }
  }

  const retry = useCallback(() => {
    retrySpaces();
    loadMemorial();
  }, [retrySpaces, loadMemorial]);

  return {
    sessionUserId,
    sessionUserName,
    sessionPending,
    loading: spacesLoading || memLoading,
    error: spacesError || memError,
    retry,
    spaces,
    state,
    members,
    stage,
    isLocked,
    stats,
    filteredItems,
    tab,
    setTab,
    query,
    setQuery,
    categoryFilter,
    setCategoryFilter,
    visibilityFilter,
    setVisibilityFilter,
    sortBy,
    setSortBy,
    dialogOpen,
    setDialogOpen,
    editingItem,
    setEditingItem,
    readingItem,
    setReadingItem,
    pendingDeleteItem,
    setPendingDeleteItem,
    handleCreateArchive,
    handleSaveItem,
    handleConfirmDeleteItem,
    toggleItemMemorial,
    toggleItemAi,
    openPromptDialog,
    handleDisputeAlive,
    handleSwitchSpace,
    handleDeleteArchive,
    handleToggleCandle,
    handleAddTribute,
    handleDeleteTribute,
    updateMemorialState,
  };
}
