"use client";

import { useEffect, useRef, useState } from "react";
import { updateActiveSpace, requestClaim, reviewClaim } from "@/features/family-management/client";
import { DEMO_ACCOUNT_ID } from "@/mocks/familyWorkspaces";

async function readApiResponse(response) {
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error || "generic");
  return result;
}

async function fetchPendingClaims(spaceId) {
  const claims = await readApiResponse(await fetch(`/api/family-spaces/${spaceId}/claims`, { cache: "no-store" }));
  if (!Array.isArray(claims)) throw new Error("generic");
  return claims;
}

async function fetchReversibleMerges(spaceId, signal) {
  const merges = await readApiResponse(await fetch(`/api/family-spaces/${spaceId}/people/merges`, { cache: "no-store", signal }));
  if (!Array.isArray(merges)) throw new Error("generic");
  return merges;
}

function normalizeClaim(claim, sessionUserId) {
  return {
    ...claim,
    accountId: claim.accountId || claim.userId || sessionUserId || null,
    status: String(claim.status || "").toLowerCase(),
  };
}

export function usePersonReviewPanel({
  space,
  t,
  onAction,
  onRefresh,
  sessionUserId = null,
  sessionUserName = null,
}) {
  const [personId, setPersonId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const onActionRef = useRef(onAction);
  const claimsLoadRef = useRef(0);
  const [serverClaims, setServerClaims] = useState({ spaceId: null, claims: [] });
  const [duplicateTargetId, setDuplicateTargetId] = useState("");
  const [duplicateResults, setDuplicateResults] = useState(null);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const [reversibleMerges, setReversibleMerges] = useState(null);
  const [mergeRequest, setMergeRequest] = useState(0);
  const duplicatesLoadRef = useRef(0);
  const canReviewDb = space.isDbSpace && ["OWNER", "ADMIN"].includes(space.role);

  useEffect(() => {
    onActionRef.current = onAction;
  }, [onAction]);

  useEffect(() => {
    const requestId = ++claimsLoadRef.current;
    if (!canReviewDb) return undefined;
    let active = true;
    fetchPendingClaims(space.id)
      .then((claims) => {
        if (active && requestId === claimsLoadRef.current) setServerClaims({ spaceId: space.id, claims });
      })
      .catch((error) => {
        if (active && requestId === claimsLoadRef.current) onActionRef.current(() => { throw error; });
      });
    return () => {
      active = false;
    };
  }, [canReviewDb, space.id]);

  useEffect(() => {
    if (!canReviewDb) return undefined;
    const controller = new AbortController();
    fetchReversibleMerges(space.id, controller.signal)
      .then((merges) => {
        if (!controller.signal.aborted) setReversibleMerges({ spaceId: space.id, merges });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setReversibleMerges({ spaceId: space.id, failed: true });
        onActionRef.current(() => { throw error; });
      });
    return () => {
      controller.abort();
    };
  }, [canReviewDb, space.id, mergeRequest]);

  useEffect(() => {
    return () => {
      duplicatesLoadRef.current += 1;
    };
  }, [space.id, canReviewDb]);

  const personName = (id) => space.persons.find((person) => person.id === id)?.name || t("unknown");
  const accountName = (id) => {
    if (space.isDbSpace) return id === sessionUserId ? sessionUserName || t("unknown") : t("unknown");
    if (id === DEMO_ACCOUNT_ID) return t("demoAccount");
    return space.persons.find((person) => person.accountId === id)?.name || t("unknown");
  };
  const drafts = space.persons.filter((person) => person.draft);
  const selectedTarget = space.persons.find((person) => person.id === duplicateTargetId && !person.draft);
  const visibleDuplicates =
    selectedTarget &&
    duplicateResults?.spaceId === space.id &&
    duplicateResults.targetId === duplicateTargetId &&
    duplicateResults.revision === selectedTarget.revision
      ? duplicateResults.candidates
      : null;
  const mergeList = reversibleMerges?.spaceId === space.id ? reversibleMerges : null;
  const claimAccounts = space.isDbSpace
    ? sessionUserId && !space.myLinkedPersonId
      ? [{ accountId: sessionUserId, status: "active" }]
      : []
    : space.memberships.filter(
        (member) =>
          member.status === "active" && !space.persons.some((person) => person.accountId === member.accountId),
      );
  const claims = space.isDbSpace
    ? [
        ...new Map(
          [
            ...space.claims,
            ...(canReviewDb && serverClaims.spaceId === space.id ? serverClaims.claims : []),
          ]
            .filter((claim) => claim && typeof claim.id === "string")
            .map((claim) => {
              const normalized = normalizeClaim(claim, sessionUserId);
              return [normalized.id, normalized];
            }),
        ).values(),
      ]
    : space.claims;

  async function runDbAction(url, options, reload = null) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await readApiResponse(await fetch(url, options));
      if (reload === "merges") setDuplicateResults(null);
      try {
        await onRefresh?.();
      } finally {
        if (reload === "merges") reloadReversibleMerges();
      }
      if (reload === "claims" && canReviewDb) {
        const requestId = ++claimsLoadRef.current;
        const nextClaims = await fetchPendingClaims(space.id);
        if (requestId === claimsLoadRef.current) setServerClaims({ spaceId: space.id, claims: nextClaims });
      }
    } catch (error) {
      onAction(() => { throw error; });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function reloadReversibleMerges() {
    setReversibleMerges(null);
    setMergeRequest((request) => request + 1);
  }

  function selectDuplicateTarget(id) {
    duplicatesLoadRef.current += 1;
    setDuplicateTargetId(id);
    setDuplicateResults(null);
    setCheckingDuplicates(false);
  }

  async function checkDuplicates() {
    if (!selectedTarget || checkingDuplicates || savingRef.current) return;
    const requestId = ++duplicatesLoadRef.current;
    setCheckingDuplicates(true);
    setDuplicateResults(null);
    try {
      const candidates = await readApiResponse(
        await fetch(`/api/family-spaces/${space.id}/people/${selectedTarget.id}/duplicates`, { cache: "no-store" }),
      );
      if (!Array.isArray(candidates)) throw new Error("generic");
      if (requestId === duplicatesLoadRef.current) {
        setDuplicateResults({
          spaceId: space.id,
          targetId: selectedTarget.id,
          revision: selectedTarget.revision,
          candidates,
        });
      }
    } catch (error) {
      if (requestId === duplicatesLoadRef.current) onAction(() => { throw error; });
    } finally {
      if (requestId === duplicatesLoadRef.current) setCheckingDuplicates(false);
    }
  }

  function mergeDuplicate(source, target) {
    if (!canReviewDb || source.linked) return;
    return runDbAction(
      `/api/family-spaces/${space.id}/people/merge`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceId: source.id,
          targetId: target.id,
          sourceRevision: source.revision,
          targetRevision: target.revision,
        }),
      },
      "merges",
    );
  }

  function undoMerge(merge) {
    if (!canReviewDb || checkingDuplicates) return;
    return runDbAction(`/api/family-spaces/${space.id}/people/merges/${merge.id}/undo`, { method: "POST" }, "merges");
  }

  function publishDraft(person) {
    if (space.isDbSpace) {
      return runDbAction(`/api/family-spaces/${space.id}/people/${person.id}/publish`, { method: "POST" });
    }
    return onAction(() =>
      updateActiveSpace(space.id, "draftPublished", (current) => ({
        ...current,
        persons: current.persons.map((item) =>
          item.id === person.id ? { ...item, draft: false, revision: item.revision + 1 } : item,
        ),
      })),
    );
  }

  function requestConnection(event) {
    event.preventDefault();
    if (space.isDbSpace) {
      if (!personId || !accountId) return;
      return runDbAction(`/api/family-spaces/${space.id}/people/${personId}/claims`, { method: "POST" }, "claims");
    }
    return onAction(() =>
      updateActiveSpace(space.id, "claimRequested", (current) =>
        requestClaim(current, { id: crypto.randomUUID(), personId, accountId }),
      ),
    );
  }

  function reviewConnection(claim, decision) {
    if (space.isDbSpace) {
      return runDbAction(
        `/api/family-spaces/${space.id}/claims/${claim.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision }),
        },
        "claims",
      );
    }
    return onAction(() =>
      updateActiveSpace(space.id, "claimReviewed", (current) => reviewClaim(current, claim.id, decision)),
    );
  }

  const canRequestClaim =
    !space.isDbSpace ||
    (claimAccounts.length > 0 && !claims.some((claim) => claim.accountId === sessionUserId && claim.status === "pending"));
  const claimPeople = space.persons.filter(
    (person) => !person.draft && !person.accountId && (!space.isDbSpace || (!person.linked && person.visibility !== "RESTRICTED")),
  );

  return {
    personId,
    setPersonId,
    accountId,
    setAccountId,
    saving,
    checkingDuplicates,
    canReviewDb,
    personName,
    accountName,
    drafts,
    selectedTarget,
    visibleDuplicates,
    mergeList,
    claimAccounts,
    claims,
    canRequestClaim,
    claimPeople,
    reloadReversibleMerges,
    selectDuplicateTarget,
    checkDuplicates,
    mergeDuplicate,
    undoMerge,
    publishDraft,
    requestConnection,
    reviewConnection,
  };
}
