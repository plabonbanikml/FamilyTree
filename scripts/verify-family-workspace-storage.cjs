const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const file = path.join(__dirname, "../src/features/family-management/hooks/useFamilyWorkspace.js");
const source = fs.readFileSync(file, "utf8")
  .replace(/^import .*;\r?\n/gm, "")
  .replace(/^export /gm, "")
  .concat("\nmodule.exports = { WORKSPACE_KEY, useFamilyWorkspace, updateWorkspace, replaceSessionFamilySpaces };\n");

const storage = new Map();
const localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
};
const person = (id) => ({ id, uid: `FT-${id}`, name: id, revision: 0 });
const space = (id, isDbSpace = false) => ({
  id, name: id, graphRevision: 0, isDbSpace,
  persons: [person(id)], relationships: [], proposals: [], memberships: [], invites: [], audit: [], claims: [],
});
const createDemoWorkspace = () => ({
  version: 2, revision: 0, onboarding: "new", activeSpaceId: "maternal-demo",
  spaces: [space("maternal-demo"), space("paternal-demo")],
});
const context = {
  module: { exports: {} },
  window: { localStorage },
  structuredClone,
  useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
  DEMO_ACCOUNT_ID: "demo-account",
  activeSpaces: (state) => state.spaces,
  createDemoWorkspace,
  migrateLegacy: (_legacy, state) => state,
};
vm.runInNewContext(source, context, { filename: file });
const { WORKSPACE_KEY, useFamilyWorkspace, updateWorkspace, replaceSessionFamilySpaces } = context.module.exports;

const local = space("imported-local");
const priorUserDb = space("prior-user-db", true);
const visibleIds = () => Array.from(useFamilyWorkspace().state.spaces, ({ id }) => id);
assert.deepEqual(visibleIds(), ["maternal-demo", "paternal-demo"]);
storage.set(WORKSPACE_KEY, JSON.stringify({
  version: 2, revision: 1, onboarding: "done", activeSpaceId: priorUserDb.id,
  spaces: [local, priorUserDb],
}));

assert.deepEqual(visibleIds(), [local.id]);
assert.deepEqual(JSON.parse(storage.get(WORKSPACE_KEY)).spaces.map(({ id }) => id), [local.id]);
assert.equal(JSON.parse(storage.get(WORKSPACE_KEY)).activeSpaceId, null);

const currentUserDb = space("current-user-db", true);
replaceSessionFamilySpaces([currentUserDb]);
assert.deepEqual(visibleIds(), [local.id, currentUserDb.id]);
replaceSessionFamilySpaces([], new Set([currentUserDb.id]));
assert.deepEqual(visibleIds(), [local.id, currentUserDb.id], "Transient errors retain the current session's space");
replaceSessionFamilySpaces([]);
replaceSessionFamilySpaces([], new Set([currentUserDb.id]));
assert.deepEqual(visibleIds(), [local.id], "Retry cannot restore a previous session's space");
replaceSessionFamilySpaces([currentUserDb]);
assert.deepEqual(JSON.parse(storage.get(WORKSPACE_KEY)).spaces.map(({ id }) => id), [local.id]);

const imported = space("new-import");
updateWorkspace((state) => ({ ...state, activeSpaceId: imported.id, spaces: [...state.spaces, imported] }));
assert.deepEqual(JSON.parse(storage.get(WORKSPACE_KEY)).spaces.map(({ id }) => id), [local.id, imported.id]);
assert.equal(JSON.parse(storage.get(WORKSPACE_KEY)).activeSpaceId, imported.id);
replaceSessionFamilySpaces([currentUserDb]);
assert.deepEqual(visibleIds(), [local.id, imported.id, currentUserDb.id]);
assert.equal(useFamilyWorkspace().state.activeSpaceId, imported.id);

replaceSessionFamilySpaces([]);
assert.deepEqual(visibleIds(), [local.id, imported.id]);
assert.deepEqual(JSON.parse(storage.get(WORKSPACE_KEY)).spaces.map(({ id }) => id), [local.id, imported.id]);
console.log("Family workspace storage checks passed");
