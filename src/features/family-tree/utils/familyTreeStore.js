import { FAMILY_MEMBERS, FAMILY_TREE_STORAGE_KEY, INITIAL_INVITATIONS } from "@/mocks/familyTree";

const INITIAL_STATE = { members: FAMILY_MEMBERS, invitations: INITIAL_INVITATIONS };
const INITIAL_SNAPSHOT = JSON.stringify(INITIAL_STATE);
const listeners = new Set();
let currentSnapshot = INITIAL_SNAPSHOT;

function readSnapshot() {
  try {
    const saved = window.localStorage.getItem(FAMILY_TREE_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed?.members) && Array.isArray(parsed?.invitations)) currentSnapshot = saved;
    }
    return currentSnapshot;
  } catch {
    return currentSnapshot;
  }
}

export function getFamilyTreeSnapshot() {
  return readSnapshot();
}

export function getFamilyTreeServerSnapshot() {
  return INITIAL_SNAPSHOT;
}

export function subscribeToFamilyTree(callback) {
  listeners.add(callback);
  const onStorage = (event) => {
    if (event.key === null) currentSnapshot = INITIAL_SNAPSHOT;
    if (event.key === FAMILY_TREE_STORAGE_KEY || event.key === null) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function updateFamilyTreeState(updater) {
  const current = JSON.parse(readSnapshot());
  const next = updater(current);
  currentSnapshot = JSON.stringify(next);
  try {
    window.localStorage.setItem(FAMILY_TREE_STORAGE_KEY, currentSnapshot);
  } catch {
    // Keep this as a working in-memory preview when browser storage is unavailable.
  }
  for (const listener of listeners) listener();
}
