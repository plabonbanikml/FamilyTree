"use client";

import { useSyncExternalStore } from "react";

const EMPTY_STATE = {
  version: 2,
  revision: 0,
  onboarding: "new",
  activeSpaceId: null,
  spaces: [],
};

const serverSnapshot = JSON.stringify({ state: EMPTY_STATE, storage: "saved" });
let snapshot = serverSnapshot;
let sessionSpaces = [];
const listeners = new Set();

function valid(state) {
  return (
    state?.version === 2 &&
    Number.isInteger(state.revision) &&
    Array.isArray(state.spaces) &&
    state.spaces.every(
      (space) =>
        space?.isDbSpace === true &&
        typeof space.id === "string" &&
        typeof space.name === "string" &&
        Number.isInteger(space.graphRevision) &&
        ["persons", "relationships", "proposals", "memberships", "invites", "audit", "claims"].every((key) =>
          Array.isArray(space[key]),
        ) &&
        space.persons.every(
          (person) =>
            typeof person.id === "string" &&
            typeof person.name === "string" &&
            typeof person.uid === "string" &&
            Number.isInteger(person.revision),
        ) &&
        space.relationships.every((edge) =>
          [edge.id, edge.from, edge.to, edge.type].every((value) => typeof value === "string"),
        ),
    )
  );
}

function getSnapshot() {
  if (typeof window === "undefined") return serverSnapshot;
  return snapshot;
}

function subscribe(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function updateWorkspace(updater) {
  const current = JSON.parse(getSnapshot());
  const next = { ...updater(structuredClone(current.state)), revision: current.state.revision + 1 };
  const dbSpaces = Array.isArray(next.spaces) ? next.spaces.filter((space) => space?.isDbSpace === true) : [];
  const nextState = {
    ...next,
    activeSpaceId: dbSpaces.some((space) => space.id === next.activeSpaceId) ? next.activeSpaceId : dbSpaces[0]?.id || null,
    spaces: dbSpaces,
  };
  if (!valid(nextState)) throw new Error("invalidData");
  sessionSpaces = dbSpaces;
  snapshot = JSON.stringify({ state: nextState, storage: "saved" });
  for (const listener of listeners) listener();
}

export function replaceSessionFamilySpaces(spaces, retryableIds = new Set()) {
  const current = JSON.parse(getSnapshot());
  const incoming = spaces.filter((space) => space?.isDbSpace === true && typeof space.id === "string");
  const seenIds = new Set(incoming.map((space) => space.id));
  const retained = sessionSpaces.filter((space) => retryableIds.has(space.id) && !seenIds.has(space.id));
  sessionSpaces = [...incoming, ...retained];
  const activeSpaceId = sessionSpaces.some((space) => space.id === current.state.activeSpaceId)
    ? current.state.activeSpaceId
    : sessionSpaces[0]?.id || null;
  snapshot = JSON.stringify({
    state: { ...current.state, activeSpaceId, spaces: sessionSpaces },
    storage: "saved",
  });
  for (const listener of listeners) listener();
}

export function updateActiveSpace(spaceId, _action, updater) {
  updateWorkspace((state) => {
    const existing = state.spaces.find((item) => item.id === spaceId && item.isDbSpace === true);
    if (!existing) throw new Error("noAccess");
    const next = updater(existing);
    return { ...state, spaces: state.spaces.map((item) => (item.id === spaceId ? next : item)) };
  });
}

export function useFamilyWorkspace() {
  const value = useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
  return JSON.parse(value);
}
