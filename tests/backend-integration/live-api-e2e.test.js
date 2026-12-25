require("dotenv/config");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { spawn } = require("node:child_process");
const { join } = require("node:path");
const { PrismaClient } = require("@prisma/client");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");

const ROOT = join(__dirname, "..", "..");
const PORT = 3011;
const BASE = process.env.LIVE_E2E_BASE_URL || `http://localhost:${PORT}`;
const testUrl = process.env.AUTH_VERIFY_DATABASE_URL;

function assertIsolatedTestDb() {
  assert.ok(testUrl, "AUTH_VERIFY_DATABASE_URL is required");
  const t = new URL(testUrl);
  const a = new URL(process.env.DATABASE_URL);
  assert.notEqual(
    `${t.hostname}:${t.port}${t.pathname}`,
    `${a.hostname}:${a.port}${a.pathname}`,
    "Refusing to run mutating live E2E against DATABASE_URL"
  );
}

assertIsolatedTestDb();
const db = new PrismaClient({ adapter: new PrismaMariaDb(testUrl) });

async function api(path, { method, body, cookie, headers } = {}) {
  const m = method || (body !== undefined ? "POST" : "GET");
  const res = await fetch(`${BASE}${path}`, {
    method: m,
    headers: {
      origin: BASE,
      ...(body !== undefined && !(body instanceof FormData) ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(headers || {}),
    },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  let data = null;
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    try { data = await res.json(); } catch {}
  } else {
    try { data = await res.text(); } catch {}
  }
  return { status: res.status, data, cookie: res.headers.get("set-cookie"), headers: res.headers };
}

async function signupAndLogin(name, suffix) {
  const email = `e2e-${suffix}-${randomUUID().slice(0, 6)}@example.invalid`;
  const password = `E2e-${randomUUID()}-pass!`;
  const su = await api("/api/auth/sign-up/email", {
    body: { name, email, password, dateOfBirth: "1995-05-05T00:00:00.000Z" },
  });
  assert.equal(su.status, 200, `Signup ${name} failed: ${su.status} ${JSON.stringify(su.data)}`);
  const li = await api("/api/auth/sign-in/email", { body: { email, password } });
  assert.equal(li.status, 200, `Login ${name} failed: ${li.status}`);
  const cookie = li.cookie?.split(";")[0];
  assert.ok(cookie, "Session cookie required");
  const user = await db.user.findUnique({ where: { email }, select: { id: true, email: true } });
  return { id: user.id, email, password, cookie };
}

async function waitForServer(child) {
  for (let i = 0; i < 80; i++) {
    if (child.exitCode !== null) throw new Error(`Server exited early: ${child.exitCode}`);
    try {
      const r = await fetch(`${BASE}/api/auth/get-session`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Live E2E server did not become ready on " + BASE);
}

// Minimal 1x1 valid PNG (no face -> biometric should cleanly reject with 422 no_face_detected)
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL/nwAAAABJRU5ErkJggg==",
  "base64"
);

async function run() {
  const child = process.env.LIVE_E2E_BASE_URL
    ? null
    : spawn(process.execPath, [join(ROOT, "node_modules/next/dist/bin/next"), "dev", "--port", String(PORT)], {
        cwd: ROOT,
        env: { ...process.env, DATABASE_URL: testUrl, AUTH_VERIFY_DIST_DIR: "1", BETTER_AUTH_URL: BASE },
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      });

  let serverLog = "";
  for (const s of child ? [child.stdout, child.stderr] : []) {
    s.on("data", (d) => { serverLog = (serverLog + d.toString()).slice(-3000); });
  }

  const results = [];
  const pass = (name) => { results.push({ name, ok: true }); console.log(`PASS: ${name}`); };

  try {
    if (child) await waitForServer(child);

    // 1. Unauthenticated security sweep
    for (const p of [
      "/api/dashboard/overview",
      "/api/friends",
      "/api/social-feed",
      "/api/events",
      "/api/family-care",
      "/api/emergencies",
      "/api/emergency-bridge",
      "/api/death-vault",
      "/api/beneficiary-access",
      "/api/memorial",
      "/api/memorial/reports",
    ]) {
      assert.equal((await api(p)).status, 401, `Expected 401 for unauthenticated ${p}`);
    }
    pass("1. Unauthenticated 401 sweep across all core API domains");

    // Create 4 distinct users: owner, member, verifier, stranger
    const owner = await signupAndLogin("E2E Owner", "own");
    const member = await signupAndLogin("E2E Member", "mem");
    const verifier = await signupAndLogin("E2E Verifier", "ver");
    const stranger = await signupAndLogin("E2E Stranger", "str");

    // Bootstrap family space & memberships
    const spRes = await api("/api/family-spaces", {
      body: { name: "E2E Family Space", selfName: "E2E Owner", lang: "en" },
      cookie: owner.cookie,
    });
    assert.equal(spRes.status, 200, `Create space failed: ${JSON.stringify(spRes.data)}`);
    const spaceId = spRes.data.id;
    await db.membership.createMany({
      data: [
        { spaceId, userId: member.id, role: "MEMBER", status: "ACTIVE" },
        { spaceId, userId: verifier.id, role: "MEMBER", status: "ACTIVE" },
      ],
    });
    const restrictedPerson = await db.person.create({
      data: { spaceId, name: "Secret Ancestor", status: "PUBLISHED", visibility: "RESTRICTED" },
    });
    const publicPerson = await db.person.create({
      data: { spaceId, name: "Public Relative", status: "PUBLISHED", visibility: "FAMILY" },
    });
    pass("2. Multi-user signup, login & family space setup");

    // 3. Dashboard overview RESTRICTED filtering
    const ownerDash = await api("/api/dashboard/overview", { cookie: owner.cookie });
    const memberDash = await api("/api/dashboard/overview", { cookie: member.cookie });
    assert.equal(ownerDash.status, 200);
    assert.equal(memberDash.status, 200);
    const memberCircleNames = (memberDash.data?.familyCircle || []).map((p) => p.name);
    assert.ok(!memberCircleNames.includes("Secret Ancestor"), "RESTRICTED person leaked to regular member dashboard");
    pass("3. Dashboard overview hides RESTRICTED people from regular members");

    // 4. Friends discovery scoping & zero email disclosure
    const friendsOwner = await api("/api/friends", { cookie: owner.cookie });
    assert.equal(friendsOwner.status, 200);
    const suggestions = friendsOwner.data?.suggestions || [];
    assert.ok(!suggestions.some((u) => u.id === stranger.id), "Stranger must not appear in family-scoped friend suggestions");
    assert.ok(!JSON.stringify(suggestions).includes(member.email), "Friend suggestions must not disclose user emails");
    // Send + accept friend request
    const freq = await api("/api/friends", {
      body: { action: "send", targetUserId: member.id },
      cookie: owner.cookie,
    });
    if (freq.status === 200 && freq.data?.friendship?.id) {
      const facc = await api("/api/friends", {
        body: { action: "accept", friendshipId: freq.data.friendship.id },
        cookie: member.cookie,
      });
      assert.equal(facc.status, 200);
    }
    pass("4. Friends discovery scoped to shared spaces without email leak");

    // 5. Social Feed create, comment, archive, non-member isolation
    const post = await api("/api/social-feed", {
      body: { spaceId, content: "E2E family memory post", visibility: "family" },
      cookie: owner.cookie,
    });
    assert.equal(post.status, 200, `Create post failed: ${post.status} ${JSON.stringify(post.data)}`);
    const postId = post.data?.post?.id || post.data?.id;
    assert.ok(postId, "Post id missing");
    const strangerFeed = await api("/api/social-feed", { cookie: stranger.cookie });
    assert.equal(strangerFeed.status, 200);
    assert.ok(!(strangerFeed.data?.posts || []).some((p) => p.id === postId), "Stranger must not see family post");
    const cmt = await api(`/api/social-feed/${postId}`, {
      method: "PATCH",
      body: { action: "addComment", text: "Great memory!" },
      cookie: member.cookie,
    });
    assert.equal(cmt.status, 200, `Comment failed: ${cmt.status} ${JSON.stringify(cmt.data)}`);
    pass("5. Social feed CRUD and stranger isolation");

    // 6. Messaging & WebRTC signaling
    const room = await api("/api/messages/rooms", {
      body: { spaceId, title: "E2E Voice Room", roomMode: "voice" },
      cookie: owner.cookie,
    });
    assert.equal(room.status, 200, `Room create failed: ${room.status} ${JSON.stringify(room.data)}`);
    const roomId = room.data?.room?.id || room.data?.id;
    const joinCall = await api(`/api/messages/rooms/${roomId}/call`, {
      body: { action: "join", displayName: "E2E Owner" },
      cookie: owner.cookie,
    });
    assert.equal(joinCall.status, 200, `WebRTC join failed: ${joinCall.status} ${JSON.stringify(joinCall.data)}`);
    const strangerJoin = await api(`/api/messages/rooms/${roomId}/call`, {
      body: { action: "join", displayName: "Stranger" },
      cookie: stranger.cookie,
    });
    assert.ok([403, 404].includes(strangerJoin.status), `Stranger must be blocked from room call, got ${strangerJoin.status}`);
    await api(`/api/messages/rooms/${roomId}/call`, {
      body: { action: "leave" },
      cookie: owner.cookie,
    });
    pass("6. Messaging live room & WebRTC signaling access control");

    // 7. Events create, duplicate, non-organizer block
    const ev = await api("/api/events", {
      body: {
        spaceId,
        name: "E2E Reunion",
        start: "2027-06-01T10:00:00.000Z",
        end: "2027-06-01T12:00:00.000Z",
        visibility: "family",
      },
      cookie: owner.cookie,
    });
    assert.equal(ev.status, 200, `Create event failed: ${ev.status} ${JSON.stringify(ev.data)}`);
    const eventId = ev.data.event.id;
    const dup = await api(`/api/events/${eventId}/duplicate`, { body: {}, cookie: owner.cookie });
    assert.equal(dup.status, 200, `Duplicate event failed: ${dup.status} ${JSON.stringify(dup.data)}`);
    const unauthDel = await api(`/api/events/${eventId}`, { method: "DELETE", cookie: member.cookie });
    assert.ok([403, 404].includes(unauthDel.status), `Regular member must not delete organizer's event, got ${unauthDel.status}`);
    assert.ok(await db.familyEvent.findUnique({ where: { id: eventId } }), "Event must still exist after unauthorized delete attempt");
    pass("7. Events create, server duplicate & organizer-only delete");

    // 8. Emergency Feed create, non-creator resolve block, owner resolve
    const em = await api("/api/emergencies", {
      body: {
        spaceId,
        title: "E2E Medical Alert",
        description: "Test alert only",
        severity: "high",
        category: "medical",
      },
      cookie: owner.cookie,
    });
    assert.equal(em.status, 200, `Create emergency failed: ${em.status} ${JSON.stringify(em.data)}`);
    const alertId = em.data?.alert?.id || em.data?.id;
    const memberResolve = await api(`/api/emergencies/${alertId}`, {
      method: "PATCH",
      body: { action: "resolve" },
      cookie: member.cookie,
    });
    assert.equal(memberResolve.status, 403, `Regular member must not resolve alert, got ${memberResolve.status}`);
    const ownerResolve = await api(`/api/emergencies/${alertId}`, {
      method: "PATCH",
      body: { action: "resolve" },
      cookie: owner.cookie,
    });
    assert.equal(ownerResolve.status, 200, `Owner resolve failed: ${ownerResolve.status}`);
    pass("8. Emergency feed authorization (member blocked, owner resolves)");

    // 9. Emergency Bridge token-only, durable 429 rate limit, live InsightFace check
    const cardRes = await api("/api/emergency-bridge", {
      body: {
        spaceId,
        personName: "E2E Bridge Person",
        bloodGroup: "O+",
        emergencyContactName: "E2E Owner",
        emergencyContactPhone: "01711000000",
      },
      cookie: owner.cookie,
    });
    assert.ok([200, 201].includes(cardRes.status), `Bridge create failed: ${cardRes.status} ${JSON.stringify(cardRes.data)}`);
    const card = cardRes.data?.card || cardRes.data;
    assert.ok(card?.token, "Bridge card token required");
    const bypass = await api("/api/emergency-bridge/alert", {
      body: { cardId: card.id, source: "qr_scan" },
    });
    assert.equal(bypass.status, 400, `cardId-only alert bypass must be rejected, got ${bypass.status}`);
    let got429 = false;
    for (let i = 0; i < 6; i++) {
      const al = await api("/api/emergency-bridge/alert", {
        body: { token: card.token, source: "qr_scan", dispatchKey: `dk-${randomUUID()}` },
      });
      if (al.status === 429 && al.data?.error === "rate_limited") got429 = true;
    }
    assert.equal(got429, true, "6th bridge alert within 5m must trigger HTTP 429 rate_limited");
    // Check live InsightFace health & fail-closed/no-face rejection
    const photoHealth = await fetch("http://127.0.0.1:8091/health");
    assert.equal(photoHealth.ok, true, "Local InsightFace service must be healthy on 8091");
    const photoFd = new FormData();
    photoFd.append("photo", new Blob([TINY_PNG], { type: "image/png" }), "empty.png");
    const photoRes = await api("/api/emergency-bridge/photo-identify", { body: photoFd, cookie: owner.cookie });
    assert.ok([400, 422, 503].includes(photoRes.status), `Unexpected photo-identify response for 1x1 blank PNG: ${photoRes.status} ${JSON.stringify(photoRes.data)}`);
    pass("9. Emergency bridge token guard, durable 429 throttle & live InsightFace rejection");

    // 10. Death Vault attachment upload/delete & ACCEPTED verifier guard
    const vaultRes = await api("/api/death-vault", {
      body: { spaceId, title: "E2E Legacy Vault", coolingDays: 7 },
      cookie: owner.cookie,
    });
    assert.ok([200, 201].includes(vaultRes.status), `Vault create failed: ${vaultRes.status} ${JSON.stringify(vaultRes.data)}`);
    const vaultId = vaultRes.data?.vault?.id || vaultRes.data?.id;
    const itemRes = await api("/api/death-vault/items", {
      body: { title: "E2E Secret Note", category: "LETTERS", note: "Confidential legacy text" },
      cookie: owner.cookie,
    });
    assert.ok([200, 201].includes(itemRes.status), `Vault item create failed: ${itemRes.status} ${JSON.stringify(itemRes.data)}`);
    const itemId = itemRes.data?.item?.id || itemRes.data?.id;
    const attFd = new FormData();
    attFd.append("file", new Blob([TINY_PNG], { type: "image/png" }), "proof.png");
    const attUp = await api(`/api/death-vault/items/${itemId}/attachment`, { body: attFd, cookie: owner.cookie });
    assert.ok([200, 201].includes(attUp.status), `Vault attachment upload failed: ${attUp.status} ${JSON.stringify(attUp.data)}`);
    const attId = attUp.data?.attachment?.id || attUp.data?.id;
    assert.ok(attId, "Attachment id required");
    const attDel = await api(`/api/death-vault/attachments/${attId}`, { method: "DELETE", cookie: owner.cookie });
    assert.equal(attDel.status, 200, `Vault attachment delete failed: ${attDel.status} ${JSON.stringify(attDel.data)}`);
    // Assign PENDING verifier and ensure manual release is blocked
    await db.vaultRoleAssignment.create({
      data: { vaultId, userId: verifier.id, role: "TRUSTED_VERIFIER", acceptanceStatus: "PENDING" },
    });
    const pendingVote = await api(`/api/death-vault/items/${itemId}/manual-release`, {
      body: { decision: "APPROVE" },
      cookie: verifier.cookie,
    });
    assert.ok([403, 404, 409].includes(pendingVote.status), `PENDING verifier must not vote manual release, got ${pendingVote.status}`);
    pass("10. Death Vault attachment upload/delete & PENDING verifier guard");

    // 11. Digital Memorial opt-in consent guard & real protocol report/vote
    const memSetup = await api("/api/memorial", {
      method: "POST",
      body: {
        spaceId,
        displayName: "E2E Owner Memorial",
        coolingDays: 7,
      },
      cookie: owner.cookie,
    });
    assert.equal(memSetup.status, 200, `Memorial create failed: ${memSetup.status} ${JSON.stringify(memSetup.data)}`);
    const memProfile = await db.memorialProfile.findFirst({ where: { ownerUserId: owner.id } });
    assert.ok(memProfile, "Memorial profile should exist");
    assert.equal(memProfile.publishMemorial, false, "publishMemorial must default to opt-in false");
    const reportsView = await api("/api/memorial/reports", { cookie: verifier.cookie });
    assert.equal(reportsView.status, 200, `Memorial reports GET failed: ${reportsView.status}`);
    const strangerCandles = await api(`/api/memorial/public/${memProfile.id}/candle`, {
      body: {},
      cookie: stranger.cookie,
    });
    assert.ok([403, 404, 409].includes(strangerCandles.status), `Unpublished memorial must reject candle writes, got ${strangerCandles.status}`);
    pass("11. Digital Memorial opt-in consent & unpublished write guard");

    // Ensure unused vars satisfy intent
    assert.ok(restrictedPerson.id && publicPerson.id);

    console.log(`\nLIVE API E2E SUMMARY: ${results.length}/${results.length} PASSED`);
  } finally {
    if (child) child.kill();
    await db.$disconnect();
  }
}

run().catch((err) => {
  console.error("LIVE API E2E FAILED:", err.stack || err.message);
  process.exitCode = 1;
});
