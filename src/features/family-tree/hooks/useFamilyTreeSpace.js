"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  updateActiveSpace,
  updateWorkspace,
} from "@/features/family-management/client";
import {
  visibleBranchIds,
  visibleTreeIds,
  hiddenDescendantCount,
} from "@/features/family-tree/domain/branches";
import {
  editPerson,
  projectMembers,
} from "@/features/family-tree/domain/relationships";
import { buildRoleKeyMap } from "@/features/family-tree/utils/relationshipCalculator";

export function dbSpaceFromResponse(data) {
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
    unplacedMembers: Array.isArray(data.unplacedMembers) ? data.unplacedMembers : [],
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

function selfPersonId(space) {
  return space?.myLinkedPersonId || null;
}

async function refreshDbSpaceFromServer(spaceId) {
  const response = await fetch(`/api/family-spaces/${spaceId}?limit=2000`, {
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "generic");
  if (data?.id !== spaceId || !Array.isArray(data.persons)) {
    throw new Error("generic");
  }
  updateWorkspace((current) => ({
    ...current,
    spaces: current.spaces.map((item) =>
      item.id === spaceId ? dbSpaceFromResponse(data) : item
    ),
  }));
}

export function useFamilyTreeSpace(space, onAction) {
  const t = useTranslations("FamilyWorkspace");
  const members = useMemo(() => projectMembers(space), [space]);
  const selfId = selfPersonId(space, members);
  const roleKeyMap = useMemo(
    () => buildRoleKeyMap(selfId, members),
    [selfId, members]
  );
  const [selectedId, setSelectedId] = useState(selfId || members[0]?.id);
  const [editingMember, setEditingMember] = useState(null);
  const [quickAddState, setQuickAddState] = useState({
    open: false,
    target: null,
    relation: "none",
  });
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

  const selected =
    members.find((person) => person.id === selectedId) || members[0];
  const visibleIds = useMemo(
    () => visibleTreeIds(space, selected?.id, branch, collapsedIds),
    [space, selected?.id, branch, collapsedIds]
  );
  const visibleMembers = useMemo(
    () => members.filter((person) => visibleIds.has(person.id)),
    [members, visibleIds]
  );
  const hiddenCounts = useMemo(
    () =>
      new Map(
        visibleMembers.map((person) => [
          person.id,
          hiddenDescendantCount(space, person.id, collapsedIds),
        ])
      ),
    [visibleMembers, space, collapsedIds]
  );
  const descendantCount = selected
    ? visibleBranchIds(space, selected.id, "descendants").size - 1
    : 0;
  const results = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    const local = members.filter((person) =>
      `${person.name} ${person.uid}`
        .toLocaleLowerCase()
        .includes(trimmed.toLocaleLowerCase())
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
  }, [
    query,
    members,
    space?.isDbSpace,
    space?.hasMorePeople,
    remoteSearchResults,
  ]);
  const pendingRelationships = space.proposals.filter(
    (item) => item.status === "pending"
  ).length;
  const pendingPeople =
    space.persons.filter((person) => person.draft).length +
    space.claims.filter(
      (item) => String(item.status).toLowerCase() === "pending"
    ).length;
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
        .finally(() => {
          inFlight = false;
        });
    }
    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [space.isDbSpace, space.id]);

  async function handleAddedPerson(id, options = {}) {
    if (space.isDbSpace) await refreshDbSpace();
    if (!options.draft) selectPerson(id, true, true);
  }

  function selectPerson(id, showDetails = true, center = false) {
    setCollapsedIds(
      (current) =>
        new Set(
          [...current].filter(
            (rootId) =>
              !visibleBranchIds(space, rootId, "descendants").has(id) ||
              rootId === id
          )
        )
    );
    setSelectedId(id);
    setFocusId(center ? id : null);
    setBranch("all");
    setHighlightedPathIds([]);
    setView((current) => (current === "list" ? "list" : "tree"));
    setQuery("");
    setMobileDetailsOpen(
      showDetails && window.matchMedia("(max-width: 1023px)").matches
    );
  }

  function selectBranch(value) {
    setBranch(value);
    if (value !== "all" && selected) {
      const count = visibleBranchIds(space, selected.id, value).size;
      if (count <= 1) {
        toast.info(
          t(
            value === "descendants"
              ? "branchNoDescendants"
              : "branchNoAncestors",
            { name: selected.name }
          )
        );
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
    requestAnimationFrame(() =>
      document.getElementById("family-manage-tab")?.focus()
    );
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
            persons: updated.persons.map((person) =>
              person.id === id ? { ...person, ...details } : person
            ),
          };
        })
      );
    }

    try {
      const response = await fetch(
        `/api/family-spaces/${space.id}/people/${id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            revision,
            ...(details.gender !== undefined ? { gender: details.gender } : {}),
            birthYear: details.birthYear ?? null,
            deathYear: details.deathYear ?? null,
            isDeceased: Boolean(details.isDeceased),
            biography: details.biography ?? null,
            ...(details.visibility ? { visibility: details.visibility } : {}),
          }),
        }
      );
      const saved = await response.json().catch(() => null);
      if (!response.ok) throw new Error(saved?.error || "generic");
      if (saved?.id !== id || !Number.isInteger(saved.revision)) {
        throw new Error("generic");
      }
      updateWorkspace((current) => ({
        ...current,
        spaces: current.spaces.map((item) =>
          item.id === space.id
            ? {
                ...item,
                persons: item.persons.map((person) =>
                  person.id === id
                    ? { ...person, ...saved, accountId: person.accountId }
                    : person
                ),
              }
            : item
        ),
      }));
      return true;
    } catch (error) {
      onAction(() => {
        throw error;
      });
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
