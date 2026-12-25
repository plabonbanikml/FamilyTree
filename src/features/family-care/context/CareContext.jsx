"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { authClient } from "@/features/auth/authClient";

const EMPTY_CARE = { grants: [], tasks: [], prescriptions: [] };
const CareContext = createContext(null);

export function CareProvider({ children }) {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;

  const [care, setCare] = useState(EMPTY_CARE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const fetchCare = useCallback(async () => {
    if (!sessionUserId) {
      setCare(EMPTY_CARE);
      setError(false);
      setLoading(false);
      return EMPTY_CARE;
    }
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/family-care", { cache: "no-store" });
      if (!res.ok) throw new Error("care_fetch_failed");
      const data = await res.json();
      const next = {
        grants: Array.isArray(data?.grants) ? data.grants : [],
        tasks: Array.isArray(data?.tasks) ? data.tasks : [],
        prescriptions: Array.isArray(data?.prescriptions)
          ? data.prescriptions
          : [],
      };
      setCare(next);
      return next;
    } catch {
      setError(true);
      return EMPTY_CARE;
    } finally {
      setLoading(false);
    }
  }, [sessionUserId]);

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    let alive = true;
    Promise.resolve().then(async () => {
      if (alive) await fetchCare();
    });
    return () => {
      alive = false;
    };
  }, [sessionPending, sessionUserId, fetchCare]);

  const effectiveCare = useMemo(
    () => (sessionUserId ? care : EMPTY_CARE),
    [sessionUserId, care]
  );
  const effectiveLoading = Boolean(sessionUserId) && loading;
  const effectiveError = Boolean(sessionUserId) && error;

  const value = useMemo(
    () => ({
      care: effectiveCare,
      setCare,
      currentUserId: sessionUserId,
      loading: effectiveLoading,
      error: effectiveError,
      refresh: fetchCare,
    }),
    [effectiveCare, sessionUserId, effectiveLoading, effectiveError, fetchCare]
  );

  return <CareContext.Provider value={value}>{children}</CareContext.Provider>;
}

export function useCare() {
  const value = useContext(CareContext);
  if (!value) throw new Error("CareProvider is required");
  return value;
}
