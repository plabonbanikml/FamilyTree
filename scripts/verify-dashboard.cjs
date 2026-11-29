const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const messages = { en: require("../messages/en.json"), bn: require("../messages/bn.json") };
const baseUrl = process.env.PREVIEW_URL || "http://localhost:3000";

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const result = { routes: [], checks: [], viewports: [], errors: [] };
  page.on("pageerror", (error) => result.errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") result.errors.push(message.text()); });

  try {
    for (const locale of ["en", "bn"]) {
      const prefix = locale === "bn" ? "/bn" : "";
      for (const route of ["/dashboard", "/notifications", "/family-care"]) {
        const response = await page.goto(baseUrl + prefix + route);
        assert.equal(response.status(), 200, prefix + route);
        assert.equal(await page.locator("html").getAttribute("lang"), locale);
        result.routes.push(prefix + route);
      }
    }

    await page.context().clearCookies();
    await page.goto(baseUrl + "/demo");
    await page.waitForURL(baseUrl + "/dashboard");
    await page.getByRole("heading", { level: 1, name: messages.en.Dashboard.title }).waitFor();
    result.checks.push("Development demo redirects to dashboard");
    await page.getByRole("link", { name: "2 unread messages" }).waitFor();

    const collapse = page.getByRole("button", { name: messages.en.Shell.collapse }).first();
    await collapse.click();
    await page.getByRole("button", { name: messages.en.Shell.expand }).first().waitFor();
    await page.getByRole("link", { name: messages.en.AppNav.familyTree }).first().waitFor();
    await page.getByRole("button", { name: messages.en.Shell.expand }).first().click();
    assert.equal(await page.getByRole("link", { name: messages.en.AppNav.home, exact: true }).first().getAttribute("aria-current"), "page");
    result.checks.push("Categorized sidebar, collapse/expand, active navigation");

    await page.getByRole("button", { name: messages.en.Shell.search }).click();
    await page.getByRole("dialog", { name: messages.en.Shell.search }).waitFor();
    await page.locator("#global-search").fill("Family Care");
    await page.getByRole("dialog", { name: messages.en.Shell.search }).getByRole("link", { name: messages.en.AppNav.familyCare }).click();
    await page.waitForURL(baseUrl + "/family-care");
    await page.getByText(messages.en.Placeholder.description).waitFor();
    result.checks.push("Global page search opens planned module preview");

    await page.getByRole("button", { name: /unread notifications/i }).click();
    const panel = page.getByRole("dialog", { name: messages.en.Notifications.title });
    await panel.waitFor();
    await panel.getByRole("button", { name: messages.en.Notifications.needsAction }).click();
    assert.equal(await panel.getByText(messages.en.Notifications.items.social.title).count(), 0);
    await panel.getByRole("button", { name: messages.en.Notifications.all, exact: true }).click();
    await panel.getByRole("button", { name: messages.en.Notifications.markRead }).first().click();
    await panel.getByRole("button", { name: messages.en.Notifications.needsAction }).click();
    assert(await panel.getByText(messages.en.Notifications.items.emergency.title).count() > 0);
    await panel.getByRole("button", { name: messages.en.Notifications.markAll }).click();
    assert.equal(await page.locator('button[aria-label="0 unread notifications"]').count(), 1);
    await panel.getByRole("button", { name: messages.en.Notifications.unread, exact: true }).click();
    await panel.getByText(messages.en.Notifications.noResults).waitFor();
    await panel.getByRole("link", { name: messages.en.Notifications.viewAll }).click();
    await page.waitForURL(baseUrl + "/notifications");
    await page.getByText(messages.en.Notifications.unreadCount.replace("{count}", "0")).waitFor();
    result.checks.push("Notification filters, read state, pending actions, and shared history state");

    await page.getByRole("button", { name: messages.en.Shell.profileMenu }).click();
    const profile = page.getByRole("menu");
    await profile.getByText("FT-DEMO-001").waitFor();
    await profile.getByRole("menuitem", { name: messages.en.Shell.myProfile }).waitFor();
    result.checks.push("Profile menu shows demo identity and account destinations");
    await page.keyboard.press("Escape");

    for (const locale of ["en", "bn"]) {
      const prefix = locale === "bn" ? "/bn" : "";
      for (const width of [320, 375, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(baseUrl + prefix + "/dashboard");
        const size = await page.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
        assert(size.scroll <= size.client + 1, `${locale} ${width} overflow: ${JSON.stringify(size)}`);
        result.viewports.push({ locale, width, ...size });
        if (width === 375) {
          await page.getByRole("navigation", { name: messages[locale].Shell.mobileNav }).waitFor();
          await page.getByRole("button", { name: messages[locale].Shell.search }).waitFor();
          await page.getByRole("button", { name: messages[locale].Shell.profileMenu }).waitFor();
          await page.getByRole("button", { name: messages[locale].Shell.more, exact: true }).click();
          await page.getByRole("menuitem", { name: messages[locale].AppNav.events }).waitFor();
          await page.keyboard.press("Escape");
        }
      }
    }
    result.checks.push("English/Bengali mobile navigation and responsive widths");

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.context().clearCookies();
    await page.goto(baseUrl + "/dashboard");
    await page.getByRole("button", { name: messages.en.Shell.profileMenu }).click();
    await page.getByRole("menuitem", { name: messages.en.Theme.appearance }).hover();
    await page.getByRole("menuitemradio", { name: messages.en.Theme.dark }).focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.documentElement.classList.contains("dark"));
    await page.reload();
    assert(await page.locator("html").evaluate((el) => el.classList.contains("dark")));
    result.checks.push("Dark theme through profile menu persists");

    await page.goto(baseUrl + "/dashboard?view=day#main-content");
    await page.getByRole("button", { name: messages.en.Shell.profileMenu }).click();
    await page.getByRole("menuitem", { name: messages.en.Language.label }).hover();
    await page.getByRole("menuitemradio").last().focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(baseUrl + "/bn/dashboard?view=day#main-content");
    assert.equal(await page.locator("html").getAttribute("lang"), "bn");
    assert(await page.locator("html").evaluate((el) => el.classList.contains("dark")));
    result.checks.push("Profile language menu preserves route, query, anchor, and theme");

    assert.deepEqual(result.errors, []);
    result.passed = true;
  } finally {
    await browser.close();
  }
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => { console.error(error); process.exitCode = 1; });




