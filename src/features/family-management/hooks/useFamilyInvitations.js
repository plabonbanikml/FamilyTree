"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

async function readApiJson(response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "generic");
  if (data === null) throw new Error("generic");
  return data;
}

async function loadDbInvitations(spaceId, signal) {
  const [invitationResponse, membershipResponse] = await Promise.all([
    fetch(`/api/family-spaces/${spaceId}/invitations`, { cache: "no-store", signal }),
    fetch(`/api/family-spaces/${spaceId}/memberships`, { cache: "no-store", signal }),
  ]);
  const [invitations, memberships] = await Promise.all([
    readApiJson(invitationResponse),
    readApiJson(membershipResponse),
  ]);
  if (!Array.isArray(invitations) || !Array.isArray(memberships)) throw new Error("generic");
  return { invitations, memberships };
}

export function useFamilyInvitations({ space, onAction, sessionUserId, onRefresh }) {
  const t = useTranslations("FamilyWorkspace");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [dbInvites, setDbInvites] = useState([]);
  const [dbMemberships, setDbMemberships] = useState([]);
  const [transferTargetId, setTransferTargetId] = useState("");
  const [transferConfirm, setTransferConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const onActionRef = useRef(onAction);
  const loadRequest = useRef(0);
  const searchRequest = useRef(0);
  const canReviewDb = space.isDbSpace && ["OWNER", "ADMIN"].includes(space.role);
  const canShowPanel = canReviewDb;

  useEffect(() => {
    onActionRef.current = onAction;
  }, [onAction]);

  useEffect(() => {
    if (!canReviewDb) return undefined;
    const controller = new AbortController();
    const request = ++loadRequest.current;
    loadDbInvitations(space.id, controller.signal)
      .then(({ invitations, memberships }) => {
        if (controller.signal.aborted || request !== loadRequest.current) return;
        setDbInvites(invitations);
        setDbMemberships(memberships);
      })
      .catch((error) => {
        if (!controller.signal.aborted && request === loadRequest.current) {
          onActionRef.current(() => {
            throw error;
          });
        }
      });
    return () => {
      controller.abort();
    };
  }, [space.id, canReviewDb]);

  useEffect(() => {
    if (!canReviewDb) return undefined;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      setSearchError(false);
      return undefined;
    }
    const controller = new AbortController();
    const request = ++searchRequest.current;
    setSearching(true);
    setSearchError(false);
    const timer = window.setTimeout(() => {
      fetch(`/api/family-spaces/${space.id}/invitations/search?q=${encodeURIComponent(trimmed)}`, {
        cache: "no-store",
        signal: controller.signal,
      })
        .then(readApiJson)
        .then((list) => {
          if (controller.signal.aborted || request !== searchRequest.current) return;
          setResults(Array.isArray(list) ? list : []);
        })
        .catch(() => {
          if (!controller.signal.aborted && request === searchRequest.current) {
            setResults([]);
            setSearchError(true);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted && request === searchRequest.current) {
            setSearching(false);
          }
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, space.id, canReviewDb]);

  async function reloadDbData() {
    const request = ++loadRequest.current;
    const { invitations, memberships } = await loadDbInvitations(space.id);
    if (request === loadRequest.current) {
      setDbInvites(invitations);
      setDbMemberships(memberships);
    }
  }

  async function sendInvite(candidate) {
    if (!space.isDbSpace || !candidate?.id || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const response = await fetch(`/api/family-spaces/${space.id}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: candidate.id }),
      });
      const created = await readApiJson(response);
      if (typeof created.id !== "string") throw new Error("generic");
      setResults((current) =>
        current.map((item) => (item.id === candidate.id ? { ...item, hasOpenInvite: true } : item)),
      );
      setDbInvites((current) => [
        {
          id: created.id,
          targetUserId: candidate.id,
          targetUser: { displayName: candidate.displayName },
          status: "OPEN",
          expiresAt: created.expiresAt,
        },
        ...current.filter((invite) => invite.id !== created.id),
      ]);
      toast.success(t("inviteSentToast", { name: candidate.displayName }));
      await reloadDbData();
      await onRefresh?.();
    } catch (error) {
      onAction(() => {
        throw error;
      });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function revoke(invite) {
    if (!space.isDbSpace || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await readApiJson(await fetch(`/api/family-spaces/${space.id}/invitations/${invite.id}`, { method: "PATCH" }));
      setDbInvites((current) => current.map((item) => (item.id === invite.id ? { ...item, status: "REVOKED" } : item)));
      setResults((current) =>
        current.map((item) => (item.id === invite.targetUserId ? { ...item, hasOpenInvite: false } : item)),
      );
      toast.success(t("inviteRevokedToast", { name: invite.recipientName || t("unknown") }));
      await reloadDbData();
      await onRefresh?.();
    } catch (error) {
      onAction(() => {
        throw error;
      });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function reviewDbMembership(userId, decision) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await readApiJson(
        await fetch(`/api/family-spaces/${space.id}/memberships/${userId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision }),
        }),
      );
      await reloadDbData();
      await onRefresh?.();
    } catch (error) {
      onAction(() => {
        throw error;
      });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function transferOwnership() {
    if (!space.isDbSpace || space.role !== "OWNER" || !transferTargetId || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await readApiJson(
        await fetch(`/api/family-spaces/${space.id}/ownership`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetUserId: transferTargetId }),
        }),
      );
      setTransferConfirm(false);
      setTransferTargetId("");
      await onRefresh?.();
    } catch (error) {
      onAction(() => {
        throw error;
      });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  const invites = dbInvites.map((invite) => ({
    id: invite.id,
    targetUserId: invite.targetUserId,
    recipientName: invite.targetUser?.displayName || "",
    status: String(invite.status || "unknown").toLowerCase(),
    expiresAt: invite.expiresAt,
  }));
  const memberships = dbMemberships
    .filter((member) => member.userId !== space.ownerId && member.userId !== sessionUserId && member.role !== "OWNER" && member.status === "ACTIVE")
    .map((member) => ({
      accountId: member.userId,
      name: member.user?.displayName,
      role: String(member.role || "MEMBER").toLowerCase(),
      status: String(member.status || "unknown").toLowerCase(),
      canReview: member.role === "MEMBER" || (member.role === "ADMIN" && space.role === "OWNER"),
    }));

  return {
    canShowPanel,
    query,
    setQuery,
    results,
    searching,
    searchError,
    transferTargetId,
    setTransferTargetId,
    transferConfirm,
    setTransferConfirm,
    saving,
    invites,
    memberships,
    sendInvite,
    revoke,
    reviewDbMembership,
    transferOwnership,
  };
}
