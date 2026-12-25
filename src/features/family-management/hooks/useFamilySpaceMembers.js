"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { authClient } from "@/features/auth/authClient";

export function useFamilySpaceMembers() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;
  const sessionUserName = session?.user?.name || session?.user?.email?.split("@")[0] || "";
  const sessionUserImage = session?.user?.image || null;

  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const requestRef = useRef(0);

  const loadSpaces = useCallback(async (signal) => {
    const reqId = ++requestRef.current;
    if (!sessionUserId) {
      setSpaces([]);
      setError(false);
      setLoading(false);
      return [];
    }

    setLoading(true);
    setError(false);
    try {
      const listRes = await fetch("/api/family-spaces", { cache: "no-store", signal });
      if (!listRes.ok) throw new Error("fetch_failed");
      const list = await listRes.json();
      if (signal?.aborted || reqId !== requestRef.current) return [];
      if (!Array.isArray(list)) throw new Error("invalid_response");

      const details = await Promise.all(
        list.map(async (sp) => {
          if (typeof sp?.id !== "string") return null;
          try {
            const res = await fetch(`/api/family-spaces/${sp.id}?limit=2000`, {
              cache: "no-store",
              signal,
            });
            if (!res.ok) return null;
            const data = await res.json();
            if (data?.id !== sp.id || !Array.isArray(data.persons)) return null;
            return {
              id: data.id,
              name: data.name || sp.name || "Family Space",
              role: data.role || sp.role || "MEMBER",
              myLinkedPersonId: data.myLinkedPersonId || null,
              persons: data.persons,
            };
          } catch {
            return null;
          }
        }),
      );

      if (signal?.aborted || reqId !== requestRef.current) return [];
      const loaded = details.filter(Boolean);
      setSpaces(loaded);
      setError(list.length > 0 && loaded.length !== list.length);
      return loaded;
    } catch {
      if (!signal?.aborted && reqId === requestRef.current) {
        setError(true);
      }
      return [];
    } finally {
      if (!signal?.aborted && reqId === requestRef.current) {
        setLoading(false);
      }
    }
  }, [sessionUserId]);

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        loadSpaces(controller.signal);
      }
    });
    return () => {
      controller.abort();
      requestRef.current += 1;
    };
  }, [sessionPending, sessionUserId, loadSpaces]);

  const effectiveSpaces = useMemo(
    () => (sessionUserId ? spaces : []),
    [sessionUserId, spaces],
  );
  const effectiveLoading = Boolean(sessionUserId) && loading;
  const effectiveError = Boolean(sessionUserId) && error;

  const retry = useCallback(() => {
    loadSpaces();
  }, [loadSpaces]);

  const getMembersForSpace = useCallback(
    (spaceId) => {
      if (!spaceId) return [];
      const space = effectiveSpaces.find((item) => item.id === spaceId);
      if (!space) return [];
      return space.persons
        .filter((person) => {
          if (!person?.linked) return false;
          if (person.accountId && person.accountId === sessionUserId) return false;
          if (space.myLinkedPersonId && person.id === space.myLinkedPersonId) return false;
          return true;
        })
        .map((person) => ({
          id: person.accountId || person.id,
          personId: person.id,
          name: person.name || "Family member",
          lang: person.lang || "en",
          portrait: person.customPhoto || null,
          uid: person.uid || "",
        }));
    },
    [effectiveSpaces, sessionUserId],
  );

  return useMemo(
    () => ({
      sessionUserId,
      sessionUserName,
      sessionUserImage,
      sessionPending,
      loading: effectiveLoading,
      error: effectiveError,
      retry,
      spaces: effectiveSpaces,
      getMembersForSpace,
    }),
    [
      sessionUserId,
      sessionUserName,
      sessionUserImage,
      sessionPending,
      effectiveLoading,
      effectiveError,
      retry,
      effectiveSpaces,
      getMembersForSpace,
    ],
  );
}
