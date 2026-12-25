const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadRoute(file, dependencies, names) {
  const source = fs.readFileSync(path.join(__dirname, file), "utf8")
    .replace(/^import .*;\r?\n/gm, "")
    .replace(/^export /gm, "")
    .concat(`\nmodule.exports = { ${names.join(", ")} };\n`);
  const routeModule = { exports: {} };
  vm.runInNewContext(source, { module: routeModule, ...dependencies }, { filename: file });
  return routeModule.exports;
}

class HttpError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

async function main() {
  const { parsePersonDetails } = await import("../src/features/family-tree/domain/personDetails.js");
  const { validateRelationship } = await import("../src/features/family-tree/domain/relationships.js");
  const { exportSpaceToGedcom } = await import("../src/features/family-tree/utils/gedcom.js");
  const tree = loadRoute("../src/features/family-tree/server/tree.js", {}, [
    "safePerson", "safeEdge", "visiblePersonWhere", "TO_DB_TYPE",
  ]);
  const { safePerson } = tree;
  const hiddenAvatar = safePerson({
    id: "restricted-person",
    status: "PUBLISHED",
    linkedUserId: "another-user",
    linkedUser: { image: "https://example.test/private-avatar.jpg", profile: { visibleToFamily: false }, profileImages: [] },
  }, "viewer");
  assert.equal(hiddenAvatar.customPhoto, null, "A hidden profile must not expose its linked user's image");
  const visibleAvatar = safePerson({
    id: "visible-person",
    status: "PUBLISHED",
    linkedUserId: "another-user",
    linkedUser: { image: "https://example.test/avatar.jpg", profile: { visibleToFamily: true }, profileImages: [] },
  }, "viewer");
  assert.equal(visibleAvatar.customPhoto, "https://example.test/avatar.jpg");

  let role = "MEMBER";
  let createCount = 0;
  const protectedJson = async (action) => {
    try { return await action("viewer"); }
    catch (error) { return { error: error.message, status: error.status }; }
  };
  const assertSpaceAccess = async (_db, _spaceId, _userId, roles) => {
    if (roles && !roles.includes(role)) throw new HttpError("forbidden", 403);
    return { role };
  };
  const tx = {
    person: {
      create: async ({ data }) => { createCount++; return { ...data, id: "new-person" }; },
      findFirst: async () => ({ id: "target" }),
      findMany: async () => [{ id: "target" }, { id: "new-person" }],
    },
    relationship: { findMany: async () => [], create: async () => ({ id: "edge" }) },
    familySpace: { update: async () => ({}) },
    auditEvent: { create: async () => ({}) },
  };
  const db = { ...tx, $transaction: (action) => action(tx) };
  const { quickAddPerson } = loadRoute("../src/features/family-tree/server/people.js", {
    getPrisma: () => db, HttpError, assertSpaceAccess,
    FamilyAccessError: HttpError, createFamilyNotifications: async () => {},
    resolveFamilyNotifications: async () => {},
    parsePersonDetails, validateRelationship,
  }, ["quickAddPerson"]);
  const { POST } = loadRoute("../src/app/api/family-spaces/[spaceId]/people/quick-add/route.js", {
    protectedJson, readJson: async (request) => request, quickAddPerson,
  }, ["POST"]);
  const context = { params: Promise.resolve({ spaceId: "space" }) };

  const denied = await POST({ name: "Member addition" }, context);
  assert.equal(denied.error, "forbidden");
  assert.equal(denied.status, 403);
  assert.equal(createCount, 0, "A member must not publish a person");

  role = "OWNER";
  const invalidYear = await POST({ name: "Invalid year", birthYear: 9999 }, context);
  assert.equal(invalidYear.error, "invalidInput");
  assert.equal(createCount, 0, "An invalid year must not create a person");

  const added = await POST({ name: "Valid addition", birthYear: 2001 }, context);
  assert.equal(added.person.id, "new-person");
  assert.equal(added.person.birthYear, 2001);
  assert.equal(createCount, 1);

  const people = [
    { id: "public", name: "Public Person", visibility: "FAMILY", status: "PUBLISHED", linkedUserId: null, biography: "Public biography" },
    { id: "own", name: "Own Restricted", visibility: "RESTRICTED", status: "PUBLISHED", linkedUserId: "viewer", biography: "Own biography" },
    { id: "other", name: "Hidden Other", visibility: "RESTRICTED", status: "PUBLISHED", linkedUserId: "someone-else", biography: "Private biography" },
    { id: "draft", name: "Hidden Draft", visibility: "FAMILY", status: "DRAFT", linkedUserId: null, biography: "Draft biography" },
  ];
  let visibleWhere;
  const gedcomDb = {
    $transaction: async (read) => read(gedcomDb),
    familySpace: { findUnique: async ({ select }) => {
      const where = select.persons.where;
      visibleWhere = where;
      assert.equal(select.persons.take, undefined, "Export must not be capped at the preview limit");
      assert.equal(where.status, "PUBLISHED");
      const visibleIds = people.filter((person) => person.status === "PUBLISHED" &&
        (!where.OR || person.visibility === "FAMILY" || person.linkedUserId === "viewer")).map((person) => person.id);
      return { name: "Test family", persons: people.filter((person) => visibleIds.includes(person.id)) };
    } },
    relationship: { findMany: async ({ where }) => {
      assert.deepEqual(where.fromPerson, visibleWhere);
      assert.deepEqual(where.toPerson, visibleWhere);
      return [];
    } },
  };
  const gedcomService = "../src/features/family-tree/server/gedcom.js";
  const { exportFamilyGedcom } = loadRoute(gedcomService, {
    ...tree, getPrisma: () => gedcomDb, HttpError, assertSpaceAccess, exportSpaceToGedcom,
  }, ["exportFamilyGedcom"]);
  const { GET } = loadRoute("../src/app/api/family-spaces/[spaceId]/gedcom/route.js", {
    protectedJson, exportFamilyGedcom,
  }, ["GET"]);

  role = "MEMBER";
  const exported = await GET(null, context);
  assert.equal(exported.count, 2);
  assert(exported.gedcom.includes("Public"));
  assert(exported.gedcom.includes("Own"));
  assert(!exported.gedcom.includes("Hidden"));
  assert(!exported.gedcom.includes("Private biography"));

  role = "OWNER";
  const ownerExport = await GET(null, context);
  assert.equal(ownerExport.count, 3);

  const workspaceSource = fs.readFileSync(path.join(__dirname, "../src/features/family-tree/hooks/useFamilyTreeWorkspace.js"), "utf8");
  const spaceSource = fs.readFileSync(path.join(__dirname, "../src/features/family-tree/hooks/useFamilyTreeSpace.js"), "utf8");
  const displaySource = workspaceSource.slice(
    workspaceSource.indexOf("function displayTreeSpaces(state)"),
    workspaceSource.indexOf("export function useFamilyTreeWorkspace"),
  );
  const helperSource = spaceSource.slice(
    spaceSource.indexOf("export function dbSpaceFromResponse(data)"),
    spaceSource.indexOf("async function refreshDbSpaceFromServer"),
  ).replaceAll("export function ", "function ");
  const identityModule = { exports: {} };
  vm.runInNewContext(`${helperSource}\n${displaySource}\nmodule.exports = { dbSpaceFromResponse, displayTreeSpaces, selfPersonId };`, {
    module: identityModule,
    DEMO_ACCOUNT_ID: "demo-user-001",
    activeSpaces: (state, accountId) => state.spaces.filter((space) => space.memberships.some((member) => member.accountId === accountId && member.status === "active")),
  });
  const { dbSpaceFromResponse, displayTreeSpaces, selfPersonId } = identityModule.exports;
  const dbSpace = dbSpaceFromResponse({
    id: "real-db", name: "Real family", role: "OWNER", myLinkedPersonId: "linked-person",
    persons: [{ id: "linked-person", accountId: "real-user" }, { id: "other-person" }],
    relationships: [],
  });
  assert.equal(dbSpace.persons[0].accountId, "real-user");
  assert.equal(dbSpace.memberships.length, 0, "DB space must not gain demo membership");
  assert.equal(selfPersonId(dbSpace, dbSpace.persons), "linked-person");
  const demoSpace = { id: "local-demo", memberships: [{ accountId: "demo-user-001", status: "active" }] };
  const hiddenDemo = { id: "hidden-demo", memberships: [] };
  const displayed = displayTreeSpaces({ spaces: [dbSpace, demoSpace, hiddenDemo] });
  assert.deepEqual(Array.from(displayed, (space) => space.id), ["real-db", "local-demo"]);
  assert.equal(selfPersonId(demoSpace, [{ id: "demo-self", accountId: "demo-user-001" }]), "demo-self");

  let savedPeople = [];
  let savedEdges = [];
  const importDb = {
    $transaction: async (action) => {
      const stagedPeople = [];
      const stagedEdges = [];
      const transaction = {
        person: {
          findMany: async ({ where }) => {
            assert.equal(where.spaceId, "space");
            return [{ id: "existing-person", status: "PUBLISHED" }];
          },
          createMany: async ({ data }) => stagedPeople.push(...data),
        },
        relationship: {
          findMany: async () => [],
          createMany: async ({ data }) => stagedEdges.push(...data),
        },
        familySpace: { update: async () => ({}) },
        auditEvent: { create: async () => ({}) },
      };
      const result = await action(transaction);
      savedPeople = [...savedPeople, ...stagedPeople];
      savedEdges = [...savedEdges, ...stagedEdges];
      return result;
    },
  };
  const importedPeople = ["a", "b"].map((id) => ({ id, uid: id, name: id, lang: "en" }));
  const { importFamilyGedcom } = loadRoute(gedcomService, {
    ...tree, getPrisma: () => importDb, randomUUID: require("node:crypto").randomUUID,
    HttpError, assertSpaceAccess, validateRelationship, parsePersonDetails,
    parseGedcomToSpace: (text) => ({
      persons: importedPeople,
      relationships: text === "typed"
        ? ["adoptiveParent", "guardian", "reportedSibling", "reportedRelative", "partner"].map((type) => ({ from: "a", to: "b", type }))
        : text === "cycle"
        ? [{ from: "a", to: "b", type: "parent" }, { from: "b", to: "a", type: "parent" }]
        : text === "invalid"
          ? [{ from: "a", to: "a", type: "parent" }]
          : [{ from: "a", to: "b", type: "parent" }, { from: "a", to: "b", type: "parent" }],
    }),
  }, ["importFamilyGedcom"]);
  const { POST: importGedcom } = loadRoute("../src/app/api/family-spaces/[spaceId]/gedcom/route.js", {
    protectedJson, readJson: async (request) => request, importFamilyGedcom,
  }, ["POST"]);
  const duplicates = await importGedcom({ gedcom: "duplicates" }, context);
  assert.equal(duplicates.importedLinks, 1, "Duplicate GEDCOM edges should be skipped");
  assert.equal(savedEdges.length, 1);
  const typed = await importGedcom({ gedcom: "typed" }, context);
  assert.equal(typed.importedLinks, 5);
  assert.deepEqual(savedEdges.map((edge) => edge.type), [
    "PARENT", "ADOPTIVE_PARENT", "GUARDIAN", "REPORTED_SIBLING", "REPORTED_RELATIVE", "PARTNER",
  ]);
  const peopleBeforeRejection = savedPeople.length;
  const edgesBeforeRejection = savedEdges.length;
  const cycle = await importGedcom({ gedcom: "cycle" }, context);
  assert.equal(cycle.error, "ancestryCycle");
  assert.equal(cycle.status, 400);
  const invalid = await importGedcom({ gedcom: "invalid" }, context);
  assert.equal(invalid.error, "selfRelationship");
  assert.equal(invalid.status, 400);
  assert.equal(savedPeople.length, peopleBeforeRejection, "Rejected import must roll back people");
  assert.equal(savedEdges.length, edgesBeforeRejection, "Rejected import must roll back edges");
  console.log("Family tree security checks passed");
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
