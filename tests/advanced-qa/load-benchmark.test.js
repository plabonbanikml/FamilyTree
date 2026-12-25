const BASE = process.env.PREVIEW_URL || "http://localhost:3000";
const EMAIL = process.env.QA_EMAIL || "plabon@familytree.local";
const PASSWORD = process.env.QA_PASSWORD || "Family@2026";
const CONCURRENCY = 15;
const ROUNDS = 5;

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return Math.round(sorted[idx]);
}

async function getCookie() {
  const res = await fetch(`${BASE}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: BASE },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  if (!res.ok) throw new Error(`Sign-in failed: ${res.status}`);
  return res.headers.get("set-cookie").split(";")[0];
}

async function bench(label, url, headers = {}) {
  const times = [];
  let errors = 0;
  const statusCodes = {};
  const tStart = performance.now();
  for (let r = 0; r < ROUNDS; r++) {
    const batch = Array.from({ length: CONCURRENCY }, async () => {
      const s = performance.now();
      try {
        const res = await fetch(url, { headers, cache: "no-store" });
        await res.arrayBuffer();
        const ms = performance.now() - s;
        times.push(ms);
        statusCodes[res.status] = (statusCodes[res.status] || 0) + 1;
        if (res.status !== 200) errors++;
      } catch {
        times.push(performance.now() - s);
        statusCodes.ERR = (statusCodes.ERR || 0) + 1;
        errors++;
      }
    });
    await Promise.all(batch);
  }
  const totalSec = (performance.now() - tStart) / 1000;
  times.sort((a, b) => a - b);
  return {
    endpoint: label,
    requests: CONCURRENCY * ROUNDS,
    p50Ms: percentile(times, 50),
    p95Ms: percentile(times, 95),
    maxMs: Math.round(times[times.length - 1] || 0),
    rps: Number(((CONCURRENCY * ROUNDS) / totalSec).toFixed(1)),
    errorRatePct: Number(((errors / (CONCURRENCY * ROUNDS)) * 100).toFixed(1)),
    statusCodes,
    slow: percentile(times, 95) > 1000,
  };
}

(async () => {
  const cookie = await getCookie();
  const h = { cookie };
  const targets = [
    ["GET /api/dashboard/overview", `${BASE}/api/dashboard/overview`, h],
    ["GET /api/family-spaces", `${BASE}/api/family-spaces`, h],
    ["GET /api/social-feed", `${BASE}/api/social-feed`, h],
    ["GET /api/events", `${BASE}/api/events`, h],
    ["GET /api/family-care", `${BASE}/api/family-care`, h],
    ["GET /api/emergencies", `${BASE}/api/emergencies`, h],
    ["GET /api/notifications", `${BASE}/api/notifications`, h],
    ["GET /api/emergency-bridge", `${BASE}/api/emergency-bridge`, h],
    ["GET photo-id /health", "http://127.0.0.1:8091/health", {}],
  ];
  const results = [];
  for (const [label, url, hdrs] of targets) {
    // Warm up once
    await fetch(url, { headers: hdrs, cache: "no-store" }).then((r) => r.arrayBuffer()).catch(() => {});
    results.push(await bench(label, url, hdrs));
  }
  console.log(JSON.stringify({ concurrency: CONCURRENCY, rounds: ROUNDS, results }, null, 2));
})().catch((e) => { console.error(e); process.exit(1); });
