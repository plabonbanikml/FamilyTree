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

const EmergencyContext = createContext(null);

function normalizeAlert(alert) {
  if (!alert || !alert.id) return null;
  const tasks = Array.isArray(alert.tasks) ? alert.tasks : [];
  const slots = Array.isArray(alert.slots) ? alert.slots : [];
  const coordinators = Array.isArray(alert.coordinators) && alert.coordinators.length
    ? alert.coordinators
    : [alert.authorId];

  const participantSet = new Set([...coordinators]);
  for (const t of tasks) {
    if (t.volunteerId) participantSet.add(t.volunteerId);
  }
  for (const s of slots) {
    for (const v of s.volunteers || []) {
      if (v.userId || v.id) participantSet.add(v.userId || v.id);
    }
  }

  return {
    id: alert.id,
    spaceId: alert.spaceId || null,
    authorId: alert.authorId,
    authorName: alert.authorName || "Family member",
    authorAvatar: alert.authorAvatar || null,
    coordinatorId: alert.authorId,
    coordinators,
    participants: Array.from(participantSet),
    affectedMemberName: alert.affectedMemberName || "",
    title: alert.title || "",
    category: alert.category || "other",
    priority: alert.priority || "high",
    lifecycle: alert.lifecycle || "active",
    visibility: alert.visibility || "family",
    urgencyScore: Number(alert.urgencyScore ?? 10),
    description: alert.description || "",
    resolutionSummary: alert.resolutionSummary || "",
    location: alert.location || "",
    bloodGroup: alert.bloodGroup || "",
    contactPhone: alert.contactPhone || "",
    createdAt: alert.createdAt || new Date().toISOString(),
    updatedAt: alert.updatedAt || alert.createdAt || new Date().toISOString(),
    tasks,
    slots,
    updates: Array.isArray(alert.updates) ? alert.updates : [],
    comments: Array.isArray(alert.comments) ? alert.comments : [],
    assignmentRequests: Array.isArray(alert.assignmentRequests)
      ? alert.assignmentRequests
      : [],
  };
}

export function EmergencyProvider({ children }) {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;

  const [emergencies, setEmergencies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const fetchAlerts = useCallback(async () => {
    if (!sessionUserId) {
      setEmergencies([]);
      setError(false);
      setLoading(false);
      return [];
    }
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/emergencies", { cache: "no-store" });
      if (!res.ok) throw new Error("fetch_failed");
      const data = await res.json();
      const normalized = Array.isArray(data?.alerts)
        ? data.alerts.map(normalizeAlert).filter(Boolean)
        : [];
      setEmergencies(normalized);
      return normalized;
    } catch {
      setError(true);
      return [];
    } finally {
      setLoading(false);
    }
  }, [sessionUserId]);

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    let alive = true;
    Promise.resolve().then(async () => {
      if (alive) await fetchAlerts();
    });
    return () => {
      alive = false;
    };
  }, [sessionPending, sessionUserId, fetchAlerts]);

  const effectiveEmergencies = useMemo(
    () => (sessionUserId ? emergencies : []),
    [sessionUserId, emergencies]
  );
  const effectiveLoading = Boolean(sessionUserId) && loading;
  const effectiveError = Boolean(sessionUserId) && error;

  const value = useMemo(
    () => ({
      emergencies: effectiveEmergencies,
      setEmergencies,
      currentUserId: sessionUserId,
      loading: effectiveLoading,
      error: effectiveError,
      refresh: fetchAlerts,
    }),
    [effectiveEmergencies, sessionUserId, effectiveLoading, effectiveError, fetchAlerts]
  );

  return (
    <EmergencyContext.Provider value={value}>
      {children}
    </EmergencyContext.Provider>
  );
}

export function useEmergency() {
  const value = useContext(EmergencyContext);
  if (!value) throw new Error("EmergencyProvider is required");
  return value;
}
