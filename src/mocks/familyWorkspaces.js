import { FAMILY_MEMBERS } from "./familyTree.js";

export const DEMO_ACCOUNT_ID = "demo-user-001";
export const DEMO_PERSON = { id: "demo-person", accountId: DEMO_ACCOUNT_ID, uid: "FT-DEMO-001", name: "Demo User", lang: "en", draft: false, revision: 0 };
export const DEMO_JOIN_CODES = ["4826190357201846", "7362048195036721"];

function sampleSpace(id, name, side, code) {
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
}

export function createDemoWorkspace() {
  return { version: 2, revision: 0, onboarding: "new", activeSpaceId: null, spaces: [
    sampleSpace("maternal-demo", "Rahman family", "maternal", DEMO_JOIN_CODES[0]),
    sampleSpace("paternal-demo", "Hasan family", "paternal", DEMO_JOIN_CODES[1]),
  ] };
}
