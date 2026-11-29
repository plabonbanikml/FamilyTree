const assert = require("node:assert/strict");
const fs = require("node:fs");

async function main() {
  const { FAMILY_MEMBERS, INVITATION_DIRECTORY, INITIAL_INVITATIONS } = await import("../src/mocks/familyTree.js");
  const { MIN_ZOOM, MAX_ZOOM, clampZoom, fitTransform, normalizeUid, createInvitation, updateInvitationStatus } =
    await import("../src/features/family-tree/utils/familyTree.js");

  assert.equal(FAMILY_MEMBERS.length, 7);
  assert.equal(new Set(FAMILY_MEMBERS.map((member) => member.uid)).size, 7);
  assert.deepEqual([...new Set(FAMILY_MEMBERS.map((member) => member.generation))], ["first", "second", "third"]);
  assert.equal(clampZoom(0.01), MIN_ZOOM);
  assert.equal(clampZoom(9), MAX_ZOOM);
  const fit = fitTransform(320, 480);
  assert(fit.scale >= MIN_ZOOM && fit.scale < 1);
  assert(Math.abs(fit.x - (320 - 900 * fit.scale) / 2) < 0.001);
  assert.equal(normalizeUid(" ft-mock-011 "), "FT-MOCK-011");

  const base = { directory: INVITATION_DIRECTORY, existing: INITIAL_INVITATIONS, selfUid: "FT-DEMO-001" };
  const valid = createInvitation({ ...base, uid: "ft-mock-011", relationship: "cousin" });
  assert.equal(valid.ok, true);
  assert.equal(valid.invitation.status, "pending");
  assert.equal(valid.invitation.uid, "FT-MOCK-011");
  for (const [uid, relationship, reason] of [
    ["", "cousin", "uidRequired"],
    ["bad", "cousin", "invalidUid"],
    ["FT-MOCK-011", "", "relationshipRequired"],
    ["FT-DEMO-001", "cousin", "selfInvite"],
    ["FT-MOCK-999", "cousin", "notFound"],
    ["FT-MOCK-008", "cousin", "duplicate"],
  ]) {
    assert.equal(createInvitation({ ...base, uid, relationship }).reason, reason);
  }
  const accepted = updateInvitationStatus([...INITIAL_INVITATIONS, valid.invitation], valid.invitation.id, "accepted");
  assert.equal(accepted.find((item) => item.id === valid.invitation.id).status, "accepted");
  assert.equal(valid.invitation.status, "pending");
  assert.equal(updateInvitationStatus(accepted, valid.invitation.id, "declined").find((item) => item.id === valid.invitation.id).status, "accepted");
  const declined = updateInvitationStatus(INITIAL_INVITATIONS, "invite-1", "declined");
  assert.equal(declined.find((item) => item.id === "invite-1").status, "declined");

  const en = JSON.parse(fs.readFileSync("messages/en.json", "utf8"));
  const bn = JSON.parse(fs.readFileSync("messages/bn.json", "utf8"));
  function keys(value, prefix = "") {
    return Object.entries(value).flatMap(([key, child]) => {
      const path = prefix ? prefix + "." + key : key;
      return child && typeof child === "object" ? keys(child, path) : [path];
    });
  }
  assert.deepEqual(keys(en).sort(), keys(bn).sort());
  assert(en.FamilyTree.title && bn.FamilyTree.title);
  const gate = fs.readFileSync("src/app/[locale]/(application)/layout.js", "utf8");
  assert(gate.includes('process.env.NODE_ENV !== "development"'));

  console.log(JSON.stringify({ members: FAMILY_MEMBERS.length, invitationStates: ["pending", "accepted", "declined"], translationKeys: keys(en).length, developmentGate: true, passed: true }));
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
