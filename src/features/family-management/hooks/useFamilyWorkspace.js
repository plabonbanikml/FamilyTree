"use client";

import { useSyncExternalStore } from "react";
import { createDemoWorkspace, DEMO_ACCOUNT_ID } from "@/mocks/familyWorkspaces";
import { activeSpaces, migrateLegacy } from "../domain/workspace";

export const WORKSPACE_KEY = "familytree-workspaces-demo-v2";
const initial = createDemoWorkspace();
const serverSnapshot = JSON.stringify({ state: initial, storage: "saved" });
let snapshot = serverSnapshot;
let observedRaw;
let sessionSpaces = [];
const listeners = new Set();

const localSpaces = (spaces) => spaces.filter((space) => !space.isDbSpace);
const withSessionSpaces = (state) => ({ ...state, spaces: [...localSpaces(state.spaces), ...sessionSpaces] });

function valid(state) {
  return state?.version === 2 && Number.isInteger(state.revision) && Array.isArray(state.spaces) && state.spaces.every((space) =>
    typeof space.id === "string" && typeof space.name === "string" && Number.isInteger(space.graphRevision) &&
    ["persons", "relationships", "proposals", "memberships", "invites", "audit", "claims"].every((key) => Array.isArray(space[key])) &&
    space.persons.every((person) => typeof person.id === "string" && typeof person.name === "string" && typeof person.uid === "string" && Number.isInteger(person.revision)) &&
    space.relationships.every((edge) => [edge.id, edge.from, edge.to, edge.type].every((value) => typeof value === "string")) &&
    space.memberships.every((member) => typeof member.accountId === "string" && typeof member.status === "string") &&
    space.invites.every((invite) => typeof invite.code === "string" && typeof invite.expiresAt === "string") &&
    space.proposals.every((proposal) => proposal.edge && typeof proposal.edge.from === "string" && typeof proposal.edge.to === "string")
  );
}

function getSnapshot() {
  if (typeof window === "undefined") return serverSnapshot;
  let raw;
  let legacy;
  try {
    raw = window.localStorage.getItem(WORKSPACE_KEY);
    if (!raw) legacy = window.localStorage.getItem("familytree-family-tree-demo-v1");
  } catch {
    const previous = JSON.parse(snapshot);
    snapshot = JSON.stringify({ ...previous, storage: "unavailable" });
    return snapshot;
  }
  if (raw === observedRaw) return snapshot;
  observedRaw = raw;
  try {
    if (raw) {
      const parsed = JSON.parse(raw);
      const spaces = parsed.spaces.filter((space) => !space.isDbSpace);
      const activeSpaceId = spaces.some((space) => space.id === parsed.activeSpaceId) ? parsed.activeSpaceId : null;
      const localState = { ...parsed, activeSpaceId, spaces };
      if (!valid(localState)) throw new Error("invalid");
      if (spaces.length !== parsed.spaces.length || activeSpaceId !== parsed.activeSpaceId) {
        observedRaw = JSON.stringify(localState);
        window.localStorage.setItem(WORKSPACE_KEY, observedRaw);
      }
      snapshot = JSON.stringify({ state: withSessionSpaces(localState), storage: "saved" });
    } else {
      let state = createDemoWorkspace();
      if (legacy) state = migrateLegacy(JSON.parse(legacy), state, DEMO_ACCOUNT_ID);
      state = withSessionSpaces(state);
      snapshot = JSON.stringify({ state, storage: "saved" });
    }
  } catch {
    const previous = JSON.parse(snapshot);
    snapshot = JSON.stringify({ ...previous, storage: "corrupt", corruptKey: raw ? WORKSPACE_KEY : "familytree-family-tree-demo-v1" });
  }
  return snapshot;
}

function subscribe(listener) {
  listeners.add(listener);
  const onStorage = (event) => { if (event.key === WORKSPACE_KEY || event.key === null) { observedRaw = undefined; listener(); } };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(listener); window.removeEventListener("storage", onStorage); };
}

export function updateWorkspace(updater) {
  const current = JSON.parse(getSnapshot());
  if (current.storage === "corrupt") throw new Error("storageCorrupt");
  const next = { ...updater(structuredClone(current.state)), revision: current.state.revision + 1 };
  if (!valid(next)) throw new Error("invalidData");
  sessionSpaces = next.spaces.filter((space) => space.isDbSpace);
  const persistedSpaces = localSpaces(next.spaces);
  const persistedActiveSpaceId = persistedSpaces.some((space) => space.id === next.activeSpaceId) ? next.activeSpaceId : null;
  const raw = JSON.stringify({ ...next, activeSpaceId: persistedActiveSpaceId, spaces: persistedSpaces });
  let storage = "saved";
  try { window.localStorage.setItem(WORKSPACE_KEY, raw); observedRaw = raw; }
  catch { storage = "unavailable"; }
  snapshot = JSON.stringify({ state: next, storage });
  for (const listener of listeners) listener();
}

export function replaceSessionFamilySpaces(spaces, retryableIds = new Set()) {
  const current = JSON.parse(getSnapshot());
  const retained = sessionSpaces.filter((space) => retryableIds.has(space.id));
  sessionSpaces = [...spaces.filter((space) => space.isDbSpace), ...retained];
  const allSpaces = [...localSpaces(current.state.spaces), ...sessionSpaces];
  const activeSpaceId = allSpaces.some((space) => space.id === current.state.activeSpaceId)
    ? current.state.activeSpaceId
    : allSpaces[0]?.id || null;
  snapshot = JSON.stringify({
    ...current,
    state: { ...current.state, activeSpaceId, spaces: allSpaces },
  });
  for (const listener of listeners) listener();
}

export function downloadCorruptWorkspace() {
  const current = JSON.parse(getSnapshot());
  if (current.storage !== "corrupt") throw new Error("invalidTransition");
  const raw = window.localStorage.getItem(current.corruptKey);
  if (raw === null) throw new Error("invalidTransition");
  const url = URL.createObjectURL(new Blob([raw], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "familytree-demo-backup.txt";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function resetCorruptWorkspace() {
  const current = JSON.parse(getSnapshot());
  if (current.storage !== "corrupt") throw new Error("invalidTransition");
  const state = createDemoWorkspace();
  sessionSpaces = [];
  const raw = JSON.stringify(state);
  window.localStorage.setItem(WORKSPACE_KEY, raw);
  observedRaw = raw;
  snapshot = JSON.stringify({ state, storage: "saved" });
  for (const listener of listeners) listener();
}

export function updateActiveSpace(spaceId, action, updater) {
  updateWorkspace((state) => {
    const existing =
      activeSpaces(state, DEMO_ACCOUNT_ID).find((item) => item.id === spaceId) ||
      state.spaces.find((item) => item.id === spaceId && (item.id === "maternal-demo" || item.id === "paternal-demo"));
    if (!existing) throw new Error("noAccess");
    const hasDemoMembership = existing.memberships.some(
      (member) => member.accountId === DEMO_ACCOUNT_ID && member.status === "active",
    );
    const space = hasDemoMembership
      ? existing
      : {
          ...existing,
          memberships: [
            ...existing.memberships.filter((member) => member.accountId !== DEMO_ACCOUNT_ID),
            { accountId: DEMO_ACCOUNT_ID, status: "active", role: "member" },
          ],
        };
    const next = updater(space);
    next.audit = [...space.audit, { id: crypto.randomUUID(), action, time: new Date().toISOString(), actor: DEMO_ACCOUNT_ID }];
    return { ...state, spaces: state.spaces.map((item) => item.id === spaceId ? next : item) };
  });
}

export function useFamilyWorkspace() {
  const value = useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
  return JSON.parse(value);
}

export function makeInviteCode() {
  // Rejection sampling keeps each decimal digit equally likely. Demo codes never grant real access.
  let code = "";
  while (code.length < 16) { const bytes = crypto.getRandomValues(new Uint8Array(24)); for (const byte of bytes) if (byte < 250 && code.length < 16) code += String(byte % 10); }
  return code;
}
