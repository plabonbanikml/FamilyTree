const assert = require("node:assert/strict");
const test = require("node:test");

const currentState = () => ({
  displayName: "Amina",
  epitaph: "Remembered",
  portrait: null,
  consent: {
    publishMemorial: false,
    autoPostToFamily: false,
    allowAiCompanion: false,
    farewellHeadline: "",
    audience: "family",
    coolingDays: 7,
    inviteToken: "",
    verifierIds: ["verifier-1"],
  },
  protocol: { reportSubmitted: false },
});

test("protocol-only updates remain local dry-run state", async () => {
  const { getMemorialWorkspaceChanges } = await import(
    "../../src/features/memorial/workspaceState.js"
  );
  const current = currentState();
  const next = { ...current, protocol: { reportSubmitted: true } };

  assert.deepEqual(getMemorialWorkspaceChanges(current, next), {
    dryRunProtocol: next.protocol,
    verifierIds: null,
    profileUpdate: null,
  });
});

test("profile and verifier updates remain separate persisted actions", async () => {
  const { getMemorialWorkspaceChanges } = await import(
    "../../src/features/memorial/workspaceState.js"
  );
  const current = currentState();
  const next = {
    ...current,
    consent: {
      ...current.consent,
      publishMemorial: true,
      audience: "invite",
      inviteToken: "new-invite-token",
      verifierIds: [],
    },
  };

  const changes = getMemorialWorkspaceChanges(current, next);
  assert.equal(changes.dryRunProtocol, null);
  assert.deepEqual(changes.verifierIds, []);
  assert.deepEqual(changes.profileUpdate, {
    displayName: "Amina",
    epitaph: "Remembered",
    portraitUrl: null,
    publishMemorial: true,
    autoPostToFamily: false,
    allowAiCompanion: false,
    farewellHeadline: "",
    audience: "INVITE",
    coolingDays: 7,
    rotateInviteToken: true,
  });
});

test("no changes produce no dry-run or persistence actions", async () => {
  const { getMemorialWorkspaceChanges } = await import(
    "../../src/features/memorial/workspaceState.js"
  );
  const current = currentState();

  assert.deepEqual(getMemorialWorkspaceChanges(current, { ...current }), {
    dryRunProtocol: null,
    verifierIds: null,
    profileUpdate: null,
  });
});

test("API memorial payload mapping preserves persisted media and protocol data", async () => {
  const { mapMemorialPayload } = await import(
    "../../src/features/memorial/mappers.js"
  );
  const mapped = mapMemorialPayload(
    {
      memorialCreated: true,
      memorial: {
        id: "profile-1",
        stage: "PUBLISHED",
        spaceId: "space-1",
        displayName: "Amina",
        entries: [
          {
            id: "entry-1",
            category: "PHOTOS",
            visibility: "MEMORIAL",
            media: [{ id: "media-1", url: "/media/one" }],
          },
        ],
        publishMemorial: true,
        audience: "INVITE",
        verifiers: [{ userId: "verifier-1" }],
        passingReport: {
          reportedAt: "2026-12-01T00:00:00.000Z",
          reporterUserId: "reporter-1",
          votes: [
            {
              verifierUserId: "verifier-1",
              decision: "ACCEPTED",
              votedAt: "2026-12-02T00:00:00.000Z",
            },
          ],
        },
        candlesByUser: { "member-1": true },
        tributes: [{ id: "tribute-1" }],
      },
    },
    "2026-12-25"
  );

  assert.equal(mapped.stage, "published");
  assert.equal(mapped.consent.audience, "invite");
  assert.deepEqual(mapped.consent.verifierIds, ["verifier-1"]);
  assert.deepEqual(mapped.items[0].media, [{ id: "media-1", url: "/media/one" }]);
  assert.equal(mapped.items[0].updatedAt, "2026-12-25");
  assert.equal(mapped.protocol.reporterId, "reporter-1");
  assert.equal(mapped.protocol.confirmations[0].status, "accepted");
  assert.equal(mapped.protocol.confirmations[0].votedAt, "2026-12-02");
  assert.equal(mapped.protocol.simulatedDate, "2026-12-25");
  assert.deepEqual(mapped.candlesByUser, { "member-1": true });
  assert.deepEqual(mapped.tributes, [{ id: "tribute-1" }]);
});

test("missing memorial payload falls back to the workspace empty state", async () => {
  const { mapMemorialPayload } = await import(
    "../../src/features/memorial/mappers.js"
  );

  assert.equal(mapMemorialPayload(null, "2026-12-25"), null);
  assert.equal(
    mapMemorialPayload({ memorialCreated: false }, "2026-12-25"),
    null
  );
});
