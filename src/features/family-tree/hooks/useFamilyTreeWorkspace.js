"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/features/auth/authClient";
import {
  activeSpaces,
  replaceSessionFamilySpaces,
  updateActiveSpace,
  updateWorkspace,
  useFamilyWorkspace,
} from "@/features/family-management/client";
import { DEMO_ACCOUNT_ID } from "@/mocks/familyWorkspaces";
import { visibleBranchIds, visibleTreeIds, hiddenDescendantCount } from "@/features/family-tree/domain/branches";
import { editPerson, projectMembers } from "@/features/family-tree/domain/relationships";
import { exportSpaceToGedcom, parseGedcomToSpace } from "@/features/family-tree/utils/gedcom";
import { buildRoleKeyMap, findKinship } from "@/features/family-tree/utils/relationshipCalculator";

function dbSpaceFromResponse(data) {
  return {
    id: data.id,
    name: data.name,
    lang: data.lang || "en",
    ownerId: data.ownerId,
    role: data.role,
    graphRevision: Number.isInteger(data.graphRevision) ? data.graphRevision : 0,
    isDbSpace: true,
    hasMorePeople: data.hasMorePeople === true,
    totalPeople: data.totalPeople,
    myLinkedPersonId: data.myLinkedPersonId || null,
    persons: data.persons.map((person) => ({
      ...person,
      revision: Number.isInteger(person.revision) ? person.revision : 0,
    })),
    relationships: Array.isArray(data.relationships) ? data.relationships : [],
    proposals: Array.isArray(data.proposals) ? data.proposals : [],
    memberships: [],
    invites: [],
    audit: Array.isArray(data.audit) ? data.audit : [],
    claims: Array.isArray(data.myClaims) ? data.myClaims : [],
  };
}

function displayTreeSpaces(state) {
  const activeDemoSpaces = activeSpaces(state, DEMO_ACCOUNT_ID);
  return state.spaces.filter((space) => space.isDbSpace || activeDemoSpaces.includes(space));
}

function selfPersonId(space, members) {
  return space.isDbSpace
    ? space.myLinkedPersonId
    : members.find((person) => person.accountId === DEMO_ACCOUNT_ID)?.id;
}

async function refreshDbSpaceFromServer(spaceId) {
  const response = await fetch(`/api/family-spaces/${spaceId}?limit=2000`, { cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "generic");
  if (data?.id !== spaceId || !Array.isArray(data.persons)) throw new Error("generic");
  updateWorkspace((current) => ({
    ...current,
    spaces: current.spaces.map((item) => item.id === spaceId ? dbSpaceFromResponse(data) : item),
  }));
}

export function useFamilyTreeWorkspace() {
  const t = useTranslations("FamilyWorkspace");
  const tree = useTranslations("FamilyTree");
  const real = useTranslations("RealFamilyTree");
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;
  const sessionUserName = session?.user?.name || session?.user?.displayName || session?.user?.email?.split("@")[0] || "Family Member";
  const { state: workspaceState, storage } = useFamilyWorkspace();
  const [verifiedSessionUserId, setVerifiedSessionUserId] = useState(null);
  const dbLoadRef = useRef(0);
  const state = useMemo(() => ({
    ...workspaceState,
    spaces: workspaceState.spaces.filter((space) => !space.isDbSpace || verifiedSessionUserId === sessionUserId),
  }), [workspaceState, verifiedSessionUserId, sessionUserId]);
  const [notice, setNotice] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [spacesDrawerOpen, setSpacesDrawerOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  const reloadDbSpaces = useCallback(async (selectSpaceId = null, signal = undefined) => {
    const requestId = ++dbLoadRef.current;
    if (!sessionUserId) {
      replaceSessionFamilySpaces([]);
      setLoadError(false);
      return [];
    }
    try {
      const listRes = await fetch("/api/family-spaces", { cache: "no-store", signal });
      if (!listRes.ok) throw new Error("generic");
      const list = await listRes.json();
      if (signal?.aborted || requestId !== dbLoadRef.current) return [];
      if (!Array.isArray(list)) throw new Error("generic");
      const retryable = new Set();
      const details = await Promise.all(list.map(async (sp) => {
        if (typeof sp?.id !== "string") return null;
        try {
          const response = await fetch(`/api/family-spaces/${sp.id}?limit=2000`, { cache: "no-store", signal });
          if (response.ok) {
            const data = await response.json();
            if (data?.id === sp.id && Array.isArray(data.persons)) return dbSpaceFromResponse(data);
          } else if (response.status < 500 && response.status !== 429) {
            return null;
          }
        } catch {
          // A temporary network or response failure can be retried within this session.
        }
        retryable.add(sp.id);
        return null;
      }));
      if (signal?.aborted || requestId !== dbLoadRef.current) return [];
      const dbSpaces = details.filter(Boolean);
      setLoadError(dbSpaces.length !== list.length);
      replaceSessionFamilySpaces(dbSpaces, retryable);
      setVerifiedSessionUserId(sessionUserId);
      if (selectSpaceId) {
        updateWorkspace((current) => ({ ...current, activeSpaceId: selectSpaceId }));
      }
      return dbSpaces;
    } catch (error) {
      if (!signal?.aborted && requestId === dbLoadRef.current) setLoadError(true);
      throw error;
    }
  }, [sessionUserId]);

  const retryLoadSpaces = useCallback(() => reloadDbSpaces().catch(() => {}), [reloadDbSpaces]);

  useEffect(() => {
    replaceSessionFamilySpaces([]);
    if (sessionPending || !sessionUserId) return undefined;

    const controller = new AbortController();
    reloadDbSpaces(null, controller.signal).catch(() => {
      if (!controller.signal.aborted) replaceSessionFamilySpaces([]);
    });
    return () => {
      controller.abort();
      dbLoadRef.current += 1;
      replaceSessionFamilySpaces([]);
    };
  }, [sessionPending, sessionUserId, reloadDbSpaces]);

  const displaySpaces = displayTreeSpaces(state);
  const preferredSpace = useMemo(() => {
    const active = displaySpaces.find((item) => item.id === state.activeSpaceId);
    return active || displaySpaces[0] || null;
  }, [displaySpaces, state.activeSpaceId]);

  function onAction(action) {
    try {
      action();
      setNotice(null);
      return true;
    } catch (error) {
      const key = `errors.${error.message}`;
      const message = t.has(key) ? t(key) : tree.has(key) ? tree(key) : real.has(key) ? real(key) : t("errors.generic");
      setNotice(message);
      toast.error(message);
      return false;
    }
  }

  function switchSpace(id) {
    return onAction(() => updateWorkspace((current) => ({ ...current, activeSpaceId: id })));
  }

  function openSpaces() {
    setSpacesDrawerOpen(true);
  }

  async function handleExportGedcom() {
    if (!preferredSpace || exporting) return;
    setExporting(true);
    try {
      if (preferredSpace.isDbSpace) {
        const response = await fetch(`/api/family-spaces/${preferredSpace.id}/gedcom`, { cache: "no-store" });
        const result = await response.json();
        if (!response.ok || typeof result?.gedcom !== "string" || !Number.isSafeInteger(result.count) ||
            result.count < 0 || (result.gedcom.match(/^0 @[^@\r\n]+@ INDI\r?$/gm) || []).length !== result.count) {
          throw new Error("gedcomExportFailed");
        }
        downloadGedcom(result.gedcom, result.spaceName, result.count);
      } else {
        const count = preferredSpace.persons.filter((person) => !person.draft).length;
        downloadGedcom(exportSpaceToGedcom(preferredSpace), preferredSpace.name, count);
      }
    } catch {
      toast.error(tree("gedcomExportFailed"));
    } finally {
      setExporting(false);
    }
  }

  function downloadGedcom(content, name, count) {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const slug = String(name || "family-tree")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slug || "family-tree"}.ged`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    toast.success(tree("gedcomExportedToast", { name, count }));
  }

  async function handleImportGedcom(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || importing) return;
    setImporting(true);
    try {
      const gedcom = await file.text();
      if (preferredSpace?.isDbSpace) {
        if (!["OWNER", "ADMIN"].includes(preferredSpace.role)) throw new Error("forbidden");
        const response = await fetch(`/api/family-spaces/${preferredSpace.id}/gedcom`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ gedcom, name: file.name }),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok) throw new Error(result?.error || "generic");
        if (!Number.isInteger(result?.importedPeople) || !Number.isInteger(result?.importedLinks)) {
          throw new Error("generic");
        }
        toast.success(tree("gedcomImportedToast", {
          name: file.name, count: result.importedPeople, links: result.importedLinks,
        }));
        setSpacesDrawerOpen(false);
        // The import is already committed. A failed refresh should offer a reload,
        // never suggest repeating the import.
        await reloadDbSpaces().catch(() => {});
        return;
      }
      const importedSpace = parseGedcomToSpace(gedcom, file.name, DEMO_ACCOUNT_ID);
      const saved = onAction(() => updateWorkspace((current) => ({
        ...current,
        activeSpaceId: importedSpace.id,
        spaces: [...current.spaces, importedSpace],
      })));
      if (!saved) return;
      toast.success(tree("gedcomImportedToast", {
        name: importedSpace.name, count: importedSpace.persons.length, links: importedSpace.relationships.length,
      }));
      setSpacesDrawerOpen(false);
    } catch (error) {
      if (error.message === "gedcomEmpty") toast.error(tree("gedcomInvalidError"));
      else onAction(() => { throw error; });
    } finally {
      setImporting(false);
    }
  }

  return {
    t,
    tree,
    state,
    storage,
    notice,
    loadError,
    spacesDrawerOpen,
    setSpacesDrawerOpen,
    displaySpaces,
    preferredSpace,
    sessionUserId,
    sessionUserName,
    reloadDbSpaces,
    retryLoadSpaces,
    onAction,
    switchSpace,
    openSpaces,
    handleExportGedcom,
    exporting,
    importing,
    handleImportGedcom,
  };
}

export function useFamilyTreeSpace(space, onAction) {
  const t = useTranslations("FamilyWorkspace");
  const members = useMemo(() => projectMembers(space), [space]);
  const selfId = selfPersonId(space, members);
  const roleKeyMap = useMemo(() => buildRoleKeyMap(selfId, members), [selfId, members]);
  const [selectedId, setSelectedId] = useState(selfId || members[0]?.id);
  const [editingMember, setEditingMember] = useState(null);
  const [quickAddState, setQuickAddState] = useState({ open: false, target: null, relation: "none" });
  const [view, setView] = useState("tree");
  const [focusId, setFocusId] = useState(null);
  const [branch, setBranch] = useState("all");
  const [collapsedIds, setCollapsedIds] = useState(() => new Set());
  const [query, setQuery] = useState("");
  const [remoteSearchResults, setRemoteSearchResults] = useState([]);
  const [highlightedPathIds, setHighlightedPathIds] = useState([]);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const [manageTab, setManageTab] = useState("relationships");

  useEffect(() => {
    const trimmed = query.trim();
    if (!space?.isDbSpace || !space?.hasMorePeople || trimmed.length < 2) {
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(
        `/api/family-spaces/${encodeURIComponent(space.id)}/people/search?q=${encodeURIComponent(trimmed)}`,
        { cache: "no-store", signal: controller.signal }
      )
        .then((res) => (res.ok ? res.json() : []))
        .then((rows) => {
          if (!controller.signal.aborted && Array.isArray(rows)) {
            setRemoteSearchResults(rows);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setRemoteSearchResults([]);
        });
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, space?.id, space?.isDbSpace, space?.hasMorePeople]);

  const selected = members.find((person) => person.id === selectedId) || members[0];
  const visibleIds = useMemo(
    () => visibleTreeIds(space, selected?.id, branch, collapsedIds),
    [space, selected?.id, branch, collapsedIds],
  );
  const visibleMembers = useMemo(
    () => members.filter((person) => visibleIds.has(person.id)),
    [members, visibleIds],
  );
  const hiddenCounts = useMemo(
    () => new Map(visibleMembers.map((person) => [person.id, hiddenDescendantCount(space, person.id, collapsedIds)])),
    [visibleMembers, space, collapsedIds],
  );
  const descendantCount = selected ? visibleBranchIds(space, selected.id, "descendants").size - 1 : 0;
  const results = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    const local = members.filter((person) =>
      `${person.name} ${person.uid}`.toLocaleLowerCase().includes(trimmed.toLocaleLowerCase())
    );
    if (!space?.isDbSpace || !space?.hasMorePeople || trimmed.length < 2) {
      return local.slice(0, 8);
    }
    const merged = [...local];
    const seen = new Set(local.map((p) => p.id));
    for (const remote of remoteSearchResults) {
      if (remote?.id && !seen.has(remote.id)) {
        seen.add(remote.id);
        merged.push({ ...remote, uid: remote.uid || remote.id.slice(0, 8) });
      }
    }
    return merged.slice(0, 8);
  }, [query, members, space?.isDbSpace, space?.hasMorePeople, remoteSearchResults]);
  const pendingRelationships = space.proposals.filter((item) => item.status === "pending").length;
  const pendingPeople =
    space.persons.filter((person) => person.draft).length +
    space.claims.filter((item) => String(item.status).toLowerCase() === "pending").length;
  const pendingTotal = pendingRelationships + pendingPeople;

  async function refreshDbSpace() {
    return refreshDbSpaceFromServer(space.id);
  }

  useEffect(() => {
    if (!space.isDbSpace || !space.id) return undefined;
    let inFlight = false;
    function handleFocus() {
      if (inFlight || document.visibilityState === "hidden") return;
      inFlight = true;
      refreshDbSpaceFromServer(space.id)
        .catch(() => {})
        .finally(() => { inFlight = false; });
    }
    window.addEventListener("focus", handleFocus);
    return () => { window.removeEventListener("focus", handleFocus); };
  }, [space.isDbSpace, space.id]);

  async function handleAddedPerson(id, options = {}) {
    if (space.isDbSpace) await refreshDbSpace();
    if (!options.draft) selectPerson(id, true, true);
  }

  function selectPerson(id, showDetails = true, center = false) {
    setCollapsedIds(
      (current) =>
        new Set([...current].filter((rootId) => !visibleBranchIds(space, rootId, "descendants").has(id) || rootId === id)),
    );
    setSelectedId(id);
    setFocusId(center ? id : null);
    setBranch("all");
    setHighlightedPathIds([]);
    setView((current) => (current === "list" ? "list" : "tree"));
    setQuery("");
    setMobileDetailsOpen(showDetails && window.matchMedia("(max-width: 1023px)").matches);
  }

  function selectBranch(value) {
    setBranch(value);
    if (value !== "all" && selected) {
      const count = visibleBranchIds(space, selected.id, value).size;
      if (count <= 1) {
        toast.info(t(value === "descendants" ? "branchNoDescendants" : "branchNoAncestors", { name: selected.name }));
      }
    }
  }

  function toggleDescendants() {
    setCollapsedIds((current) => {
      const next = new Set(current);
      if (next.has(selected.id)) next.delete(selected.id);
      else next.add(selected.id);
      return next;
    });
    setMobileDetailsOpen(false);
  }

  function openRelationships() {
    setManageTab("relationships");
    setView("manage");
    setMobileDetailsOpen(false);
    requestAnimationFrame(() => document.getElementById("family-manage-tab")?.focus());
  }

  function openQuickAdd(person, relation) {
    setQuickAddState({ open: true, target: person, relation });
  }

  function openMobileQuickAdd(person, relation) {
    setMobileDetailsOpen(false);
    openQuickAdd(person, relation);
  }

  function editMobileMember(person) {
    setMobileDetailsOpen(false);
    setEditingMember(person);
  }

  function highlightMobilePath(ids) {
    setHighlightedPathIds(ids);
    if (ids.length > 0) setMobileDetailsOpen(false);
  }

  async function saveMember(id, name, revision, details = {}) {
    if (!space.isDbSpace) {
      return onAction(() =>
        updateActiveSpace(space.id, "personEdited", (current) => {
          const updated = editPerson(current, id, name, revision);
          return {
            ...updated,
            persons: updated.persons.map((person) => person.id === id ? { ...person, ...details } : person),
          };
        }),
      );
    }

    try {
      const response = await fetch(`/api/family-spaces/${space.id}/people/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          revision,
          ...(details.gender !== undefined ? { gender: details.gender } : {}),
          birthYear: details.birthYear ?? null,
          deathYear: details.deathYear ?? null,
          biography: details.biography ?? null,
        }),
      });
      const saved = await response.json().catch(() => null);
      if (!response.ok) throw new Error(saved?.error || "generic");
      if (saved?.id !== id || !Number.isInteger(saved.revision)) throw new Error("generic");
      updateWorkspace((current) => ({
        ...current,
        spaces: current.spaces.map((item) => item.id === space.id ? {
          ...item,
          persons: item.persons.map((person) => person.id === id
            ? { ...person, ...saved, accountId: person.accountId }
            : person),
        } : item),
      }));
      return true;
    } catch (error) {
      onAction(() => { throw error; });
      return false;
    }
  }

  return {
    members,
    selfId,
    roleKeyMap,
    selected,
    visibleMembers,
    hiddenCounts,
    descendantCount,
    results,
    pendingRelationships,
    pendingPeople,
    pendingTotal,
    editingMember,
    setEditingMember,
    quickAddState,
    setQuickAddState,
    view,
    setView,
    focusId,
    branch,
    collapsedIds,
    query,
    setQuery,
    highlightedPathIds,
    setHighlightedPathIds,
    mobileDetailsOpen,
    setMobileDetailsOpen,
    manageTab,
    setManageTab,
    selectPerson,
    selectBranch,
    toggleDescendants,
    openRelationships,
    openQuickAdd,
    openMobileQuickAdd,
    editMobileMember,
    highlightMobilePath,
    handleAddedPerson,
    refreshDbSpace,
    saveMember,
  };
}

export function useFamilyTreeKinship(member, members, selfId, highlightedPathIds) {
  const [compareFromOverride, setCompareFromOverride] = useState(null);
  const fallbackCompareId = selfId || members.find((item) => item.id !== member?.id)?.id || member?.id || "";
  const compareFromId =
    compareFromOverride && members.some((item) => item.id === compareFromOverride) ? compareFromOverride : fallbackCompareId;
  const kinship = member && compareFromId ? findKinship(compareFromId, member.id, members) : null;
  const isPathHighlighted =
    Boolean(kinship?.pathIds?.length > 1) &&
    highlightedPathIds.length === kinship.pathIds.length &&
    kinship.pathIds.every((id, idx) => highlightedPathIds[idx] === id);

  return { compareFromId, setCompareFromOverride, kinship, isPathHighlighted };
}
