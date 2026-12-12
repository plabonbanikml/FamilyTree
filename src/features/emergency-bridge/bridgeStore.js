"use client";

import { useSyncExternalStore } from "react";
import { INITIAL_BRIDGE_PROFILES } from "@/features/emergency-bridge/data/bridgeSeed";

const STORAGE_KEY = "familytree-emergency-bridge-v2";
const SERVER_SNAPSHOT = INITIAL_BRIDGE_PROFILES;

let cachedRaw = null;
let cachedProfiles = SERVER_SNAPSHOT;
const listeners = new Set();

function notify() {
  for (const listener of listeners) listener();
}

function readProfiles() {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedProfiles = SERVER_SNAPSHOT;
      return cachedProfiles;
    }
    if (raw === cachedRaw) return cachedProfiles;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.automation) {
      cachedRaw = raw;
      cachedProfiles = parsed;
      return cachedProfiles;
    }
  } catch {
    // Fallback to initial profiles if storage is blocked or invalid.
  }
  return SERVER_SNAPSHOT;
}

function writeProfiles(nextProfiles) {
  cachedProfiles = nextProfiles;
  if (typeof window !== "undefined") {
    try {
      const serialized = JSON.stringify(nextProfiles);
      cachedRaw = serialized;
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Continue in memory if localStorage fails.
    }
  }
  notify();
}

function subscribe(listener) {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY) {
        cachedRaw = null;
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => listeners.delete(listener);
}

export function updateBridgeProfiles(updater) {
  const current = readProfiles();
  const next = typeof updater === "function" ? updater(current) : updater;
  writeProfiles(next);
  return next;
}

export function recordBridgeDispatch(profileId, scanRecord) {
  return updateBridgeProfiles((profiles) =>
    profiles.map((entry) =>
      entry.id === profileId
        ? { ...entry, scans: [scanRecord, ...(entry.scans || [])].slice(0, 25) }
        : entry,
    ),
  );
}

export function useBridgeStore() {
  return useSyncExternalStore(subscribe, readProfiles, () => SERVER_SNAPSHOT);
}
