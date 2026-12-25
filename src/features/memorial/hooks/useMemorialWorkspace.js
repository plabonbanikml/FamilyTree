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
import { createMemorialActions } from "@/features/memorial/hooks/createMemorialActions";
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

  const apiCall = useCallback(
    async (url, options) => {
      try {
        return await memorialRequest(url, options);
      } catch {
        toast.error(t("notices.actionError"));
        return null;
      }
    },
    [t]
  );

  const actions = createMemorialActions({
    t,
    state,
    baseState,
    isLocked,
    sessionUserImage,
    pendingDeleteItem,
    apiCall,
    loadMemorial,
    setEditingItem,
    setDialogOpen,
    setPendingDeleteItem,
    setSimProtocolOverride,
    setTab,
  });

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
    ...actions,
  };
}
