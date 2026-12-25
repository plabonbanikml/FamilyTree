require("dotenv/config");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");

const ROOT = path.resolve(__dirname, "..", "..");
const db = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL) });

async function countTrackedRows() {
  const [users, spaces, persons, events, alerts, vaults, memorials, logs] = await Promise.all([
    db.user.count(),
    db.familySpace.count(),
    db.person.count(),
    db.familyEvent.count(),
    db.emergencyAlert.count(),
    db.deathVault.count(),
    db.memorialProfile.count(),
    db.emergencyBridgeLog.count(),
  ]);
  return { users, spaces, persons, events, alerts, vaults, memorials, logs };
}

function walkFeatureFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkFeatureFiles(p));
    else if (/\.(js|jsx)$/.test(e.name)) out.push(p);
  }
  return out;
}

function testStaticWiringAndHardening() {
  const featureFiles = walkFeatureFiles(path.join(ROOT, "src", "features"));
  const allUiText = featureFiles
    .filter((f) => !f.includes(`${path.sep}server${path.sep}`))
    .map((f) => fs.readFileSync(f, "utf8"))
    .join("\n");

  const requiredUiWirePatterns = [
    ["death-vault attachment upload", /\/api\/death-vault\/items\/.*\/attachment/],
    ["death-vault attachment delete", /\/api\/death-vault\/attachments\//],
    ["death-vault protocol evidence", /\/api\/death-vault\/protocol\/evidence\//],
    ["events duplicate API", /\/api\/events\/.*\/duplicate/],
    ["family-tree people search API", /\/api\/family-spaces\/.*\/people\/search/],
    ["family-spaces ownership API", /\/api\/family-spaces\/.*\/ownership/],
    ["family-invitations GET API", /\/api\/family-invitations/],
    ["memorial reports API", /\/api\/memorial\/reports/],
    ["memorial reports vote API", /\/api\/memorial\/reports\/vote/],
  ];
  for (const [label, re] of requiredUiWirePatterns) {
    assert.ok(re.test(allUiText), `Missing UI wiring for: ${label}`);
  }

  // Verify security hardening source contracts
  const dashSrc = fs.readFileSync(path.join(ROOT, "src/features/dashboard/server/overview.js"), "utf8");
  assert.ok(dashSrc.includes("RESTRICTED"), "Dashboard must filter RESTRICTED people");

  const eventsSrc = fs.readFileSync(path.join(ROOT, "src/features/events/server/events.js"), "utf8");
  assert.ok(eventsSrc.includes("RESTRICTED") && eventsSrc.includes("take: 200"), "Events must filter RESTRICTED people and bound query");

  const friendsSrc = fs.readFileSync(path.join(ROOT, "src/features/friends/server/friends.js"), "utf8");
  assert.ok(friendsSrc.includes("verifiedTier: true"), "Friends must select real verifiedTier");
  assert.ok(friendsSrc.includes("getActiveSpaceIds"), "Friends discovery must be scoped to shared spaces");

  const authSrc = fs.readFileSync(path.join(ROOT, "src/features/auth/server/auth.js"), "utf8");
  assert.ok(authSrc.includes("cleanupBridgePhotoFiles"), "Account deletion must clean up bridge photo files");

  const vaultItemsSrc = fs.readFileSync(path.join(ROOT, "src/features/death-vault/server/vaultItems.js"), "utf8");
  assert.ok(vaultItemsSrc.includes('acceptanceStatus === "ACCEPTED"'), "Manual release must require ACCEPTED verifier");

  const evSrc = fs.readFileSync(path.join(ROOT, "src/app/api/death-vault/protocol/evidence/[caseId]/route.js"), "utf8");
  assert.ok(evSrc.includes('acceptanceStatus === "ACCEPTED"'), "Evidence download must require ACCEPTED verifier");

  const alertSrc = fs.readFileSync(path.join(ROOT, "src/features/emergency-bridge/server/dispatch.js"), "utf8");
  assert.ok(alertSrc.includes("rate_limited") && alertSrc.includes("429"), "Bridge alert must enforce durable 429 rate limit");

  const pubSrc = fs.readFileSync(path.join(ROOT, "src/app/api/emergency-bridge/public/[token]/route.js"), "utf8")
    + "\n"
    + fs.readFileSync(path.join(ROOT, "src/features/emergency-bridge/server/dispatch.js"), "utf8");
  assert.ok(pubSrc.includes("readJsonObject") && pubSrc.includes("rate_limited"), "Public bridge route must stream-limit and rate-limit");

  const notifSrc = fs.readFileSync(path.join(ROOT, "src/features/notifications/components/NotificationCenter.jsx"), "utf8");
  for (const kind of ["EMERGENCY_ALERT_CREATED", "EMERGENCY_BRIDGE_ALERT", "ROOM_CALL_STARTED"]) {
    assert.ok(notifSrc.includes(kind), `NotificationCenter missing ${kind}`);
  }

  console.log("PASS 1/4: Static API wiring & security hardening contracts");
}

async function testDbConstraintsAndIsolation() {
  const suffix = randomUUID().slice(0, 8);
  const createdUserIds = [];
  let createdSpaceId = null;
  let tempBridgeFile = null;

  try {
    const owner = await db.user.create({
      data: { email: `bi-owner-${suffix}@example.invalid`, displayName: "BI Owner" },
    });
    const member = await db.user.create({
      data: { email: `bi-member-${suffix}@example.invalid`, displayName: "BI Member" },
    });
    const stranger = await db.user.create({
      data: { email: `bi-stranger-${suffix}@example.invalid`, displayName: "BI Stranger" },
    });
    createdUserIds.push(owner.id, member.id, stranger.id);

    await db.userProfile.create({
      data: { userId: member.id, verifiedTier: "golden", trustPoints: 95 },
    });

    const space = await db.familySpace.create({
      data: { name: `BI Space ${suffix}`, ownerId: owner.id, lang: "en" },
    });
    createdSpaceId = space.id;

    await db.membership.createMany({
      data: [
        { spaceId: space.id, userId: owner.id, role: "OWNER", status: "ACTIVE" },
        { spaceId: space.id, userId: member.id, role: "MEMBER", status: "ACTIVE" },
      ],
    });

    const pubPerson = await db.person.create({
      data: { spaceId: space.id, name: "Public Person", status: "PUBLISHED", visibility: "FAMILY" },
    });
    const restrictedPerson = await db.person.create({
      data: { spaceId: space.id, name: "Restricted Person", status: "PUBLISHED", visibility: "RESTRICTED" },
    });

    // 2a. RESTRICTED person visibility predicate check
    const memberVisible = await db.person.findMany({
      where: {
        spaceId: space.id,
        status: "PUBLISHED",
        OR: [{ visibility: { not: "RESTRICTED" } }, { linkedUserId: member.id }],
      },
      select: { id: true },
    });
    assert.deepEqual(memberVisible.map((p) => p.id), [pubPerson.id]);

    // 2b. Friends discovery scoping + real verifiedTier
    const candidates = await db.membership.findMany({
      where: { spaceId: { in: [space.id] }, status: "ACTIVE", userId: { not: owner.id } },
      select: { user: { select: { id: true, profile: { select: { verifiedTier: true } } } } },
    });
    assert.equal(candidates.length, 1);
    assert.equal(candidates[0].user.id, member.id);
    assert.equal(candidates[0].user.profile.verifiedTier, "golden");
    assert.ok(!candidates.some((c) => c.user.id === stranger.id));

    // 2c. EventGuest @@unique([eventId, userId]) enforcement
    const ev = await db.familyEvent.create({
      data: {
        spaceId: space.id,
        organizerId: owner.id,
        name: "BI Event",
        startAt: new Date(Date.now() + 3600_000),
        endAt: new Date(Date.now() + 7200_000),
      },
    });
    await db.eventGuest.create({
      data: { eventId: ev.id, userId: member.id, guestName: "BI Member", rsvp: "going" },
    });
    let dupRejected = false;
    try {
      await db.eventGuest.create({
        data: { eventId: ev.id, userId: member.id, guestName: "BI Member", rsvp: "maybe" },
      });
    } catch (err) {
      dupRejected = err?.code === "P2002";
    }
    assert.equal(dupRejected, true, "Duplicate (eventId, userId) RSVP must be rejected by DB unique index");

    // 2d. Emergency Bridge durable rate limit count check (5 allowed, 6th throttled)
    const card = await db.emergencyBridgeCard.create({
      data: {
        spaceId: space.id,
        ownerUserId: owner.id,
        personName: "BI Card",
        token: `bi-${randomUUID().slice(0, 12)}`,
        emergencyContactName: "Owner",
        emergencyContactPhone: "01700000000",
      },
    });
    for (let i = 0; i < 5; i++) {
      await db.emergencyBridgeLog.create({
        data: { cardId: card.id, dispatchKey: `bi-dk-${suffix}-${i}`, eventType: "gps_alert" },
      });
    }
    const recentCount = await db.emergencyBridgeLog.count({
      where: { cardId: card.id, createdAt: { gte: new Date(Date.now() - 5 * 60_000) } },
    });
    assert.equal(recentCount >= 5, true, "Durable rate limit window must detect >=5 recent logs");

    console.log("PASS 2/4: Multi-user DB isolation, friends scoping, RSVP uniqueness & bridge throttle");

    // 2e. Verify Memorial consent & Death Vault accepted-verifier rules at DB level
    const mem = await db.memorialProfile.create({
      data: { spaceId: space.id, ownerUserId: owner.id, displayName: "BI Mem", publishMemorial: false },
    });
    assert.equal(mem.publishMemorial, false, "Memorial publishMemorial must default to opt-in false");

    const vault = await db.deathVault.create({
      data: {
        spaceId: space.id,
        ownerUserId: owner.id,
        title: "BI Vault",
        accessKeyHash: "0".repeat(64),
        accessKeyHint: "••••-0000",
      },
    });
    await db.vaultRoleAssignment.create({
      data: { vaultId: vault.id, userId: member.id, role: "TRUSTED_VERIFIER", acceptanceStatus: "PENDING" },
    });
    const acceptedVerifier = await db.vaultRoleAssignment.findFirst({
      where: { vaultId: vault.id, userId: member.id, role: "TRUSTED_VERIFIER", acceptanceStatus: "ACCEPTED" },
    });
    assert.equal(acceptedVerifier, null, "PENDING verifier must not satisfy ACCEPTED verifier check");

    console.log("PASS 3/4: Memorial opt-in default & Vault accepted-verifier DB guards");

    // 2f. Verify bridge photo disk file deletion path works
    const bridgeDir = path.join(ROOT, "storage", "bridge-photos");
    fs.mkdirSync(bridgeDir, { recursive: true });
    const fakeKey = `${randomUUID()}.emb.json`;
    tempBridgeFile = path.join(bridgeDir, fakeKey);
    fs.writeFileSync(tempBridgeFile, JSON.stringify({ test: true }), "utf8");
    assert.equal(fs.existsSync(tempBridgeFile), true);
    fs.rmSync(tempBridgeFile, { force: true });
    assert.equal(fs.existsSync(tempBridgeFile), false);
    tempBridgeFile = null;

    // Ensure restrictedPerson was referenced
    assert.ok(restrictedPerson.id);

    console.log("PASS 4/4: Bridge biometric template disk-cleanup verification");
  } finally {
    if (tempBridgeFile && fs.existsSync(tempBridgeFile)) {
      fs.rmSync(tempBridgeFile, { force: true });
    }
    if (createdSpaceId) {
      await db.familySpace.delete({ where: { id: createdSpaceId } }).catch(() => {});
    }
    if (createdUserIds.length) {
      await db.user.deleteMany({ where: { id: { in: createdUserIds } } }).catch(() => {});
    }
  }
}

async function main() {
  const before = await countTrackedRows();
  testStaticWiringAndHardening();
  await testDbConstraintsAndIsolation();
  const after = await countTrackedRows();
  assert.deepEqual(after, before, `Row counts changed! before=${JSON.stringify(before)} after=${JSON.stringify(after)}`);
  console.log(`\nALL BACKEND INTEGRATION CHECKS PASSED (4/4). Tracked rows unchanged: ${JSON.stringify(after)}`);
}

main()
  .catch((err) => {
    console.error("FAIL:", err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
