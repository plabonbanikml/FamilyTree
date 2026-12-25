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
      ...(body !== undefined && !(body instanceof FormData) ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  let data = null;
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) { try { data = await res.json(); } catch {} }
  else { try { data = await res.text(); } catch {} }
  return { status: res.status, data, cookie: res.headers.get("set-cookie") };
}

async function signupLogin(label) {
  const email = `deep-${label}-${randomUUID().slice(0, 6)}@example.invalid`;
  const password = `Deep-${randomUUID()}-pass!`;
  await api("/api/auth/sign-up/email", { body: { name: `Deep ${label}`, email, password, dateOfBirth: "1990-01-01T00:00:00.000Z" } });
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

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL/nwAAAABJRU5ErkJggg==",
  "base64"
);

(async () => {
  const child = spawn(process.execPath, [join(ROOT, "node_modules/next/dist/bin/next"), "dev", "--port", String(PORT)], {
    cwd: ROOT,
    env: { ...process.env, DATABASE_URL: testUrl, AUTH_VERIFY_DIST_DIR: "1", BETTER_AUTH_URL: BASE },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  const report = {};
  try {
    await waitReady(child);
    const owner = await signupLogin("owner");
    const ben = await signupLogin("ben");
    const v1 = await signupLogin("v1");
    const v2 = await signupLogin("v2");
    const stranger = await signupLogin("str");

    const sp = await api("/api/family-spaces", { body: { name: "Deep Space", selfName: "Deep Owner", lang: "en" }, cookie: owner.cookie });
    const spaceId = sp.data.id;
    await db.membership.createMany({
      data: [ben, v1, v2].map((u) => ({ spaceId, userId: u.id, role: "MEMBER", status: "ACTIVE" })),
    });

    // 1. Death Vault Full Lifecycle + Quorum Revocation During Cooling
    const vaultCreate = await api("/api/death-vault", {
      body: { spaceId, title: "Deep Legacy Vault", pin: "1357", requireAccessKey: true, coolingDays: 7 },
      cookie: owner.cookie,
    });
    const vaultId = vaultCreate.data.vault.id;
    const rawAccessKey = vaultCreate.data.accessKey;
    await api("/api/death-vault/roles", {
      method: "PUT",
      body: {
        beneficiaryIds: [ben.id],
        verifierIds: [v1.id, v2.id],
      },
      cookie: owner.cookie,
    });
    await db.vaultRoleAssignment.updateMany({ where: { vaultId }, data: { acceptanceStatus: "ACCEPTED" } });
    const item = await api("/api/death-vault/items", {
      body: { title: "Will Document", category: "LETTERS", note: "Top secret legacy note", releaseRule: "VERIFIED", beneficiaries: [ben.id] },
      cookie: owner.cookie,
    });
    const itemId = item.data.item.id;
    const attFd = new FormData();
    attFd.append("file", new Blob([TINY_PNG], { type: "image/png" }), "will.png");
    await api(`/api/death-vault/items/${itemId}/attachment`, { body: attFd, cookie: owner.cookie });

    // Report passing -> v1 & v2 verify -> COOLING
    const repFd = new FormData();
    repFd.append("vaultId", vaultId);
    repFd.append("evidence", new Blob([TINY_PNG], { type: "image/png" }), "cert.png");
    const repRes = await api("/api/death-vault/protocol/report", { body: repFd, cookie: ben.cookie });
    const vote1 = await api("/api/death-vault/protocol/verify", { body: { vaultId, decision: "ACCEPTED" }, cookie: v1.cookie });
    const vote2 = await api("/api/death-vault/protocol/verify", { body: { vaultId, decision: "ACCEPTED" }, cookie: v2.cookie });
    const afterVotes = await db.vaultReleaseCase.findUnique({ where: { vaultId } });

    // Revoke v2 membership during COOLING & backdate coolingEndsAt
    await db.membership.update({ where: { spaceId_userId: { spaceId, userId: v2.id } }, data: { status: "REVOKED" } });
    if (afterVotes.status === "COOLING") {
      await db.vaultReleaseCase.update({ where: { vaultId }, data: { coolingEndsAt: new Date(Date.now() - 60_000) } });
    }
    await api("/api/beneficiary-access", { cookie: ben.cookie });
    const afterRevokeSync = await db.vaultReleaseCase.findUnique({ where: { vaultId } });

    // Restore v2 & expire cooling -> should transition to RELEASED
    await db.membership.update({ where: { spaceId_userId: { spaceId, userId: v2.id } }, data: { status: "ACTIVE" } });
    await db.vaultReleaseCase.update({ where: { vaultId }, data: { status: "COOLING", coolingEndsAt: new Date(Date.now() - 60_000) } });
    const benListBeforeKey = await api("/api/beneficiary-access", { cookie: ben.cookie });
    const afterReleaseSync = await db.vaultReleaseCase.findUnique({ where: { vaultId } });
    const unlockWrong = await api(`/api/beneficiary-access/${vaultId}/unlock-key`, { body: { accessKey: "WRONG-KEY" }, cookie: ben.cookie });
    const unlockRight = await api(`/api/beneficiary-access/${vaultId}/unlock-key`, { body: { accessKey: rawAccessKey }, cookie: ben.cookie });
    const strangerAccess = await api(`/api/beneficiary-access/${vaultId}/unlock-key`, { body: { accessKey: rawAccessKey }, cookie: stranger.cookie });

    report.deathVaultLifecycle = {
      reportStatus: repRes.status,
      vote1Status: vote1.status,
      vote2Status: vote2.status,
      statusAfter2Votes: afterVotes.status,
      statusAfterRevokeAndCoolingExpired: afterRevokeSync.status,
      quorumRevocationBlockedRelease: afterRevokeSync.status !== "RELEASED",
      statusAfterRestoreAndCoolingExpired: afterReleaseSync.status,
      wrongAccessKeyStatus: unlockWrong.status,
      rightAccessKeyStatus: unlockRight.status,
      strangerAccessStatus: strangerAccess.status,
      pass:
        repRes.status === 200 &&
        afterVotes.status === "COOLING" &&
        afterRevokeSync.status !== "RELEASED" &&
        afterReleaseSync.status === "RELEASED" &&
        unlockWrong.status >= 400 &&
        unlockRight.status === 200 &&
        strangerAccess.status >= 400,
    };

    // 2. Digital Memorial Consent & INVITE Audience Lifecycle
    const memCreate = await api("/api/memorial", { body: { spaceId, displayName: "Deep Memorial", coolingDays: 7 }, cookie: owner.cookie });
    const profileId = memCreate.data.memorial.id;
    await api("/api/memorial/verifiers", { method: "PUT", body: { verifierIds: [v1.id, v2.id] }, cookie: owner.cookie });
    await db.memorialVerifier.updateMany({ where: { profileId }, data: { status: "ACTIVE" } });
    // Report with publishMemorial: false
    const memRepNoConsent = await api("/api/memorial/reports", { body: { profileId, evidenceName: "note.pdf" }, cookie: ben.cookie });
    // Enable publishMemorial: true + INVITE audience
    await api("/api/memorial", { method: "PATCH", body: { publishMemorial: true, audience: "INVITE" }, cookie: owner.cookie });
    const memRep = await api("/api/memorial/reports", { body: { profileId, evidenceName: "cert.pdf" }, cookie: ben.cookie });
    await api("/api/memorial/reports/vote", { body: { profileId, decision: "ACCEPTED" }, cookie: v1.cookie });
    await api("/api/memorial/reports/vote", { body: { profileId, decision: "ACCEPTED" }, cookie: v2.cookie });
    await db.memorialPassingReport.update({ where: { profileId }, data: { status: "COOLING", coolingEndsAt: new Date(Date.now() - 60_000) } });
    await api("/api/memorial", { cookie: owner.cookie });
    const memAfter = await db.memorialProfile.findUnique({ where: { id: profileId }, select: { stage: true, inviteToken: true } });
    const strangerGet = await api(`/api/memorial/public/${profileId}`, { cookie: stranger.cookie });
    const strangerCandle = await api(`/api/memorial/public/${profileId}/candle`, { body: {}, cookie: stranger.cookie });
    const inviteGet = memAfter.inviteToken
      ? await api(`/api/memorial/public/${profileId}?invite=${encodeURIComponent(memAfter.inviteToken)}`)
      : { status: 0 };

    report.memorialLifecycle = {
      reportBlockedWithoutConsent: memRepNoConsent.status >= 400,
      reportWithConsentStatus: memRep.status,
      finalStage: memAfter.stage,
      strangerGetStatus: strangerGet.status,
      strangerCandleStatus: strangerCandle.status,
      inviteTokenGetStatus: inviteGet.status,
      pass:
        memRepNoConsent.status >= 400 &&
        memRep.status === 200 &&
        memAfter.stage === "PUBLISHED" &&
        strangerGet.status >= 400 &&
        strangerCandle.status >= 400 &&
        inviteGet.status === 200,
    };

    // 3. GEDCOM 7-Relationship Round-Trip & Adversarial Cycle Rejection
    const gSpace = await api("/api/family-spaces", { body: { name: "GEDCOM Source", selfName: "Root", lang: "en" }, cookie: owner.cookie });
    const gId = gSpace.data.id;
    const pNames = ["Parent", "AdoptiveParent", "StepParent", "Guardian", "Partner", "Sibling", "Relative", "Child"];
    const pIds = {};
    for (const n of pNames) {
      const r = await api(`/api/family-spaces/${gId}/people`, { body: { name: n, lang: "en" }, cookie: owner.cookie });
      pIds[n] = r.data.id;
      await api(`/api/family-spaces/${gId}/people/${r.data.id}/publish`, { body: {}, cookie: owner.cookie });
    }
    const relTypes = [
      ["Parent", "Child", "PARENT"],
      ["AdoptiveParent", "Child", "ADOPTIVE_PARENT"],
      ["StepParent", "Child", "STEP_PARENT"],
      ["Guardian", "Child", "GUARDIAN"],
      ["Parent", "Partner", "PARTNER"],
      ["Sibling", "Child", "REPORTED_SIBLING"],
      ["Relative", "Child", "REPORTED_RELATIVE"],
    ];
    for (const [f, t, type] of relTypes) {
      await db.relationship.create({ data: { spaceId: gId, fromPersonId: pIds[f], toPersonId: pIds[t], type } });
    }
    const expRes = await api(`/api/family-spaces/${gId}/gedcom`, { cookie: owner.cookie });
    const gedText = typeof expRes.data?.gedcom === "string" ? expRes.data.gedcom : "";
    const gDest = await api("/api/family-spaces", { body: { name: "GEDCOM Dest", selfName: "DestRoot", lang: "en" }, cookie: owner.cookie });
    const gdId = gDest.data.id;
    const impRes = await api(`/api/family-spaces/${gdId}/gedcom`, {
      body: { gedcom: gedText },
      cookie: owner.cookie,
    });
    const destRels = await db.relationship.findMany({ where: { spaceId: gdId }, select: { type: true } });
    const destTypes = [...new Set(destRels.map((r) => r.type))].sort();

    // Adversarial cycle GEDCOM (A parent of B, B parent of A)
    const cycleGed = [
      "0 HEAD",
      "1 GEDC",
      "2 VERS 5.5.1",
      "0 @I1@ INDI",
      "1 NAME Alpha /Cycle/",
      "1 FAMC @F2@",
      "1 FAMS @F1@",
      "0 @I2@ INDI",
      "1 NAME Beta /Cycle/",
      "1 FAMC @F1@",
      "1 FAMS @F2@",
      "0 @F1@ FAM",
      "1 HUSB @I1@",
      "1 CHIL @I2@",
      "0 @F2@ FAM",
      "1 HUSB @I2@",
      "1 CHIL @I1@",
      "0 TRLR",
    ].join("\n");
    const cycleSpace = await api("/api/family-spaces", { body: { name: "Cycle Test", selfName: "Root", lang: "en" }, cookie: owner.cookie });
    const cycleRes = await api(`/api/family-spaces/${cycleSpace.data.id}/gedcom`, {
      body: { gedcom: cycleGed },
      cookie: owner.cookie,
    });

    report.gedcomRoundTripAndCycle = {
      exportStatus: expRes.status,
      exportBytes: gedText.length,
      importStatus: impRes.status,
      preservedTypes: destTypes,
      preservedCount: destTypes.length,
      expectedCount: 7,
      cycleRejectedStatus: cycleRes.status,
      pass: expRes.status === 200 && impRes.status === 200 && destTypes.length === 7 && cycleRes.status >= 400 && cycleRes.status < 500,
    };

    // 4. 2,100-Person Large Family Tree Scale Stress Test
    const scaleSpace = await api("/api/family-spaces", { body: { name: "Scale 2100", selfName: "Root", lang: "en" }, cookie: owner.cookie });
    const sId = scaleSpace.data.id;
    await db.person.createMany({
      data: Array.from({ length: 2100 }, (_, i) => ({
        spaceId: sId,
        name: `Scale Person ${String(i).padStart(4, "0")}`,
        status: "PUBLISHED",
      })),
    });
    const t0 = performance.now();
    const overview = await api(`/api/family-spaces/${sId}?limit=2000`, { cookie: owner.cookie });
    const overviewMs = Math.round(performance.now() - t0);

    const t1 = performance.now();
    const search = await api(`/api/family-spaces/${sId}/people/search?q=Scale%20Person%202099`, { cookie: owner.cookie });
    const searchMs = Math.round(performance.now() - t1);

    const t2 = performance.now();
    const bigExp = await api(`/api/family-spaces/${sId}/gedcom`, { cookie: owner.cookie });
    const exportMs = Math.round(performance.now() - t2);
    const bigGedText = typeof bigExp.data?.gedcom === "string" ? bigExp.data.gedcom : "";
    const indiCount = (bigGedText.match(/^0 @.+@ INDI$/gm) || []).length;

    report.scale2100 = {
      overviewStatus: overview.status,
      overviewMs,
      totalPeople: overview.data?.totalPeople,
      hasMorePeople: overview.data?.hasMorePeople,
      searchStatus: search.status,
      searchMs,
      searchFound2099: Array.isArray(search.data) && search.data.some((p) => p.name === "Scale Person 2099"),
      exportStatus: bigExp.status,
      exportMs,
      exportedIndiCount: indiCount,
      pass: overview.status === 200 && overview.data?.hasMorePeople === true && search.status === 200 && indiCount >= 2101,
    };

    console.log(JSON.stringify({ suite: "deep-lifecycles-scale", report }, null, 2));
  } finally {
    child.kill();
    await db.$disconnect();
  }
})().catch((e) => { console.error(e); process.exit(1); });
