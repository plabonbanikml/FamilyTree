"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/features/auth/authClient";
import {
  messagingMutation,
  messagingRequest,
} from "@/features/messaging/client";

export function useGroupsDirectory() {
  const t = useTranslations("Messaging");
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;

  const [groups, setGroups] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const reqRef = useRef(0);

  const loadGroups = useCallback(async () => {
    const reqId = ++reqRef.current;
    if (!sessionUserId) {
      setGroups([]);
      setSpaces([]);
      setLoading(false);
      setError(false);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const [threadsRes, contactsRes] = await Promise.all([
        messagingRequest("/api/messages/threads"),
        messagingRequest("/api/messages/contacts"),
      ]);
      if (reqId !== reqRef.current) return;
      const items = Array.isArray(threadsRes?.items) ? threadsRes.items : [];
      setGroups(items.filter((item) => item.kind === "GROUP"));
      setSpaces(Array.isArray(contactsRes?.spaces) ? contactsRes.spaces : []);
    } catch {
      if (reqId === reqRef.current) setError(true);
    } finally {
      if (reqId === reqRef.current) setLoading(false);
    }
  }, [sessionUserId]);

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    Promise.resolve().then(() => loadGroups());
    return () => {
      reqRef.current += 1;
    };
  }, [sessionPending, sessionUserId, loadGroups]);

  const hasSelectableMembers = useMemo(
    () => spaces.some((sp) => (sp?.members || []).length > 0),
    [spaces]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => `${g.title || ""}`.toLowerCase().includes(q));
  }, [groups, query]);

  async function handleCreate({ spaceId, name, memberIds }) {
    const targetSpaceId = spaceId || spaces[0]?.id;
    if (!name?.trim() || !targetSpaceId || !memberIds?.length) {
      toast.error(t("living.groupsCreate.selectMemberError"));
      return false;
    }
    setCreating(true);
    try {
      await messagingMutation("/api/messages/threads", "POST", {
        spaceId: targetSpaceId,
        kind: "GROUP",
        title: name.trim(),
        memberIds,
      });
      setCreateOpen(false);
      await loadGroups();
      toast.success(t("living.groupsCreate.createdToast"));
      return true;
    } catch {
      toast.error(t("living.actionError"));
      return false;
    } finally {
      setCreating(false);
    }
  }

  const effectiveLoading = Boolean(sessionUserId) && loading;

  return {
    groups,
    spaces,
    filtered,
    hasSelectableMembers,
    effectiveLoading,
    error,
    loadGroups,
    query,
    setQuery,
    createOpen,
    setCreateOpen,
    creating,
    handleCreate,
  };
}
