const { chromium } = require("playwright-core");

const BASE = process.env.PREVIEW_URL || "http://localhost:3000";
const EMAIL = process.env.QA_EMAIL || "plabon@familytree.local";
const PASSWORD = process.env.QA_PASSWORD || "Family@2026";

const PUBLIC_ROUTES = ["/", "/bn", "/login", "/register"];
const AUTH_ROUTES = [
  "/dashboard",
  "/family-tree",
  "/events",
  "/family-care",
  "/emergency-bridge",
  "/death-vault",
  "/memorial",
  "/settings",
  "/profile",
];

async function getCookie() {
  const res = await fetch(`${BASE}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: BASE },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  if (!res.ok) throw new Error(`Login failed: ${res.status}`);
  const pair = res.headers.get("set-cookie").split(";")[0];
  const sep = pair.indexOf("=");
  return { name: pair.slice(0, sep), value: pair.slice(sep + 1) };
}

async function auditPage(page, route, isPrivate) {
  await page.goto(`${BASE}${route}`, { waitUntil: "networkidle", timeout: 25000 }).catch(() =>
    page.goto(`${BASE}${route}`, { waitUntil: "load", timeout: 25000 })
  );
  await page.waitForTimeout(300);

  const report = await page.evaluate((priv) => {
    // 1. Duplicate IDs
    const idCounts = {};
    for (const el of document.querySelectorAll("[id]")) {
      const id = el.id;
      if (!id) continue;
      idCounts[id] = (idCounts[id] || 0) + 1;
    }
    const duplicateIds = Object.entries(idCounts).filter(([, c]) => c > 1).map(([id, c]) => `${id}(${c})`);

    // 2. Images missing alt
    const imgsMissingAlt = [...document.querySelectorAll("img")]
      .filter((img) => !img.hasAttribute("alt"))
      .map((img) => img.getAttribute("src") || "(no src)");

    // 3. Buttons & links without accessible name (only visible ones)
    const unnamedButtons = [];
    for (const el of document.querySelectorAll("button, a[href]")) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const ariaLabel = (el.getAttribute("aria-label") || "").trim();
      const ariaLabelledBy = el.getAttribute("aria-labelledby");
      let labelledText = "";
      if (ariaLabelledBy) {
        labelledText = ariaLabelledBy.split(/\s+/).map((id) => document.getElementById(id)?.innerText || "").join(" ").trim();
      }
      const title = (el.getAttribute("title") || "").trim();
      const text = (el.innerText || el.textContent || "").trim();
      const imgAlt = el.querySelector("img[alt]")?.getAttribute("alt")?.trim() || "";
      if (!ariaLabel && !labelledText && !title && !text && !imgAlt) {
        unnamedButtons.push({ tag: el.tagName, cls: String(el.className || "").slice(0, 60), href: el.getAttribute("href") || "" });
      }
    }

    // 4. Form inputs missing accessible label (ignore hidden/sr-only file inputs wrapped in labels)
    const unlabeledInputs = [];
    for (const el of document.querySelectorAll("input, select, textarea")) {
      if (el.type === "hidden") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const id = el.id;
      const hasForLabel = id ? Boolean(document.querySelector(`label[for="${CSS.escape(id)}"]`)) : false;
      const wrappedInLabel = Boolean(el.closest("label"));
      const aria = (el.getAttribute("aria-label") || "").trim() || (el.getAttribute("aria-labelledby") || "").trim();
      if (!hasForLabel && !wrappedInLabel && !aria) {
        unlabeledInputs.push({ tag: el.tagName, type: el.type || "", id, placeholder: el.getAttribute("placeholder") || "" });
      }
    }

    // 5. Headings
    const h1Count = document.querySelectorAll("h1").length;
    const emptyHeadings = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")]
      .filter((h) => !(h.innerText || "").trim() && h.getBoundingClientRect().width > 0)
      .length;

    // 6. SEO & Robots
    const title = (document.title || "").trim();
    const robots = document.querySelector('meta[name="robots"]')?.getAttribute("content") || "";
    const missingNoIndex = priv && !/noindex/i.test(robots);

    // 7. Internal hrefs
    const hrefs = [...new Set([...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href") || "").filter((h) => h.startsWith("/") && !h.startsWith("//")))];

    return {
      duplicateIds,
      imgsMissingAlt,
      unnamedButtons: unnamedButtons.slice(0, 10),
      unnamedButtonCount: unnamedButtons.length,
      unlabeledInputs: unlabeledInputs.slice(0, 10),
      unlabeledInputCount: unlabeledInputs.length,
      h1Count,
      emptyHeadings,
      title,
      robots,
      missingNoIndex,
      hrefs,
    };
  }, isPrivate);

  // 8. Keyboard Tab traversal test (press Tab 5 times, confirm focus moved off body)
  const visitedTags = new Set();
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Tab");
    const tag = await page.evaluate(() => `${document.activeElement?.tagName}:${document.activeElement?.id || document.activeElement?.getAttribute("href") || ""}`);
    visitedTags.add(tag);
  }
  report.tabDistinctTargets = visitedTags.size;
  return report;
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  const allHrefs = new Set();
  const routesReport = [];

  try {
    // Public routes (signed out)
    const pubCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pubPage = await pubCtx.newPage();
    for (const r of PUBLIC_ROUTES) {
      const rep = await auditPage(pubPage, r, false);
      rep.hrefs.forEach((h) => allHrefs.add(h));
      delete rep.hrefs;
      routesReport.push({ route: r, private: false, ...rep });
    }
    await pubCtx.close();

    // Auth routes (signed in)
    const cookie = await getCookie();
    const authCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await authCtx.addCookies([{ name: cookie.name, value: cookie.value, url: BASE }]);
    const authPage = await authCtx.newPage();
    for (const r of AUTH_ROUTES) {
      const rep = await auditPage(authPage, r, true);
      rep.hrefs.forEach((h) => allHrefs.add(h));
      delete rep.hrefs;
      routesReport.push({ route: r, private: true, ...rep });
    }

    // Check internal links for 404/500 (sample up to 40 unique internal links)
    const brokenLinks = [];
    for (const href of [...allHrefs].slice(0, 40)) {
      if (href.includes("#")) continue;
      const res = await fetch(`${BASE}${href}`, {
        headers: { cookie: `${cookie.name}=${cookie.value}` },
        redirect: "manual",
      }).catch(() => ({ status: 0 }));
      if (res.status >= 400 || res.status === 0) {
        brokenLinks.push({ href, status: res.status });
      }
    }
    await authCtx.close();

    console.log(JSON.stringify({ routesAudited: routesReport.length, checkedLinks: allHrefs.size, brokenLinks, routesReport }, null, 2));
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
