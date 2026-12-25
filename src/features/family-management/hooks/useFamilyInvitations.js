"use client";

import { useEffect, useRef, useState } from "react";
import { INVITATION_DIRECTORY } from "@/mocks/familyTree";
import { DEMO_ACCOUNT_ID } from "@/mocks/familyWorkspaces";
import {
  makeInviteCode,
  updateActiveSpace,
  updateWorkspace,
} from "@/features/family-management/hooks/useFamilyWorkspace";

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
  const [target, setTarget] = useState(space.isDbSpace ? "" : INVITATION_DIRECTORY[0].uid);
  const [dbInvites, setDbInvites] = useState([]);
  const [dbMemberships, setDbMemberships] = useState([]);
  const [generatedCodes, setGeneratedCodes] = useState({});
  const [transferTargetId, setTransferTargetId] = useState("");
  const [transferConfirm, setTransferConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const onActionRef = useRef(onAction);
  const loadRequest = useRef(0);
  const canReviewDb = space.isDbSpace && ["OWNER", "ADMIN"].includes(space.role);
  const canShowPanel = space.isDbSpace ? canReviewDb : space.ownerId === DEMO_ACCOUNT_ID;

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

  async function reloadDbData() {
    const request = ++loadRequest.current;
    const { invitations, memberships } = await loadDbInvitations(space.id);
    if (request === loadRequest.current) {
      setDbInvites(invitations);
      setDbMemberships(memberships);
    }
  }

  async function generate() {
    if (space.isDbSpace) {
      if (savingRef.current) return;
      savingRef.current = true;
      setSaving(true);
      try {
        const recipientId = target.trim();
        const response = await fetch(`/api/family-spaces/${space.id}/invitations`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetUserId: recipientId }),
        });
        const created = await readApiJson(response);
        if (typeof created.id !== "string" || typeof created.code !== "string") throw new Error("generic");
        setGeneratedCodes((current) => ({ ...current, [created.id]: created.code }));
        setDbInvites((current) => [
          { id: created.id, targetUserId: recipientId, status: "OPEN", expiresAt: created.expiresAt },
          ...current.filter((invite) => invite.id !== created.id),
        ]);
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
      return;
    }
    onAction(() =>
      updateWorkspace((state) => {
        let code = makeInviteCode();
        while (state.spaces.some((item) => item.invites.some((invite) => invite.code === code))) code = makeInviteCode();
        return {
          ...state,
          spaces: state.spaces.map((item) =>
            item.id !== space.id
              ? item
              : {
                  ...item,
                  invites: [
                    ...item.invites,
                    {
                      id: crypto.randomUUID(),
                      code,
                      targetAccountId: target,
                      status: "open",
                      expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
                    },
                  ],
                },
          ),
        };
      }),
    );
  }

  async function revoke(invite) {
    if (!space.isDbSpace) {
      onAction(() =>
        updateActiveSpace(space.id, "inviteRevoked", (current) => ({
          ...current,
          invites: current.invites.map((item) => (item.id === invite.id ? { ...item, status: "revoked" } : item)),
        })),
      );
      return;
    }
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await readApiJson(await fetch(`/api/family-spaces/${space.id}/invitations/${invite.id}`, { method: "PATCH" }));
      setDbInvites((current) => current.map((item) => (item.id === invite.id ? { ...item, status: "REVOKED" } : item)));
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

  const invites = space.isDbSpace
    ? dbInvites.map((invite) => ({
        id: invite.id,
        targetAccountId: invite.targetUserId,
        status: String(invite.status || "unknown").toLowerCase(),
        expiresAt: invite.expiresAt,
        code: generatedCodes[invite.id] || null,
      }))
    : space.invites.filter((invite) => !invite.sample);
  const memberships = space.isDbSpace
    ? dbMemberships
        .filter((member) => member.userId !== space.ownerId && member.userId !== sessionUserId && member.role !== "OWNER")
        .map((member) => ({
          accountId: member.userId,
          name: member.user?.displayName,
          status: String(member.status || "unknown").toLowerCase(),
          canReview: member.role === "MEMBER" || (member.role === "ADMIN" && space.role === "OWNER"),
        }))
    : space.memberships.filter((member) => member.accountId !== DEMO_ACCOUNT_ID);

  return {
    canShowPanel,
    target,
    setTarget,
    transferTargetId,
    setTransferTargetId,
    transferConfirm,
    setTransferConfirm,
    saving,
    invites,
    memberships,
    generate,
    revoke,
    reviewDbMembership,
    transferOwnership,
  };
}
