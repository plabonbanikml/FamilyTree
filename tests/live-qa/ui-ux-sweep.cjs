const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");

const BASE = process.env.PREVIEW_URL || "http://localhost:3000";
const EMAIL = process.env.QA_EMAIL || "plabon@familytree.local";
const PASSWORD = process.env.QA_PASSWORD || "Family@2026";

const APP_ROUTES = [
  "/dashboard",
  "/family-tree",
  "/social-feed",
  "/friends",
  "/messages",
  "/rooms",
  "/groups",
  "/events",
  "/family-care",
  "/emergency",
  "/emergency-bridge",
  "/death-vault",
  "/beneficiary-access",
  "/memorial",
  "/notifications",
  "/profile",
  "/settings",
  "/privacy-security",
];

async function signInCookie() {
  const res = await fetch(`${BASE}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: BASE },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  if (!res.ok) {
    throw new Error(`Sign-in failed (${res.status}): ${await res.text()}`);
  }
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) throw new Error("No session cookie returned from sign-in");
  const pair = setCookie.split(";")[0];
  const sep = pair.indexOf("=");
  return { name: pair.slice(0, sep), value: pair.slice(sep + 1) };
}

function isKnownErrorText(text) {
  return (
    /MISSING_MESSAGE/.test(text) ||
    /ENVIRONMENT_FALLBACK/.test(text) ||
    /INVALID_MESSAGE/.test(text)
  );
}

async function runSweep() {
  const cookie = await signInCookie();
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });

  const failures = [];
  const summary = {
    totalChecks: 0,
    passedChecks: 0,
    routes: [],
  };

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addCookies([{ name: cookie.name, value: cookie.value, url: BASE }]);

    const page = await context.newPage();
    let activePageErrors = [];
    let activeConsoleErrors = [];
    let activeApiErrors = [];

    page.on("pageerror", (err) => activePageErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        // Ignore harmless favicon/external font abort noise if any, record everything else
        activeConsoleErrors.push(text);
      }
    });
    page.on("response", (res) => {
      const url = res.url();
      if (url.startsWith(`${BASE}/api/`) && res.status() >= 400) {
        activeApiErrors.push(`${res.status()} ${url.replace(BASE, "")}`);
      }
    });

    // Sweep 1: EN Desktop (1440x900) & Mobile (375x844), BN Desktop (1440x900) & Mobile (375x844)
    const matrix = [
      { locale: "en", prefix: "", width: 1440, height: 900, theme: "light" },
      { locale: "en", prefix: "", width: 375, height: 844, theme: "dark" },
      { locale: "bn", prefix: "/bn", width: 1440, height: 900, theme: "light" },
      { locale: "bn", prefix: "/bn", width: 375, height: 844, theme: "dark" },
    ];

    for (const cfg of matrix) {
      await page.setViewportSize({ width: cfg.width, height: cfg.height });
      await context.addCookies([{ name: "NEXT_LOCALE", value: cfg.locale, url: BASE }]);

      for (const route of APP_ROUTES) {
        activePageErrors = [];
        activeConsoleErrors = [];
        activeApiErrors = [];
        summary.totalChecks += 1;

        const fullUrl = `${BASE}${cfg.prefix}${route}`;
        let routeFailures = [];

        try {
          const response = await page.goto(fullUrl, { waitUntil: "networkidle", timeout: 25000 }).catch(() =>
            page.goto(fullUrl, { waitUntil: "load", timeout: 25000 }),
          );
          await page.evaluate((theme) => {
            localStorage.setItem("familytree-theme", theme);
            if (theme === "dark") document.documentElement.classList.add("dark");
            else document.documentElement.classList.remove("dark");
          }, cfg.theme);
          // Give client fetches a brief moment to settle
          await page.waitForTimeout(350);

          const status = response ? response.status() : 0;
          if (status !== 200) routeFailures.push(`HTTP ${status}`);

          const info = await page.evaluate(() => {
            const lang = document.documentElement.getAttribute("lang") || "";
            const scrollW = document.documentElement.scrollWidth;
            const clientW = document.documentElement.clientWidth;
            const main = document.querySelector("main");
            const mainText = (main ? main.innerText : document.body.innerText || "").trim();
            return {
              lang,
              scrollW,
              clientW,
              mainLen: mainText.length,
              sample: mainText.slice(0, 1200),
            };
          });

          if (info.lang !== cfg.locale) routeFailures.push(`lang=${info.lang} expected ${cfg.locale}`);
          if (info.scrollW > info.clientW + 2) {
            routeFailures.push(`horizontal overflow ${info.scrollW}>${info.clientW}`);
          }
          if (info.mainLen < 20) routeFailures.push(`main content too short (${info.mainLen})`);
          if (isKnownErrorText(info.sample)) routeFailures.push("untranslated next-intl error text found");
          if (activePageErrors.length) routeFailures.push(`pageerror: ${activePageErrors.join(" | ")}`);
          if (activeConsoleErrors.length) routeFailures.push(`console.error: ${activeConsoleErrors.join(" | ")}`);
          if (activeApiErrors.length) routeFailures.push(`api>=400: ${activeApiErrors.join(" | ")}`);
        } catch (err) {
          routeFailures.push(`exception: ${err.message}`);
        }

        if (routeFailures.length === 0) {
          summary.passedChecks += 1;
        } else {
          failures.push({
            route: `${cfg.prefix}${route}`,
            viewport: `${cfg.width}x${cfg.height}`,
            theme: cfg.theme,
            locale: cfg.locale,
            issues: routeFailures,
          });
        }
        summary.routes.push({
          route: `${cfg.prefix}${route}`,
          locale: cfg.locale,
          viewport: `${cfg.width}x${cfg.height}`,
          theme: cfg.theme,
          ok: routeFailures.length === 0,
        });
      }
    }
  } finally {
    await browser.close();
  }

  const outDir = path.join(process.cwd(), ".next", "live-ui-ux-qa");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "results.json"), JSON.stringify({ summary, failures }, null, 2));

  console.log(`UI/UX SWEEP: ${summary.passedChecks}/${summary.totalChecks} passed`);
  if (failures.length) {
    console.log("FAILURES:");
    for (const f of failures) {
      console.log(`  - [${f.locale} ${f.viewport} ${f.theme}] ${f.route}: ${f.issues.join("; ")}`);
    }
    process.exitCode = 1;
  }
}

runSweep().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
