"use client";

import { useSyncExternalStore } from "react";

const SERVER_SNAPSHOT = [];

let cachedProfiles = SERVER_SNAPSHOT;
const listeners = new Set();

function notify() {
  for (const listener of listeners) listener();
}

function readProfiles() {
  return cachedProfiles;
}

function writeProfiles(nextProfiles) {
  cachedProfiles = nextProfiles;
  notify();
}

function subscribe(listener) {
  listeners.add(listener);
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
