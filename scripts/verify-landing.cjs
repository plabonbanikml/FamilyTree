const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");

const baseUrl = process.env.PREVIEW_URL || "http://localhost:3000";
const output = path.join(process.cwd(), ".next", "landing-qa");
fs.mkdirSync(output, { recursive: true });

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const result = { routes: [], viewports: [], checks: [], errors };

  try {
    for (const route of ["/", "/login", "/register", "/design-system"]) {
      const response = await page.goto(baseUrl + route);
      assert.equal(response.status(), 200, route);
      result.routes.push({ route, status: response.status() });
    }

    await page.goto(baseUrl);
    await page.getByRole("heading", { level: 1, name: /Every family has a story/ }).waitFor();
    assert.equal(await page.locator("figure").count(), 1);
    assert.equal(await page.locator("figure [data-slot='avatar']").count(), 15);
    assert.equal(await page.locator("#features h3").count(), 7);
    assert.equal(await page.locator("#how-it-works li").count(), 3);
    result.checks.push("Hero, fictional three-generation tree, seven planned features, three steps");

    for (const theme of ["Light", "Dark"]) {
      await page.getByRole("button", { name: /^Appearance:/ }).first().click();
      await page.getByRole("menuitemradio", { name: theme }).click();
      await page.waitForFunction(
        (dark) => document.documentElement.classList.contains("dark") === dark,
        theme === "Dark",
      );
      for (const width of [320, 375, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const dimensions = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
        }));
        assert(dimensions.scroll <= dimensions.client + 1, `${theme} ${width}: ${JSON.stringify(dimensions)}`);
        result.viewports.push({ theme, width, ...dimensions });
        if (width === 375 || width === 1440) {
          await page.screenshot({
            path: path.join(output, `${theme.toLowerCase()}-${width}.png`),
            fullPage: true,
          });
        }
      }
    }
    result.checks.push("Light/dark rendering and no horizontal overflow at five viewport widths");

    await page.setViewportSize({ width: 375, height: 900 });
    const menuButton = page.getByRole("button", { name: "Open public navigation" });
    await menuButton.click();
    const menu = page.getByRole("dialog", { name: "FamilyTree navigation" });
    await menu.waitFor();
    await menu.getByRole("link", { name: "Features" }).click();
    await page.waitForURL(baseUrl + "/#features");
    assert.equal(await menu.count(), 0);
    await menuButton.click();
    await menu.getByRole("link", { name: "How It Works" }).click();
    await page.waitForURL(baseUrl + "/#how-it-works");
    await menuButton.click();
    await menu.getByRole("link", { name: "Privacy" }).click();
    await page.waitForURL(baseUrl + "/#privacy");
    result.checks.push("Mobile menu opens, section anchors navigate, and the sheet closes");

    await page.getByRole("link", { name: "Get Started" }).first().click();
    await page.waitForURL(baseUrl + "/register");
    await page.getByRole("heading", { name: "Begin your family story" }).waitFor();
    await page.getByRole("link", { name: "FamilyTree home" }).click();
    await page.waitForURL(baseUrl + "/");
    await menuButton.click();
    await menu.getByRole("link", { name: "Login" }).click();
    await page.waitForURL(baseUrl + "/login");
    await page.getByRole("heading", { name: "Welcome back" }).waitFor();
    result.checks.push("Get Started/Register and Login forms navigate correctly");

    await page.goto(baseUrl + "/design-system");
    await page.getByRole("heading", { name: "Modern Heirloom", exact: true }).waitFor();
    await page.getByRole("button", { name: "Open sample dialog" }).click();
    await page.getByRole("dialog", { name: "A memory worth keeping" }).waitFor();
    await page.keyboard.press("Escape");
    result.checks.push("Existing design-system route and dialog still work");

    assert.deepEqual(errors, []);
    result.passed = true;
  } finally {
    fs.writeFileSync(path.join(output, "results.json"), JSON.stringify(result, null, 2));
    await browser.close();
  }
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
