require("dotenv/config");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { spawn } = require("node:child_process");
const { join } = require("node:path");
const { PrismaClient } = require("@prisma/client");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");
const { chromium } = require("playwright-core");

const ROOT = join(__dirname, "..", "..");
const PORT = 3011;
const BASE = `http://localhost:${PORT}`;
const testUrl = process.env.AUTH_VERIFY_DATABASE_URL;
assert.ok(testUrl && new URL(testUrl).pathname !== new URL(process.env.DATABASE_URL).pathname, "Must use disposable test DB");
const db = new PrismaClient({ adapter: new PrismaMariaDb(testUrl) });

async function api(path, { method, body, cookie, headers } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method: method || (body !== undefined ? "POST" : "GET"),
    headers: {
      origin: BASE,
      ...(body !== undefined && !(body instanceof FormData) && typeof body !== "string" ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(headers || {}),
    },
    body: body === undefined ? undefined : (body instanceof FormData || typeof body === "string") ? body : JSON.stringify(body),
  });
  let data = null;
  try { data = await res.json(); } catch { try { data = await res.text(); } catch {} }
  return { status: res.status, data, headers: res.headers };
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

  const report = {};
  try {
    await waitReady(child);
    const email = `fuzz-${randomUUID().slice(0, 6)}@example.invalid`;
    const password = `Fuzz-${randomUUID()}-pass!`;
    await api("/api/auth/sign-up/email", { body: { name: "Fuzz User", email, password, dateOfBirth: "1995-01-01T00:00:00.000Z" } });
    const li = await api("/api/auth/sign-in/email", { body: { email, password } });
    const rawSetCookie = li.headers.get("set-cookie") || "";
    const cookie = rawSetCookie.split(";")[0];
    const sp = await api("/api/family-spaces", { body: { name: "Fuzz Space", selfName: "Fuzz", lang: "en" }, cookie });
    const spaceId = sp.data.id;

    // 1. XSS Payload Fuzzing + real Chromium execution check
    const xssPayload = `<img src=x onerror="window.__xssTriggered=1"><script>window.__xssTriggered=1</script>`;
    const postXss = await api("/api/social-feed", { body: { spaceId, content: xssPayload, visibility: "family" }, cookie });
    const evXss = await api("/api/events", {
      body: { spaceId, name: xssPayload, start: "2027-08-01T10:00:00.000Z", end: "2027-08-01T12:00:00.000Z", visibility: "family" },
      cookie,
    });
    const profXss = await api("/api/profile", {
      method: "PATCH",
      body: { displayName: "Fuzz User", dateOfBirth: "1995-01-01", bio: xssPayload, revision: 0 },
      cookie,
    });

    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
    let xssExecuted = false;
    try {
      const ctx = await browser.newContext();
      const sep = cookie.indexOf("=");
      await ctx.addCookies([{ name: cookie.slice(0, sep), value: cookie.slice(sep + 1), url: BASE }]);
      for (const r of ["/social-feed", "/events", "/profile"]) {
        const page = await ctx.newPage();
        page.on("dialog", () => { xssExecuted = true; });
        await page.goto(`${BASE}${r}`, { waitUntil: "domcontentloaded", timeout: 25000 });
        await page.waitForTimeout(800);
        const triggered = await page.evaluate(() => Boolean(window.__xssTriggered)).catch(() => false);
        if (triggered) xssExecuted = true;
        await page.close();
      }
    } finally {
      await browser.close();
    }
    report.xssFuzz = {
      pass: !xssExecuted && postXss.status < 500 && evXss.status < 500 && profXss.status < 500,
      xssExecuted,
      statuses: { post: postXss.status, event: evXss.status, profile: profXss.status },
    };

    // 2. SQL Injection & Unicode Edge Fuzzing
    const sqliPayloads = [
      "' OR '1'='1",
      "\"; DROP TABLE User;--",
      "1' UNION SELECT * FROM User--",
      "test\u0000nullbyte",
      "\u202EreversedRTL",
      "a".repeat(5000),
    ];
    const sqliStatuses = [];
    for (const q of sqliPayloads) {
      const enc = encodeURIComponent(q);
      sqliStatuses.push((await api(`/api/family-spaces/${spaceId}/people/search?q=${enc}`, { cookie })).status);
      sqliStatuses.push((await api(`/api/notifications?offset=${enc}`, { cookie })).status);
    }
    const usersStillExist = (await db.user.count()) >= 1;
    report.sqliUnicodeFuzz = {
      pass: sqliStatuses.every((s) => s < 500) && usersStillExist,
      any500: sqliStatuses.filter((s) => s >= 500).length,
      statuses: [...new Set(sqliStatuses)],
      usersStillExist,
    };

    // 3. File Upload Abuse & Path Traversal
    const exeBytes = Buffer.from("MZ\x90\x00\x03\x00\x00\x00FAKE_EXE_PAYLOAD");
    const fakePng = await fetch(`${BASE}/api/profile/images/avatar`, {
      method: "PUT",
      headers: { origin: BASE, cookie, "content-type": "image/png" },
      body: exeBytes,
    });
    const zeroPng = await fetch(`${BASE}/api/profile/images/avatar`, {
      method: "PUT",
      headers: { origin: BASE, cookie, "content-type": "image/png" },
      body: Buffer.alloc(0),
    });
    const vaultRes = await api("/api/death-vault", { body: { spaceId, title: "Fuzz Vault", coolingDays: 7 }, cookie });
    const itemRes = await api("/api/death-vault/items", { body: { title: "Fuzz Item", category: "LETTERS", note: "n" }, cookie });
    const travFd = new FormData();
    travFd.append("file", new Blob([exeBytes], { type: "application/octet-stream" }), "../../evil.exe");
    const travRes = await api(`/api/death-vault/items/${itemRes.data.item.id}/attachment`, { body: travFd, cookie });
    const zeroFd = new FormData();
    zeroFd.append("file", new Blob([Buffer.alloc(0)], { type: "image/png" }), "empty.png");
    const zeroAtt = await api(`/api/death-vault/items/${itemRes.data.item.id}/attachment`, { body: zeroFd, cookie });
    const photoBadFd = new FormData();
    photoBadFd.append("photo", new Blob([exeBytes], { type: "image/png" }), "../../bad.png");
    const photoBad = await api("/api/emergency-bridge/photo-identify", { body: photoBadFd, cookie });

    report.fileUploadAbuse = {
      pass: [fakePng.status, zeroPng.status, travRes.status, zeroAtt.status, photoBad.status].every((s) => s >= 400 && s < 500),
      fakeAvatarPng: fakePng.status,
      zeroAvatarPng: zeroPng.status,
      traversalVaultAttachment: travRes.status,
      zeroVaultAttachment: zeroAtt.status,
      fakePhotoIdentify: photoBad.status,
    };

    // 4. Malformed JSON & Oversized Body DoS
    const badJson1 = await api("/api/events", { body: "{not-json", headers: { "content-type": "application/json" }, cookie });
    const badJson2 = await api("/api/events", { body: "[]", headers: { "content-type": "application/json" }, cookie });
    const badJson3 = await api("/api/social-feed", { body: '"just-a-string"', headers: { "content-type": "application/json" }, cookie });
    const hugeBody = JSON.stringify({ title: "x", content: "A".repeat(2_200_000) });
    const oversized = await api("/api/social-feed", { body: hugeBody, headers: { "content-type": "application/json" }, cookie });
    report.malformedAndOversized = {
      pass: [badJson1.status, badJson2.status, badJson3.status, oversized.status].every((s) => s >= 400 && s < 500),
      brokenJson: badJson1.status,
      jsonArray: badJson2.status,
      jsonString: badJson3.status,
      oversized2_2MB: oversized.status,
    };

    // 5. CSRF / Origin / Cookie / Security Headers Audit
    const evilOriginRes = await fetch(`${BASE}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://evil.example" },
      body: JSON.stringify({ email, password }),
    });
    const cookieFlags = {
      httpOnly: /httponly/i.test(rawSetCookie),
      sameSite: (rawSetCookie.match(/samesite=([^;]+)/i) || [])[1] || "missing",
      secure: /;\s*secure/i.test(rawSetCookie),
    };
    const headerTargets = ["/", "/api/death-vault", "/api/profile", "/api/settings"];
    const headerMatrix = {};
    for (const t of headerTargets) {
      const r = await fetch(`${BASE}${t}`, { headers: { cookie } });
      headerMatrix[t] = {
        "cache-control": r.headers.get("cache-control") || "MISSING",
        "x-content-type-options": r.headers.get("x-content-type-options") || "MISSING",
        "x-frame-options": r.headers.get("x-frame-options") || "MISSING",
        "content-security-policy": r.headers.get("content-security-policy") ? "PRESENT" : "MISSING",
        "referrer-policy": r.headers.get("referrer-policy") || "MISSING",
        "strict-transport-security": r.headers.get("strict-transport-security") ? "PRESENT" : "MISSING",
      };
    }
    report.csrfAndHeaders = {
      evilOriginLoginStatus: evilOriginRes.status,
      evilOriginBlocked: evilOriginRes.status >= 400,
      cookieFlags,
      headerMatrix,
    };

    console.log(JSON.stringify({ suite: "security-fuzz", report }, null, 2));
  } finally {
    child.kill();
    await db.$disconnect();
  }
})().catch((e) => { console.error(e); process.exit(1); });
