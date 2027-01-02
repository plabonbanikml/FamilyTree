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

export function useFamilyAccessPanel({
  state,
  space,
  locale,
  onAction,
  sessionPending = false,
  sessionUserId = null,
  sessionUserName = "",
  onReloadSpaces = null,
}) {
  const t = useTranslations("FamilyWorkspace");
  const [name, setName] = useState("");
  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [incomingInvites, setIncomingInvites] = useState([]);
  const savingRef = useRef(false);
  const onActionRef = useRef(onAction);
  const invitesLoadRef = useRef(0);

  const isDbMode = Boolean(sessionUserId);
  const isDbSpace = Boolean(space?.isDbSpace);

  useEffect(() => {
    onActionRef.current = onAction;
  }, [onAction]);

  useEffect(() => {
    if (!isDbMode) {
      setIncomingInvites([]);
      return undefined;
    }
    const controller = new AbortController();
    const request = ++invitesLoadRef.current;
    fetch("/api/family-invitations", { cache: "no-store", signal: controller.signal })
      .then((res) => (res.ok ? res.json() : []))
      .then((invites) => {
        if (controller.signal.aborted || request !== invitesLoadRef.current) return;
        if (Array.isArray(invites)) setIncomingInvites(invites);
      })
      .catch(() => {
        if (!controller.signal.aborted && request === invitesLoadRef.current) {
          setIncomingInvites([]);
        }
      });
    return () => {
      controller.abort();
    };
  }, [isDbMode]);

  async function reloadInvites() {
    if (!isDbMode) return;
    const request = ++invitesLoadRef.current;
    const invites = await fetch("/api/family-invitations", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : []))
      .catch(() => []);
    if (request === invitesLoadRef.current && Array.isArray(invites)) {
      setIncomingInvites(invites);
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

  const available = isDbMode ? state.spaces.filter((item) => item?.isDbSpace) : [];

  async function handleCreateFamily(event) {
    event.preventDefault();
    if (sessionPending || !isDbMode) return;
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

  async function handleRespondInvitation(invitation, decision) {
    if (!isDbMode || !invitation?.id) return;
    await runDbAction(async () => {
      const result = await readApiJson(
        await fetch(`/api/family-invitations/${encodeURIComponent(invitation.id)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision }),
        }),
      );
      await reloadInvites();
      window.dispatchEvent(new Event("familytree:notifications-refresh"));
      if (decision === "ACCEPT") {
        toast.success(t("inviteAcceptedToast", { name: invitation.space?.name || t("unknown") }));
        await onReloadSpaces?.(result.spaceId);
      } else {
        toast.success(t("inviteDeclinedToast", { name: invitation.space?.name || t("unknown") }));
      }
    });
  }

  async function handleLeaveSpace() {
    if (!isDbSpace) return;
    await runDbAction(async () => {
      await readApiJson(await fetch(`/api/family-spaces/${space.id}/membership/leave`, { method: "POST" }));
      setLeaveConfirm(false);
      await reloadInvites();
      await onReloadSpaces?.();
    });
  }

  const canLeave = Boolean(space && isDbSpace && space.role !== "OWNER");

  return {
    name,
    setName,
    leaveConfirm,
    setLeaveConfirm,
    saving,
    incomingInvites,
    isDbMode,
    available,
    canLeave,
    handleCreateFamily,
    handleRespondInvitation,
    handleLeaveSpace,
  };
}
