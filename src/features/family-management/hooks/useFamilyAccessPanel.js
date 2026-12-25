"use client";

import { useEffect, useRef, useState } from "react";
import { DEMO_ACCOUNT_ID, DEMO_PERSON } from "@/mocks/familyWorkspaces";
import {
  activeSpaces,
  changeMembership,
  createSpace,
  requestMembership,
} from "@/features/family-management/domain/workspace";
import { updateWorkspace } from "@/features/family-management/hooks/useFamilyWorkspace";

async function readApiJson(response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "generic");
  if (data === null) throw new Error("generic");
  return data;
}

export function useFamilyAccessPanel({
  state,
  space,
  locale,
  onAction,
  sessionUserId = null,
  sessionUserName = "",
  onReloadSpaces = null,
}) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dbMemberships, setDbMemberships] = useState([]);
  const [incomingInvites, setIncomingInvites] = useState([]);
  const savingRef = useRef(false);
  const onActionRef = useRef(onAction);
  const membershipsLoadRef = useRef(0);

  const isDbMode = Boolean(sessionUserId);
  const isDbSpace = Boolean(space?.isDbSpace);

  useEffect(() => {
    onActionRef.current = onAction;
  }, [onAction]);

  useEffect(() => {
    if (!isDbMode) {
      setDbMemberships([]);
      setIncomingInvites([]);
      return undefined;
    }
    const controller = new AbortController();
    const request = ++membershipsLoadRef.current;
    Promise.all([
      fetch("/api/family-memberships", { cache: "no-store", signal: controller.signal }).then(readApiJson),
      fetch("/api/family-invitations", { cache: "no-store", signal: controller.signal })
        .then((res) => (res.ok ? res.json() : []))
        .catch(() => []),
    ])
      .then(([list, invites]) => {
        if (controller.signal.aborted || request !== membershipsLoadRef.current) return;
        if (Array.isArray(list)) setDbMemberships(list);
        if (Array.isArray(invites)) setIncomingInvites(invites);
      })
      .catch((error) => {
        if (!controller.signal.aborted && request === membershipsLoadRef.current) {
          onActionRef.current(() => {
            throw error;
          });
        }
      });
    return () => {
      controller.abort();
    };
  }, [isDbMode]);

  async function reloadMemberships() {
    if (!isDbMode) return;
    const request = ++membershipsLoadRef.current;
    const [list, invites] = await Promise.all([
      fetch("/api/family-memberships", { cache: "no-store" }).then(readApiJson),
      fetch("/api/family-invitations", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : []))
        .catch(() => []),
    ]);
    if (request === membershipsLoadRef.current) {
      if (Array.isArray(list)) setDbMemberships(list);
      if (Array.isArray(invites)) setIncomingInvites(invites);
    }
  }

  async function runDbAction(action) {
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    try {
      await action();
      return true;
    } catch (error) {
      onAction(() => {
        throw error;
      });
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  const available = activeSpaces(state, DEMO_ACCOUNT_ID);
  const requests = isDbMode
    ? dbMemberships
        .filter((member) => String(member.status || "").toLowerCase() !== "active")
        .map((member) => ({
          space: { id: member.spaceId, name: member.space?.name || "", lang: member.space?.lang || "en" },
          member: { status: String(member.status || "unknown").toLowerCase() },
        }))
    : state.spaces.flatMap((item) =>
        item.memberships
          .filter((member) => member.accountId === DEMO_ACCOUNT_ID && member.status !== "active")
          .map((member) => ({ space: item, member })),
      );
  const transition = (spaceId, status) =>
    onAction(() => updateWorkspace((current) => changeMembership(current, spaceId, DEMO_ACCOUNT_ID, status)));

  async function handleCreateFamily(event) {
    event.preventDefault();
    if (!isDbMode) {
      if (
        onAction(() =>
          updateWorkspace((current) =>
            createSpace(current, {
              id: crypto.randomUUID(),
              name,
              lang: locale,
              accountId: DEMO_ACCOUNT_ID,
              person: DEMO_PERSON,
            }),
          ),
        )
      ) {
        setName("");
      }
      return;
    }
    await runDbAction(async () => {
      const created = await readApiJson(
        await fetch("/api/family-spaces", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            selfName: (sessionUserName || "Family Owner").trim(),
            lang: /[\u0980-\u09ff]/.test(name) ? "bn" : locale,
          }),
        }),
      );
      if (typeof created?.id !== "string") throw new Error("generic");
      setName("");
      await onReloadSpaces?.(created.id);
    });
  }

  async function handleJoinByCode(event) {
    event.preventDefault();
    if (!isDbMode) {
      if (onAction(() => updateWorkspace((current) => requestMembership(current, code, DEMO_ACCOUNT_ID, Date.now())))) {
        setCode("");
      }
      return;
    }
    await runDbAction(async () => {
      await readApiJson(
        await fetch("/api/family-invitations/accept", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: code.trim() }),
        }),
      );
      setCode("");
      await reloadMemberships();
      await onReloadSpaces?.();
    });
  }

  async function handleActivateMembership(spaceId) {
    await runDbAction(async () => {
      await readApiJson(await fetch(`/api/family-spaces/${spaceId}/membership/activate`, { method: "POST" }));
      await reloadMemberships();
      await onReloadSpaces?.(spaceId);
    });
  }

  async function handleLeaveSpace() {
    if (!isDbSpace) {
      transition(space.id, "left");
      setLeaveConfirm(false);
      return;
    }
    await runDbAction(async () => {
      await readApiJson(await fetch(`/api/family-spaces/${space.id}/membership/leave`, { method: "POST" }));
      setLeaveConfirm(false);
      await reloadMemberships();
      await onReloadSpaces?.();
    });
  }

  const canLeave = Boolean(space && (isDbSpace ? space.role !== "OWNER" : space.ownerId !== DEMO_ACCOUNT_ID));

  return {
    name,
    setName,
    code,
    setCode,
    leaveConfirm,
    setLeaveConfirm,
    saving,
    incomingInvites,
    isDbMode,
    available,
    requests,
    canLeave,
    transition,
    handleCreateFamily,
    handleJoinByCode,
    handleActivateMembership,
    handleLeaveSpace,
  };
}
