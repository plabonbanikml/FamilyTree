const assert = require("node:assert/strict");
const fs = require("node:fs");

async function main() {
  const { FAMILY_MEMBERS } = await import("../src/mocks/familyTree.js");
  const DEMO_ACCOUNT_ID = "demo-user-001";
  const DEMO_PERSON = { id: "demo-person", accountId: DEMO_ACCOUNT_ID, uid: "FT-DEMO-001", name: "Demo User", lang: "en", draft: false, revision: 0 };
  const DEMO_JOIN_CODES = ["4826190357201846", "7362048195036721"];
  const sampleSpace = (id, name, side, code) => {
    const persons = FAMILY_MEMBERS.filter((person) => side === "maternal" || !["mariam", "jalal"].includes(person.id)).map((person) => ({ id: person.id, uid: person.uid, name: person.name, lang: "en", draft: false, revision: 0 }));
    persons.push({ ...DEMO_PERSON });
    if (side === "paternal") persons.push(
      { id: "hasan-grandmother", uid: "FT-MOCK-020", name: "Salma Hasan", lang: "en", draft: false, revision: 0 },
      { id: "hasan-grandfather", uid: "FT-MOCK-021", name: "Karim Hasan", lang: "en", draft: false, revision: 0 },
    );
    const parentPairs = side === "maternal" ? [["mariam", "amina"], ["jalal", "amina"]] : [["hasan-grandmother", "rafiq"], ["hasan-grandfather", "rafiq"]];
    for (const child of ["nila", "sami", "tara", "demo-person"]) for (const parent of ["amina", "rafiq"]) parentPairs.push([parent, child]);
    const partnerPairs = side === "maternal"
      ? [{ id: "partners", from: "amina", to: "rafiq", type: "partner" }, { id: "partners-gen1", from: "mariam", to: "jalal", type: "partner" }]
      : [{ id: "partners", from: "amina", to: "rafiq", type: "partner" }, { id: "partners-hasan", from: "hasan-grandmother", to: "hasan-grandfather", type: "partner" }];
    return {
      id, name, lang: "en", ownerId: "mock-owner", memberships: [], persons,
      relationships: [...parentPairs.map(([from, to]) => ({ id: from + ":" + to, from, to, type: "parent" })), ...partnerPairs],
      graphRevision: 0, proposals: [], audit: [], claims: [],
      invites: [{ id: id + "-sample", code, targetAccountId: DEMO_ACCOUNT_ID, expiresAt: "2099-01-01T00:00:00.000Z", status: "open", sample: true }],
    };
  };
  const createDemoWorkspace = () => ({ version: 2, revision: 0, onboarding: "new", activeSpaceId: null, spaces: [
    sampleSpace("maternal-demo", "Rahman family", "maternal", DEMO_JOIN_CODES[0]),
    sampleSpace("paternal-demo", "Hasan family", "paternal", DEMO_JOIN_CODES[1]),
  ] });
  const { activeSpaces, requestMembership, changeMembership, createSpace, requestClaim, reviewClaim, migrateLegacy } = await import("../src/features/family-management/domain/workspace.js");
  const { projectMembers, validateRelationship, proposeRelationship, reviewRelationship, addDraftPerson, editPerson } = await import("../src/features/family-tree/domain/relationships.js");
  const { parsePersonDetails } = await import("../src/features/family-tree/domain/personDetails.js");
  const { planPersonMerge } = await import("../src/features/family-tree/domain/merge.js");
  const { exportSpaceToGedcom, parseGedcomToSpace } = await import("../src/features/family-tree/utils/gedcom.js");
  const { visibleBranchIds, visibleTreeIds, hiddenDescendantCount } = await import("../src/features/family-tree/domain/branches.js");
  const { clampZoom, fitTransform, getTreeLayout, getTreeConnections, getTreeParentRoutes } = await import("../src/features/family-tree/utils/familyTree.js");
  let state = createDemoWorkspace();
  const now = Date.now();
  assert.equal(activeSpaces(state, DEMO_ACCOUNT_ID).length, 0);
  assert.throws(() => requestMembership(state, "0000000000000000", DEMO_ACCOUNT_ID, now), /invalidCode/);
  assert.throws(() => requestMembership(state, DEMO_JOIN_CODES[0], "wrong-account", now), /invalidCode/);
  state = requestMembership(state, DEMO_JOIN_CODES[0], DEMO_ACCOUNT_ID, now);
  assert.equal(activeSpaces(state, DEMO_ACCOUNT_ID).length, 0);
  assert.throws(() => requestMembership(state, DEMO_JOIN_CODES[0], DEMO_ACCOUNT_ID, now), /invalidCode/);
  const maternal = state.spaces.find((space) => space.memberships.some((member) => member.accountId === DEMO_ACCOUNT_ID && member.status === "pending"));
  state = changeMembership(state, maternal.id, DEMO_ACCOUNT_ID, "approved");
  assert.equal(activeSpaces(state, DEMO_ACCOUNT_ID).length, 0);
  state = changeMembership(state, maternal.id, DEMO_ACCOUNT_ID, "active");
  assert.equal(activeSpaces(state, DEMO_ACCOUNT_ID).length, 1);
  const selectedBefore = state.activeSpaceId;
  const withOther = { ...state, spaces: state.spaces.map((space) => space.id === maternal.id ? { ...space, memberships: [...space.memberships, { accountId: "other", status: "pending", role: "member" }] } : space) };
  assert.equal(changeMembership(withOther, maternal.id, "other", "approved", DEMO_ACCOUNT_ID).activeSpaceId, selectedBefore);
  const otherActive = changeMembership(changeMembership(withOther, maternal.id, "other", "approved", DEMO_ACCOUNT_ID), maternal.id, "other", "active", DEMO_ACCOUNT_ID);
  assert.equal(otherActive.activeSpaceId, selectedBefore);
  assert.equal(changeMembership(otherActive, maternal.id, "other", "revoked", DEMO_ACCOUNT_ID).activeSpaceId, selectedBefore);
  const space = activeSpaces(state, DEMO_ACCOUNT_ID)[0];
  const projected = projectMembers(space);
  assert.equal(projected.find((person) => person.id === "amina").generation, projected.find((person) => person.id === "rafiq").generation);
  assert(visibleBranchIds(space, "demo-person", "ancestors").has("mariam"));
  assert(!visibleBranchIds(space, "demo-person", "ancestors").has("tara"));
  assert(visibleBranchIds(space, "amina", "descendants").has("demo-person"));
  assert(!visibleBranchIds(space, "amina", "descendants").has("mariam"));
  const collapsed = new Set(["amina"]);
  assert(visibleTreeIds(space, "amina", "all", collapsed).has("amina"));
  assert(!visibleTreeIds(space, "amina", "all", collapsed).has("demo-person"));
  assert.equal(hiddenDescendantCount(space, "amina", collapsed), 4);
  const originalCount = projectMembers(space).length;
  let draft = addDraftPerson(space, { id: "new-person", uid: "", name: "New Relative", lang: "en", revision: 0 });
  assert.equal(projectMembers(draft).length, originalCount);
  draft = { ...draft, persons: draft.persons.map((person) => person.id === "new-person" ? { ...person, draft: false } : person) };
  assert.equal(projectMembers(draft).length, originalCount + 1);
  const edge = { from: space.persons[0].id, to: "new-person", type: "parent" };
  assert.equal(validateRelationship(draft, edge), null);
  assert.equal(validateRelationship(draft, { ...edge, to: edge.from }), "selfRelationship");
  let proposed = proposeRelationship(draft, { id: "proposal-1", edge });
  assert.equal(proposed.relationships.length, draft.relationships.length);
  proposed = reviewRelationship(proposed, "proposal-1", "confirmed");
  assert.equal(proposed.relationships.length, draft.relationships.length + 1);
  assert.equal(validateRelationship(proposed, { from: "new-person", to: edge.from, type: "parent" }), "ancestryCycle");
  assert.equal(validateRelationship(proposed, edge), "duplicateRelationship");
  assert.equal(validateRelationship(proposed, { from: "new-person", to: edge.from, type: "adoptiveParent" }), "ancestryCycle");
  assert.equal(validateRelationship(proposed, { from: edge.from, to: "new-person", type: "adoptiveParent" }), "duplicateRelationship");
  assert.equal(validateRelationship(proposed, { from: "new-person", to: edge.from, type: "stepParent" }), null);
  const gedcomFamily = {
    persons: [
      { id: "a", name: "A", roleKey: "father", visibility: "RESTRICTED" },
      { id: "b", name: "B", gender: "female" },
      { id: "c", name: "C" },
      { id: "d", name: "D" },
      { id: "e", name: "E" },
      { id: "draft", name: "Draft", draft: true },
    ],
    relationships: [
      { from: "a", to: "b", type: "partner" },
      { from: "a", to: "c", type: "parent" },
      { from: "b", to: "c", type: "adoptiveParent" },
      { from: "a", to: "d", type: "adoptiveParent" },
      { from: "b", to: "d", type: "adoptiveParent" },
      { from: "c", to: "e", type: "parent" },
      { from: "d", to: "e", type: "parent" },
      { from: "a", to: "e", type: "guardian" },
      { from: "b", to: "e", type: "stepParent" },
      { from: "c", to: "d", type: "reportedSibling" },
      { from: "b", to: "e", type: "reportedRelative" },
      { from: "draft", to: "e", type: "guardian" },
    ],
  };
  const gedcom = exportSpaceToGedcom(gedcomFamily);
  const restored = parseGedcomToSpace(gedcom);
  assert.deepEqual(restored.persons.map((person) => person.name), ["A", "B", "C", "D", "E"]);
  assert.equal(restored.persons[0].gender, undefined, "a role cannot assign an explicit gender");
  assert.equal(restored.persons[1].gender, "female");
  assert.equal(restored.persons[0].visibility, "RESTRICTED");
  assert.throws(() => parseGedcomToSpace(gedcom.replace("RESTRICTED", "INVALID")), /invalidInput/);
  const family = "0 @I1@ INDI\n1 NAME A\n0 @F1@ FAM\n1 HUSB @I1@\n";
  assert.throws(() => parseGedcomToSpace(family + "1 CHIL @I1@"), /selfRelationship/);
  assert.throws(() => parseGedcomToSpace(family + "1 CHIL @I2@"), /missingPerson/);
  const names = new Map(restored.persons.map((person) => [person.id, person.name]));
  const restoredEdges = restored.relationships.map(({ from, to, type }) => [names.get(from), names.get(to), type]);
  assert.deepEqual(restoredEdges.sort(), [
    ["A", "B", "partner"], ["A", "C", "parent"], ["B", "C", "adoptiveParent"],
    ["A", "D", "adoptiveParent"], ["B", "D", "adoptiveParent"],
    ["C", "E", "parent"], ["D", "E", "parent"], ["A", "E", "guardian"],
    ["B", "E", "stepParent"], ["C", "D", "reportedSibling"], ["B", "E", "reportedRelative"],
  ].sort(), "round trip must preserve all relationship types without adding a partnership between co-parents");
  assert.deepEqual(parsePersonDetails({ birthYear: "1950", deathYear: "2020", biography: "  A story  ", visibility: "RESTRICTED" }),
    { birthYear: 1950, deathYear: 2020, isDeceased: true, biography: "A story", visibility: "RESTRICTED" });
  assert.deepEqual(parsePersonDetails({ isDeceased: true }),
    { birthYear: null, deathYear: null, isDeceased: true, biography: null, visibility: "FAMILY" });
  assert.deepEqual(parsePersonDetails({ isDeceased: false }, { deathYear: 2020, isDeceased: true }),
    { birthYear: null, deathYear: null, isDeceased: false, biography: null, visibility: "FAMILY" });
  assert.throws(() => parsePersonDetails({ birthYear: "2020", deathYear: "1950" }), /invalidInput/);
  assert.throws(() => parsePersonDetails({ birthYear: "9999" }), /invalidInput/);
  const mergeGraph = { persons: [{ id: "source", draft: false }, { id: "target", draft: false }, { id: "child", draft: false }],
    relationships: [{ id: "edge", from: "source", to: "child", type: "parent" }] };
  assert.deepEqual(planPersonMerge(mergeGraph, "source", "target").planned.map((item) => [item.from, item.to]), [["target", "child"]]);
  assert.throws(() => planPersonMerge({ ...mergeGraph, relationships: [{ id: "edge", from: "source", to: "target", type: "parent" }] }, "source", "target"), /mergeConflict/);
  const previousEdges = proposed.relationships;
  const edited = editPerson(proposed, "new-person", "New Name", 0);
  assert.deepEqual(edited.relationships, previousEdges);
  assert.throws(() => editPerson(edited, "new-person", "Old Change", 0), /conflict/);
  let correction = proposeRelationship(edited, { id: "proposal-2", replacesId: "proposal-1", edge: { from: space.persons[1].id, to: "new-person", type: "guardian" } });
  correction = reviewRelationship(correction, "proposal-2", "confirmed");
  assert.equal(correction.relationships.length, edited.relationships.length);
  assert(correction.relationships.some((item) => item.id === "proposal-1" && item.type === "guardian"));
  assert.throws(() => proposeRelationship(correction, { id: "bad-removal", operation: "remove", edge }), /invalidRelationship/);
  const claimable = { ...correction, memberships: [...correction.memberships, { accountId: "other", status: "active", role: "member" }] };
  const linked = requestClaim(claimable, { id: "claim", personId: "new-person", accountId: "other" });
  const claimed = reviewClaim(linked, "claim", "confirmed");
  assert.equal(claimed.persons.find((person) => person.id === "new-person").accountId, "other");
  assert.throws(() => requestClaim(claimed, { id: "claim-again", personId: "new-person", accountId: "other" }), /duplicateClaim/);
  const members = projectMembers(correction);
  const layout = getTreeLayout(members);
  const lines = getTreeConnections(members, layout.positions);
  assert(lines.some((line) => line.type === "guardian"));
  const parentRoutes = getTreeParentRoutes(members, layout.positions);
  assert(parentRoutes.some((route) => route.memberIds.includes("amina") && route.memberIds.includes("demo-person")));
  assert(parentRoutes.every((route) => !route.path.includes("NaN")));
  assert(parentRoutes.filter((route) => route.key.includes(":junction")).length < lines.filter((line) => line.type === "parent").length);
  const childFocus = getTreeParentRoutes(members, layout.positions, "demo-person");
  assert(childFocus.every((route) => route.memberIds.includes("demo-person")));
  assert(!childFocus.some((route) => route.memberIds.includes("nila")));
  const parentFocus = getTreeParentRoutes(members, layout.positions, "amina");
  assert(parentFocus.some((route) => route.memberIds.includes("nila")));
  assert(!parentFocus.some((route) => route.memberIds.includes("rafiq")));
  const parallel = getTreeConnections([{ id: "a", parentIds: [], spouseIds: ["b"], relationLinks: [{ memberId: "b", type: "reportedRelative" }] }, { id: "b", parentIds: [], spouseIds: [], relationLinks: [] }], new Map([["a", { x: 1, y: 1 }], ["b", { x: 2, y: 2 }]]));
  assert.equal(parallel.length, 2);
  const crossingExample = [
    { id: "parent-a", name: "A Parent", generation: 0, parentIds: [] },
    { id: "parent-b", name: "B Parent", generation: 0, parentIds: [] },
    { id: "child-a", name: "Z Child", generation: 1, parentIds: ["parent-a"] },
    { id: "child-b", name: "A Child", generation: 1, parentIds: ["parent-b"] },
  ];
  const ordered = getTreeLayout(crossingExample).positions;
  assert(ordered.get("parent-a").x < ordered.get("parent-b").x);
  assert(ordered.get("child-a").x < ordered.get("child-b").x);
  const large = Array.from({ length: 120 }, (_, index) => ({ id: `large-${index}`, name: `Person ${index}`, generation: Math.floor(index / 30), parentIds: index >= 30 ? [`large-${index - 30}`] : [], spouseIds: [], relationLinks: [] }));
  const longSpace = { persons: Array.from({ length: 500 }, (_, index) => ({ id: `person-${index}`, name: `Person ${index}`, draft: false })), relationships: Array.from({ length: 499 }, (_, index) => ({ id: `edge-${index}`, from: `person-${index}`, to: `person-${index + 1}`, type: "parent" })) };
  assert.equal(visibleBranchIds(longSpace, "person-0", "descendants").size, 500);
  assert.equal(visibleBranchIds(longSpace, "person-499", "ancestors").size, 500);
  assert.equal(visibleTreeIds(longSpace, "person-0", "all", new Set(["person-250"])).size, 251);
  const largeLayout = getTreeLayout(large);
  assert.equal(largeLayout.positions.size, 120);
  const largeFit = fitTransform(622, 624, largeLayout.width, largeLayout.height);
  assert(largeLayout.width * largeFit.scale <= 598.001);
  assert(largeLayout.height * largeFit.scale <= 600.001);
  assert(largeFit.scale < 0.2);
  for (const generation of [0, 1, 2, 3]) {
    const row = large.filter((person) => person.generation === generation).map((person) => largeLayout.positions.get(person.id).x).sort((a, b) => a - b);
    assert(row.every((value, index) => index === 0 || value - row[index - 1] >= 160));
  }
  assert.equal(clampZoom(0), 0.2);
  assert(fitTransform(320, 480).scale < 1);
  const created = createSpace(state, { id: "created", name: "My family", lang: "en", accountId: DEMO_ACCOUNT_ID, person: { id: "self", name: "Demo", uid: "", revision: 0 } });
  assert.equal(created.spaces.at(-1).persons.length, 1);
  const legacy = migrateLegacy({ members: [{ id: "old", name: "Old Relative", uid: "FT-OLD", parentIds: [], spouseIds: [], relationLinks: [] }], invitations: [{ id: "old-invite", uid: "FT-OTHER", name: "Other Relative", relationship: "other", status: "pending" }, { name: "Accepted Relative", status: "accepted" }, { name: "Unknown Relative", status: "unexpected" }, null] }, createDemoWorkspace(), DEMO_ACCOUNT_ID);
  assert.equal(legacy.spaces.at(-1).persons[0].name, "Old Relative");
  assert.equal(legacy.spaces.at(-1).legacyInvitations.length, 3);
  assert.deepEqual(legacy.spaces.at(-1).legacyInvitations.map((invite) => invite.status), ["pending", "accepted", "unknown"]);
  const en = JSON.parse(fs.readFileSync("messages/en.json", "utf8"));
  const bn = JSON.parse(fs.readFileSync("messages/bn.json", "utf8"));
  function keys(value, prefix = "") { return Object.entries(value).flatMap(([key, child]) => child && typeof child === "object" ? keys(child, `${prefix}${key}.`) : [`${prefix}${key}`]); }
  assert.deepEqual(keys(en).sort(), keys(bn).sort());
  assert(en.FamilyWorkspace.spaces && bn.FamilyWorkspace.spaces);
  assert(fs.readFileSync("src/app/[locale]/(application)/layout.js", "utf8").includes('process.env.NODE_ENV !== "development"'));
  console.log(JSON.stringify({ passed: true, spaces: state.spaces.length, people: members.length, lines: lines.length, translationKeys: keys(en).length }));
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
