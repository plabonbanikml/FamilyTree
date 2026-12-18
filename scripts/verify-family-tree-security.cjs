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
  const { safePerson } = loadRoute("../src/features/family-tree/server/tree.js", {}, ["safePerson"]);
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
  const { POST } = loadRoute("../src/app/api/family-spaces/[spaceId]/people/quick-add/route.js", {
    getPrisma: () => db, protectedJson, readJson: async (request) => request,
    HttpError, assertSpaceAccess, parsePersonDetails, validateRelationship,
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
  let visibleIds = [];
  const gedcomDb = {
    familySpace: { findUnique: async ({ include }) => {
      const where = include.persons.where;
      assert.equal(where.status, "PUBLISHED");
      visibleIds = people.filter((person) => person.status === "PUBLISHED" &&
        (!where.OR || person.visibility === "FAMILY" || person.linkedUserId === "viewer")).map((person) => person.id);
      return { name: "Test family", persons: people.filter((person) => visibleIds.includes(person.id)) };
    } },
    relationship: { findMany: async ({ where }) => {
      assert.deepEqual(Array.from(where.fromPersonId.in), visibleIds);
      assert.deepEqual(Array.from(where.toPersonId.in), visibleIds);
      return [];
    } },
  };
  const { GET } = loadRoute("../src/app/api/family-spaces/[spaceId]/gedcom/route.js", {
    getPrisma: () => gedcomDb, protectedJson, readJson: async () => ({}),
    HttpError, assertSpaceAccess, exportSpaceToGedcom, parseGedcomToSpace: () => ({}),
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
  console.log("Family tree security checks passed");
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
