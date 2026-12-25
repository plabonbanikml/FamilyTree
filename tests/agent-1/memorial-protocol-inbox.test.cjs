const assert = require("node:assert/strict");
const test = require("node:test");

const activeMemberships = [
  { spaceId: "space-1", userId: "reporter", status: "ACTIVE" },
  { spaceId: "space-1", userId: "verifier-1", status: "ACTIVE" },
  { spaceId: "space-1", userId: "verifier-2", status: "ACTIVE" },
  { spaceId: "space-1", userId: "current-user", status: "ACTIVE" },
  { spaceId: "space-2", userId: "verifier-3", status: "ACTIVE" },
];

const makeProfile = (overrides = {}) => ({
  id: "profile-1",
  ownerUserId: "owner",
  spaceId: "space-1",
  displayName: "Amina",
  publishMemorial: true,
  stage: "ACTIVE",
  space: { name: "Family One" },
  verifiers: [
    { userId: "verifier-1", status: "ACTIVE" },
    { userId: "verifier-2", status: "ACTIVE" },
    { userId: "current-user", status: "ACTIVE" },
    { userId: "verifier-3", status: "ACTIVE" },
    { userId: "former-verifier", status: "ACTIVE" },
    { userId: "inactive-verifier", status: "REVOKED" },
  ],
  passingReport: null,
  entries: [{ title: "Private archive content" }],
  ...overrides,
});

test("eligible verifier selection excludes owners, reporters, inactive and removed members", async () => {
  const { getEligibleMemorialVerifierIds } = await import(
    "../../src/features/memorial/protocolInbox.js"
  );
  const profile = makeProfile();

  assert.deepEqual(
    getEligibleMemorialVerifierIds(profile, activeMemberships, "reporter"),
    ["verifier-1", "verifier-2", "current-user"]
  );
  assert.deepEqual(
    getEligibleMemorialVerifierIds(profile, activeMemberships, "current-user"),
    ["verifier-1", "verifier-2"]
  );
});

test("inbox scopes profiles and cases, excludes self reports, and returns minimal data", async () => {
  const { buildMemorialProtocolInbox } = await import(
    "../../src/features/memorial/protocolInbox.js"
  );
  const inbox = buildMemorialProtocolInbox(
    [
      makeProfile(),
      makeProfile({
        id: "own-profile",
        ownerUserId: "current-user",
        displayName: "Current User",
      }),
      makeProfile({
        id: "no-consent",
        publishMemorial: false,
      }),
      makeProfile({
        id: "other-space",
        spaceId: "space-2",
      }),
      makeProfile({
        id: "active-review",
        stage: "VERIFYING",
        passingReport: {
          status: "VERIFYING",
          reporterUserId: "reporter",
          evidenceName: "document reference",
          reportedAt: "2026-01-01T00:00:00.000Z",
          expiresAt: "2026-01-31T00:00:00.000Z",
          coolingEndsAt: null,
          votes: [
            { verifierUserId: "current-user", decision: "ACCEPTED" },
            { verifierUserId: "former-verifier", decision: "ACCEPTED" },
          ],
        },
      }),
      makeProfile({
        id: "reporter-case",
        stage: "COOLING",
        passingReport: {
          status: "COOLING",
          reporterUserId: "current-user",
          evidenceName: null,
          reportedAt: null,
          expiresAt: null,
          coolingEndsAt: "2026-02-01T00:00:00.000Z",
          votes: [],
        },
      }),
      makeProfile({
        id: "unassigned-case",
        stage: "VERIFYING",
        verifiers: [{ userId: "verifier-1", status: "ACTIVE" }],
        passingReport: {
          status: "VERIFYING",
          reporterUserId: "reporter",
          votes: [],
        },
      }),
    ],
    "current-user",
    ["space-1"],
    activeMemberships
  );

  assert.deepEqual(
    inbox.reportableProfiles.map(({ profileId, eligibleVerifierCount }) => ({
      profileId,
      eligibleVerifierCount,
    })),
    [{ profileId: "profile-1", eligibleVerifierCount: 2 }]
  );
  assert.deepEqual(
    inbox.activeReports.map(({ profileId, canVote, isReporter, quorumCount }) => ({
      profileId,
      canVote,
      isReporter,
      quorumCount,
    })),
    [
      {
        profileId: "active-review",
        canVote: true,
        isReporter: false,
        quorumCount: 1,
      },
      {
        profileId: "reporter-case",
        canVote: false,
        isReporter: true,
        quorumCount: 0,
      },
    ]
  );
  assert.equal(
    Object.hasOwn(inbox.activeReports[0], "entries"),
    false
  );
  assert.equal(
    Object.hasOwn(inbox.activeReports[0], "reporterUserId"),
    false
  );
});
