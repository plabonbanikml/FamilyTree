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
import { findKinship } from "@/features/family-tree/utils/relationshipCalculator";

function dbSpaceFromResponse(data) {
  return {
    id: data.id,
    name: data.name,
    lang: data.lang || "en",
    ownerId: data.ownerId,
    role: data.role,
    graphRevision: Number.isInteger(data.graphRevision) ? data.graphRevision : 0,
    isDbSpace: true,
    myLinkedPersonId: data.myLinkedPersonId || null,
    persons: data.persons.map((person) => ({
      ...person,
      revision: Number.isInteger(person.revision) ? person.revision : 0,
    })),
    relationships: Array.isArray(data.relationships) ? data.relationships : [],
    proposals: Array.isArray(data.proposals) ? data.proposals : [],
    memberships: [],
    invites: [],
    audit: [],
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
  const [spacesDrawerOpen, setSpacesDrawerOpen] = useState(false);

  const reloadDbSpaces = useCallback(async (selectSpaceId = null, signal = undefined) => {
    const requestId = ++dbLoadRef.current;
    if (!sessionUserId) {
      replaceSessionFamilySpaces([]);
      return [];
    }
    const listRes = await fetch("/api/family-spaces", { cache: "no-store", signal });
    if (!listRes.ok) throw new Error("generic");
    const list = await listRes.json().catch(() => []);
    if (signal?.aborted || requestId !== dbLoadRef.current || !Array.isArray(list)) return [];
    const details = await Promise.all(
      list.map((sp) =>
        fetch(`/api/family-spaces/${sp.id}?limit=2000`, { cache: "no-store", signal })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ),
    );
    if (signal?.aborted || requestId !== dbLoadRef.current) return [];
    const dbSpaces = details
      .filter((d) => d && d.id && Array.isArray(d.persons))
      .map(dbSpaceFromResponse);
    replaceSessionFamilySpaces(dbSpaces);
    setVerifiedSessionUserId(sessionUserId);
    if (selectSpaceId) {
      updateWorkspace((current) => ({ ...current, activeSpaceId: selectSpaceId }));
    }
    return dbSpaces;
  }, [sessionUserId]);

  useEffect(() => {
    replaceSessionFamilySpaces([]);
    if (sessionPending || !sessionUserId) return undefined;

    const controller = new AbortController();
    reloadDbSpaces(null, controller.signal).catch(() => {
      if (!controller.signal.aborted) replaceSessionFamilySpaces([]);
    });
    return () => {
      controller.abort();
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
      const message = t.has(key) ? t(key) : tree.has(key) ? tree(key) : t("errors.generic");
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

  function handleExportGedcom() {
    if (!preferredSpace) return;
    const content = exportSpaceToGedcom(preferredSpace);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const slug = String(preferredSpace.name || "family-tree")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slug || "family-tree"}.ged`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    const count = preferredSpace.persons.filter((p) => !p.draft).length;
    toast.success(tree("gedcomExportedToast", { name: preferredSpace.name, count }));
  }

  function handleImportGedcom(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (preferredSpace?.isDbSpace) {
        try {
          if (!["OWNER", "ADMIN"].includes(preferredSpace.role)) throw new Error("forbidden");
          const response = await fetch(`/api/family-spaces/${preferredSpace.id}/gedcom`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ gedcom: String(reader.result || ""), name: file.name }),
          });
          const result = await response.json().catch(() => null);
          if (!response.ok) throw new Error(result?.error || "generic");
          if (!Number.isInteger(result?.importedPeople) || !Number.isInteger(result?.importedLinks)) {
            throw new Error("generic");
          }
          await refreshDbSpaceFromServer(preferredSpace.id);
          toast.success(tree("gedcomImportedToast", {
            name: file.name,
            count: result.importedPeople,
            links: result.importedLinks,
          }));
          setSpacesDrawerOpen(false);
        } catch (error) {
          onAction(() => { throw error; });
        }
        return;
      }
      try {
        const importedSpace = parseGedcomToSpace(String(reader.result || ""), file.name, DEMO_ACCOUNT_ID);
        onAction(() =>
          updateWorkspace((current) => ({
            ...current,
            activeSpaceId: importedSpace.id,
            spaces: [...current.spaces, importedSpace],
          })),
        );
        toast.success(
          tree("gedcomImportedToast", {
            name: importedSpace.name,
            count: importedSpace.persons.length,
            links: importedSpace.relationships.length,
          }),
        );
        setSpacesDrawerOpen(false);
      } catch {
        toast.error(tree("gedcomInvalidError"));
      }
    };
    reader.readAsText(file);
  }

  return {
    t,
    tree,
    state,
    storage,
    notice,
    spacesDrawerOpen,
    setSpacesDrawerOpen,
    displaySpaces,
    preferredSpace,
    sessionUserId,
    sessionUserName,
    reloadDbSpaces,
    onAction,
    switchSpace,
    openSpaces,
    handleExportGedcom,
    handleImportGedcom,
  };
}

export function useFamilyTreeSpace(space, onAction) {
  const t = useTranslations("FamilyWorkspace");
  const members = useMemo(() => projectMembers(space), [space]);
  const selfId = selfPersonId(space, members);
  const [selectedId, setSelectedId] = useState(selfId || members[0]?.id);
  const [editingMember, setEditingMember] = useState(null);
  const [quickAddState, setQuickAddState] = useState({ open: false, target: null, relation: "none" });
  const [view, setView] = useState("tree");
  const [focusId, setFocusId] = useState(null);
  const [branch, setBranch] = useState("all");
  const [collapsedIds, setCollapsedIds] = useState(() => new Set());
  const [query, setQuery] = useState("");
  const [highlightedPathIds, setHighlightedPathIds] = useState([]);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const [manageTab, setManageTab] = useState("relationships");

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
  const results = query.trim()
    ? members
        .filter((person) => `${person.name} ${person.uid}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
        .slice(0, 8)
    : [];
  const pendingRelationships = space.proposals.filter((item) => item.status === "pending").length;
  const pendingPeople =
    space.persons.filter((person) => person.draft).length +
    space.claims.filter((item) => String(item.status).toLowerCase() === "pending").length;
  const pendingTotal = pendingRelationships + pendingPeople;

  async function refreshDbSpace() {
    return refreshDbSpaceFromServer(space.id);
  }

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
          gender: details.gender || null,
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
