"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/features/auth/authClient";

export function useFriendsWorkspace() {
  const t = useTranslations("Friends");
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;

  const [section, setSection] = useState("suggestions");
  const [query, setQuery] = useState("");
  const [badgeFilter, setBadgeFilter] = useState("all");

  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const reqRef = useRef(0);

  const loadFriends = useCallback(
    async (signal) => {
      const reqId = ++reqRef.current;
      if (!sessionUserId) {
        setFriends([]);
        setIncoming([]);
        setOutgoing([]);
        setSuggestions([]);
        setError(false);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(false);
      try {
        const res = await fetch("/api/friends", { cache: "no-store", signal });
        if (!res.ok) throw new Error("friends_fetch_failed");
        const data = await res.json();
        if (signal?.aborted || reqId !== reqRef.current) return;
        const me = data?.currentUserId || sessionUserId;
        setFriends(
          (Array.isArray(data?.friends) ? data.friends : []).filter(
            (item) => item.userId !== me
          )
        );
        setIncoming(Array.isArray(data?.incoming) ? data.incoming : []);
        setOutgoing(Array.isArray(data?.outgoing) ? data.outgoing : []);
        setSuggestions(
          (Array.isArray(data?.suggestions) ? data.suggestions : []).filter(
            (item) => item.userId !== me
          )
        );
      } catch {
        if (!signal?.aborted && reqId === reqRef.current) {
          setError(true);
        }
      } finally {
        if (!signal?.aborted && reqId === reqRef.current) {
          setLoading(false);
        }
      }
    },
    [sessionUserId]
  );

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        loadFriends(controller.signal);
      }
    });
    return () => {
      controller.abort();
      reqRef.current += 1;
    };
  }, [sessionPending, sessionUserId, loadFriends]);

  const effectiveLoading = Boolean(sessionUserId) && loading;
  const effectiveError = Boolean(sessionUserId) && error;

  const filterList = useCallback(
    (list) => {
      const q = query.trim().toLowerCase();
      return list.filter((person) => {
        if (badgeFilter !== "all" && person.badge !== badgeFilter) return false;
        if (!q) return true;
        return `${person.name || ""}`.toLowerCase().includes(q);
      });
    },
    [query, badgeFilter]
  );

  const filteredSuggestions = useMemo(
    () => filterList(suggestions),
    [filterList, suggestions]
  );
  const filteredIncoming = useMemo(
    () => filterList(incoming),
    [filterList, incoming]
  );
  const filteredOutgoing = useMemo(
    () => filterList(outgoing),
    [filterList, outgoing]
  );
  const filteredFriends = useMemo(
    () => filterList(friends),
    [filterList, friends]
  );

  async function mutate(payload, key, toastFn) {
    setBusyId(key);
    try {
      const res = await fetch("/api/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        toast.error(t("actionError"));
        return;
      }
      await loadFriends();
      toastFn?.();
    } catch {
      toast.error(t("actionError"));
    } finally {
      setBusyId(null);
    }
  }

  return {
    section,
    setSection,
    query,
    setQuery,
    badgeFilter,
    setBadgeFilter,
    friends,
    incoming,
    outgoing,
    suggestions,
    filteredSuggestions,
    filteredIncoming,
    filteredOutgoing,
    filteredFriends,
    totalRequests: incoming.length + outgoing.length,
    effectiveLoading,
    effectiveError,
    busyId,
    loadFriends,
    mutate,
  };
}
