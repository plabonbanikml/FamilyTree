"use client";

import { useSyncExternalStore } from "react";
import { createInitialVaultState } from "@/features/death-vault/utils";

const STORAGE_KEY = "familytree-death-vault-v2";
const SERVER_SNAPSHOT = createInitialVaultState();

let cachedRaw = null;
let cachedState = SERVER_SNAPSHOT;
const listeners = new Set();

function notifyListeners() {
  for (const listener of listeners) listener();
}

function readState() {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedState = SERVER_SNAPSHOT;
      return cachedState;
    }
    if (raw === cachedRaw) return cachedState;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.version === 2 && Array.isArray(parsed.items)) {
      cachedRaw = raw;
      cachedState = parsed;
      return cachedState;
    }
  } catch {
    // Fall back gracefully if storage is unavailable or corrupted.
  }
  return SERVER_SNAPSHOT;
}

function writeState(nextState) {
  cachedState = nextState;
  if (typeof window !== "undefined") {
    try {
      const serialized = JSON.stringify(nextState);
      cachedRaw = serialized;
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Continue in-memory even if localStorage quota fails.
    }
  }
  notifyListeners();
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

export function updateDeathVault(updater) {
  const current = readState();
  const next = typeof updater === "function" ? updater(current) : updater;
  writeState(next);
  return next;
}

export function resetDeathVault() {
  const fresh = createInitialVaultState();
  writeState(fresh);
  return fresh;
}

export function useDeathVaultStore() {
  return useSyncExternalStore(subscribe, readState, () => SERVER_SNAPSHOT);
}
