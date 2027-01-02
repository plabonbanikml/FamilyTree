const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const file = path.join(__dirname, "../src/features/family-management/hooks/useFamilyWorkspace.js");
const source = fs
  .readFileSync(file, "utf8")
  .replace(/^import .*;\r?\n/gm, "")
  .replace(/^export /gm, "")
  .concat("\nmodule.exports = { useFamilyWorkspace, updateWorkspace, updateActiveSpace, replaceSessionFamilySpaces };\n");

const person = (id) => ({ id, uid: `FT-${id}`, name: id, revision: 0 });
const space = (id, isDbSpace = false) => ({
  id,
  name: id,
  graphRevision: 0,
  isDbSpace,
  persons: [person(id)],
  relationships: [],
  proposals: [],
  memberships: [],
  invites: [],
  audit: [],
  claims: [],
});

let localStorageTouched = false;
const context = {
  module: { exports: {} },
  window: {
    localStorage: {
      getItem: () => {
        localStorageTouched = true;
        return null;
      },
      setItem: () => {
        localStorageTouched = true;
      },
    },
  },
  structuredClone,
  useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
};

vm.runInNewContext(source, context, { filename: file });
const { useFamilyWorkspace, updateWorkspace, replaceSessionFamilySpaces } = context.module.exports;

const visibleIds = () => Array.from(useFamilyWorkspace().state.spaces, ({ id }) => id);
assert.deepEqual(visibleIds(), [], "Initial state must be empty (no demo spaces)");

const nonDb = space("local-demo", false);
const db1 = space("real-db-1", true);
replaceSessionFamilySpaces([nonDb, db1]);
assert.deepEqual(visibleIds(), [db1.id], "Only real DB spaces are accepted");

replaceSessionFamilySpaces([], new Set([db1.id]));
assert.deepEqual(visibleIds(), [db1.id], "Transient errors retain retryable current-session DB space");

replaceSessionFamilySpaces([]);
assert.deepEqual(visibleIds(), [], "Clearing session spaces removes all DB spaces");

replaceSessionFamilySpaces([], new Set([db1.id]));
assert.deepEqual(visibleIds(), [], "Retry cannot restore a previous session's space");

const db2 = space("real-db-2", true);
updateWorkspace((state) => ({ ...state, activeSpaceId: db2.id, spaces: [...state.spaces, nonDb, db2] }));
assert.deepEqual(visibleIds(), [db2.id], "updateWorkspace must discard non-DB spaces");
assert.equal(useFamilyWorkspace().state.activeSpaceId, db2.id);

assert.equal(localStorageTouched, false, "Pure DB session store must never touch window.localStorage");
console.log("Family workspace pure in-memory DB store checks passed");
