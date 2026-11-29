const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");

const baseUrl = process.env.PREVIEW_URL || "http://localhost:3000";
const output = path.join(process.cwd(), ".next", "localization-qa");
fs.mkdirSync(output, { recursive: true });

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const result = { routes: [], checks: [], viewports: [], errors: [] };
  page.on("pageerror", (error) => result.errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") result.errors.push(message.text());
  });

  try {
    for (const [route, expectedLanguage] of [
      ["/", "en"],
      ["/login", "en"],
      ["/register", "en"],
      ["/design-system", "en"],
      ["/bn", "bn"],
      ["/bn/login", "bn"],
      ["/bn/register", "bn"],
      ["/bn/design-system", "bn"],
    ]) {
      const isolatedPage = await browser.newPage();
      const response = await isolatedPage.goto(baseUrl + route);
      assert.equal(response.status(), 200, route);
      assert.equal(await isolatedPage.locator("html").getAttribute("lang"), expectedLanguage);
      result.routes.push({ route, language: expectedLanguage, status: response.status() });
      await isolatedPage.close();
    }

    await page.goto(baseUrl + "/?source=lab&source=family#features");
    await page.getByRole("button", { name: "Language: English" }).click();
    await page.getByRole("menuitemradio", { name: "বাংলা" }).click();
    await page.waitForURL(baseUrl + "/bn?source=lab&source=family#features");
    assert.equal(await page.locator("html").getAttribute("lang"), "bn");
    assert.equal(await page.evaluate(() => document.cookie.includes("NEXT_LOCALE=bn")), true);
    await page.reload();
    await page.getByRole("heading", { name: "কাছাকাছি থাকার আরও কিছু উপায়।" }).waitFor();
    result.checks.push("English to Bengali preserves duplicate query parameters and section anchor; cookie persists after reload");

    await page.getByRole("button", { name: "ভাষা: বাংলা" }).click();
    await page.getByRole("menuitemradio", { name: "English" }).click();
    await page.waitForURL(baseUrl + "/?source=lab&source=family#features");
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    assert.equal(await page.evaluate(() => document.cookie.includes("NEXT_LOCALE=en")), true);
    result.checks.push("Bengali to English restores unchanged unprefixed URL and updates cookie");

    await page.goto(baseUrl + "/bn/login?from=menu#main-content");
    await page.getByRole("heading", { name: "আবার স্বাগতম" }).waitFor();
    await page.getByRole("button", { name: "ভাষা: বাংলা" }).click();
    await page.getByRole("menuitemradio", { name: "English" }).click();
    await page.waitForURL(baseUrl + "/login?from=menu#main-content");
    await page.getByRole("heading", { name: "Welcome back" }).waitFor();
    result.checks.push("Account route, query, and anchor survive language switching");

    await page.goto(baseUrl + "/bn");
    await page.getByRole("heading", { name: /প্রতিটি পরিবারেরই একটি গল্প আছে/ }).waitFor();
    await page.getByRole("link", { name: "সুবিধাসমূহ" }).first().click();
    await page.waitForURL(baseUrl + "/bn#features");
    await page.getByRole("link", { name: "শুরু করুন" }).first().click();
    await page.waitForURL(baseUrl + "/bn/register");
    await page.getByRole("heading", { name: "পরিবারের গল্প শুরু করুন" }).waitFor();
    await page.getByRole("link", { name: "FamilyTree-এর মূল পাতা" }).click();
    await page.waitForURL(baseUrl + "/bn");
    result.checks.push("Bengali section navigation, CTA, registration form, and brand link");

    await page.getByRole("button", { name: "চেহারা: ডিভাইস অনুযায়ী" }).first().click();
    await page.getByRole("menuitemradio", { name: "গাঢ়" }).click();
    await page.waitForFunction(() => document.documentElement.classList.contains("dark"));
    await page.getByRole("button", { name: "ভাষা: বাংলা" }).click();
    await page.getByRole("menuitemradio", { name: "English" }).click();
    await page.waitForURL(baseUrl + "/");
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains("dark")), true);
    await page.reload();
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains("dark")), true);
    result.checks.push("Dark theme survives language switch and reload");

    for (const language of ["en", "bn"]) {
      await page.goto(baseUrl + (language === "bn" ? "/bn" : "/"));
      for (const width of [320, 375, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const dimensions = await page.evaluate(() => ({
          client: document.documentElement.clientWidth,
          scroll: document.documentElement.scrollWidth,
        }));
        assert(dimensions.scroll <= dimensions.client + 1, `${language} at ${width}px has horizontal overflow`);
        result.viewports.push({ language, width, ...dimensions });
        if (width === 375 || width === 1440) {
          await page.screenshot({ path: path.join(output, `${language}-${width}.png`), fullPage: true });
        }
      }
    }
    result.checks.push("Both languages fit at 320, 375, 768, 1024, and 1440px");

    await page.goto(baseUrl + "/bn");
    await page.evaluate(async () => {
      await document.fonts.load('16px "Noto Sans Bengali Variable"', "পরিবার");
      await document.fonts.ready;
    });
    assert.equal(await page.evaluate(() => document.fonts.check('16px "Noto Sans Bengali Variable"', "পরিবার")), true);
    assert((await page.locator("body").evaluate((element) => getComputedStyle(element).fontFamily)).includes("Noto Sans Bengali"));
    result.checks.push("Bengali document font loads and is applied");
    assert.deepEqual(result.errors, []);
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
