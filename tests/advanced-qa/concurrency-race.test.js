require("dotenv/config");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { spawn } = require("node:child_process");
const { join } = require("node:path");
const { PrismaClient } = require("@prisma/client");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");

const ROOT = join(__dirname, "..", "..");
const PORT = 3011;
const BASE = `http://localhost:${PORT}`;
const testUrl = process.env.AUTH_VERIFY_DATABASE_URL;
assert.ok(testUrl && new URL(testUrl).pathname !== new URL(process.env.DATABASE_URL).pathname, "Must use disposable test DB");

const db = new PrismaClient({ adapter: new PrismaMariaDb(testUrl) });

async function api(path, { method, body, cookie } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method: method || (body !== undefined ? "POST" : "GET"),
    headers: {
      origin: BASE,
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, data, cookie: res.headers.get("set-cookie") };
}

async function signupLogin(label) {
  const email = `race-${label}-${randomUUID().slice(0, 6)}@example.invalid`;
  const password = `Race-${randomUUID()}-pass!`;
  await api("/api/auth/sign-up/email", { body: { name: `Race ${label}`, email, password, dateOfBirth: "1995-01-01T00:00:00.000Z" } });
  const li = await api("/api/auth/sign-in/email", { body: { email, password } });
  const user = await db.user.findUnique({ where: { email }, select: { id: true } });
  return { id: user.id, email, password, cookie: li.cookie.split(";")[0] };
}

async function waitReady(child) {
  for (let i = 0; i < 80; i++) {
    if (child.exitCode !== null) throw new Error(`Server exited: ${child.exitCode}`);
    try { const r = await fetch(`${BASE}/api/auth/get-session`); if (r.ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Server timeout on " + PORT);
}

(async () => {
  const child = spawn(process.execPath, [join(ROOT, "node_modules/next/dist/bin/next"), "dev", "--port", String(PORT)], {
    cwd: ROOT,
    env: { ...process.env, DATABASE_URL: testUrl, AUTH_VERIFY_DIST_DIR: "1", BETTER_AUTH_URL: BASE },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  const findings = [];
  try {
    await waitReady(child);
    const owner = await signupLogin("owner");
    const u1 = await signupLogin("u1");
    const u2 = await signupLogin("u2");
    const u3 = await signupLogin("u3");
    const sp = await api("/api/family-spaces", { body: { name: "Race Family", selfName: "Owner", lang: "en" }, cookie: owner.cookie });
    const spaceId = sp.data.id;
    await db.membership.createMany({
      data: [u1, u2, u3].map((u) => ({ spaceId, userId: u.id, role: "MEMBER", status: "ACTIVE" })),
    });

    // 1. Concurrent Event RSVP Race (5 parallel requests same user)
    const evRes = await api("/api/events", {
      body: { spaceId, name: "Race Event", start: "2027-07-01T10:00:00.000Z", end: "2027-07-01T12:00:00.000Z", visibility: "family" },
      cookie: owner.cookie,
    });
    const eventId = evRes.data.event.id;
    const rsvpRes = await Promise.all(
      Array.from({ length: 5 }, () => api(`/api/events/${eventId}`, { method: "PATCH", body: { action: "rsvp", status: "going" }, cookie: u1.cookie }))
    );
    const rsvp500 = rsvpRes.filter((r) => r.status >= 500).length;
    const guestCount = await db.eventGuest.count({ where: { eventId, userId: u1.id } });
    findings.push({
      test: "1. Concurrent Event RSVP (5x same user)",
      pass: rsvp500 === 0 && guestCount <= 1,
      statuses: rsvpRes.map((r) => r.status),
      guestRowsForUser: guestCount,
    });

    // 2. Concurrent Event Poll Vote Race (4 users voting simultaneously)
    const pollAdd = await api(`/api/events/${eventId}`, {
      method: "PATCH",
      body: { action: "addPoll", question: "Best day?", options: ["Friday", "Saturday"] },
      cookie: owner.cookie,
    });
    const evAfterPoll = await db.familyEvent.findUnique({ where: { id: eventId }, include: { polls: true } });
    if (evAfterPoll.polls.length) {
      const pollId = evAfterPoll.polls[0].id;
      const optId = evAfterPoll.polls[0].optionsJson?.[0]?.id;
      const voteRes = await Promise.all(
        [owner, u1, u2, u3].map((u) =>
          api(`/api/events/${eventId}`, { method: "PATCH", body: { action: "votePoll", pollId, optionId: optId }, cookie: u.cookie })
        )
      );
      const pollAfter = await db.eventPoll.findUnique({ where: { id: pollId } });
      const totalVotes = (pollAfter.optionsJson || []).reduce((sum, o) => sum + ((o.votes || []).length), 0);
      findings.push({
        test: "2. Concurrent Event Poll Vote (4 users simultaneously)",
        pass: voteRes.every((r) => r.status === 200) && totalVotes === 4,
        statuses: voteRes.map((r) => r.status),
        persistedVotes: totalVotes,
        expectedVotes: 4,
      });
    } else {
      findings.push({ test: "2. Concurrent Event Poll Vote", pass: false, note: `addPoll status=${pollAdd.status}` });
    }

    // 3. Concurrent Emergency Shift Capacity Race (capacity=1, 3 users simultaneously)
    const emRes = await api("/api/emergencies", {
      body: { spaceId, title: "Race Emergency", description: "Capacity race test", category: "hospital", priority: "urgent" },
      cookie: owner.cookie,
    });
    const alertId = emRes.data.alert.id;
    await api(`/api/emergencies/${alertId}`, {
      method: "PATCH",
      body: { action: "createSlot", title: "Night Shift", start: "2027-07-01T18:00:00.000Z", end: "2027-07-01T22:00:00.000Z", capacity: 1 },
      cookie: owner.cookie,
    });
    const alertRow = await db.emergencyAlert.findUnique({ where: { id: alertId }, include: { slots: true } });
    if (alertRow.slots.length) {
      const slotId = alertRow.slots[0].id;
      const volRes = await Promise.all(
        [u1, u2, u3].map((u) => api(`/api/emergencies/${alertId}`, { method: "PATCH", body: { action: "joinSlot", slotId }, cookie: u.cookie }))
      );
      const slotAfter = await db.emergencySlot.findUnique({ where: { id: slotId } });
      const volunteers = Array.isArray(slotAfter.volunteersJson) ? slotAfter.volunteersJson.length : 0;
      findings.push({
        test: "3. Concurrent Emergency Shift Capacity (cap=1, 3 simultaneous volunteers)",
        pass: volunteers <= 1,
        statuses: volRes.map((r) => r.status),
        volunteersBooked: volunteers,
        capacity: 1,
      });
    } else {
      findings.push({ test: "3. Concurrent Emergency Shift Capacity", pass: false, note: "slot not created" });
    }

    // 4. Optimistic Concurrency (Profile & Settings — 3 parallel PATCH rev=0)
    const profRace = await Promise.all(
      [1, 2, 3].map((i) =>
        api("/api/profile", {
          method: "PATCH",
          body: {
            displayName: `Race ${i}`,
            dateOfBirth: "1995-01-01",
            bio: "bio",
            location: "Dhaka",
            occupation: "Tester",
            education: "BSc",
            phone: "01700000000",
            visibleToFamily: true,
            showBirthday: false,
            showContact: false,
            revision: 0,
          },
          cookie: u1.cookie,
        })
      )
    );
    const prof200 = profRace.filter((r) => r.status === 200).length;
    const prof409 = profRace.filter((r) => r.status === 409).length;
    findings.push({
      test: "4a. Profile Optimistic Locking (3x PATCH rev=0)",
      pass: prof200 === 1 && prof409 === 2,
      statuses: profRace.map((r) => r.status),
    });

    const setRace = await Promise.all(
      [1, 2, 3].map(() =>
        api("/api/settings", {
          method: "PATCH",
          body: { familyInvitationAlerts: false, familyReviewAlerts: true, revision: 0 },
          cookie: u2.cookie,
        })
      )
    );
    const set200 = setRace.filter((r) => r.status === 200).length;
    const set409 = setRace.filter((r) => r.status === 409).length;
    findings.push({
      test: "4b. Settings Optimistic Locking (3x PATCH rev=0)",
      pass: set200 === 1 && set409 === 2,
      statuses: setRace.map((r) => r.status),
    });

    // 5. Emergency Bridge dispatchKey Idempotency Race
    const cardRes = await api("/api/emergency-bridge", {
      body: { spaceId, personName: "Idem Card", emergencyContactName: "Owner", emergencyContactPhone: "01700000000" },
      cookie: owner.cookie,
    });
    const card = cardRes.data.card;
    const sameKey = `idem-${randomUUID()}`;
    const idemRes = await Promise.all(
      [1, 2, 3].map(() => api("/api/emergency-bridge/alert", { body: { token: card.token, source: "qr_scan", dispatchKey: sameKey } }))
    );
    const logCount = await db.emergencyBridgeLog.count({ where: { cardId: card.id, dispatchKey: sameKey } });
    findings.push({
      test: "5. Emergency Bridge dispatchKey Idempotency (3x same key)",
      pass: idemRes.every((r) => r.status < 500) && logCount === 1,
      statuses: idemRes.map((r) => r.status),
      logRowsCreated: logCount,
    });

    // 6. Death Vault PIN Brute-Force Lockout
    await api("/api/death-vault", {
      body: { spaceId, title: "PIN Test Vault", pin: "2468", coolingDays: 7 },
      cookie: owner.cookie,
    });
    const wrongPins = [];
    for (let i = 0; i < 6; i++) {
      wrongPins.push((await api("/api/death-vault/verify-pin", { body: { pin: "0000" }, cookie: owner.cookie })).status);
    }
    const rightDuringLock = (await api("/api/death-vault/verify-pin", { body: { pin: "2468" }, cookie: owner.cookie })).status;
    findings.push({
      test: "6. Death Vault PIN Brute-Force Lockout (6 wrong + 1 correct)",
      pass: rightDuringLock === 429 || rightDuringLock === 423 || rightDuringLock === 403,
      wrongPinStatuses: wrongPins,
      correctPinDuringLockoutStatus: rightDuringLock,
    });

    console.log(JSON.stringify({ suite: "concurrency-race", findings }, null, 2));
  } finally {
    child.kill();
    await db.$disconnect();
  }
})().catch((e) => { console.error(e); process.exit(1); });
