const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const messages = { en: require("../messages/en.json"), bn: require("../messages/bn.json") };

const baseUrl = process.env.PREVIEW_URL || "http://localhost:3000";

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 375, height: 900 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    for (const locale of ["en", "bn"]) {
      const prefix = locale === "bn" ? "/bn" : "";
      for (const [route, title] of [
        ["/login", messages[locale].Auth.login.title],
        ["/register", messages[locale].Auth.register.title],
        ["/verify-email", messages[locale].Auth.verify.title],
        ["/forgot-password", messages[locale].Auth.forgot.title],
        ["/reset-password", messages[locale].Auth.reset.title],
      ]) {
        const response = await page.goto(baseUrl + prefix + route);
        if (response) assert.equal(response.status(), 200, prefix + route);
        await page.getByRole("heading", { level: 1, name: title }).waitFor();
        assert.equal(await page.locator("html").getAttribute("lang"), locale);
      }
    }

    await page.context().clearCookies();
    await page.goto(baseUrl + "/login");
    await page.getByRole("button", { name: messages.en.Auth.login.submit, exact: true }).click();
    assert.equal(await page.locator("#email").getAttribute("aria-invalid"), "true");
    assert.equal(await page.locator("#password").getAttribute("aria-invalid"), "true");
    await page.locator("#email").fill("wrong@example.invalid");
    await page.locator("#password").fill("password123");
    await page.getByRole("button", { name: messages.en.Auth.login.submit, exact: true }).click();
    await page.getByText(messages.en.Auth.login.invalid).waitFor();

    await page.goto(baseUrl + "/register");
    await page.getByRole("button", { name: messages.en.Auth.register.submit }).click();
    assert.equal(await page.locator("#firstName").getAttribute("aria-invalid"), "true");
    assert.equal(await page.locator("#terms").getAttribute("aria-invalid"), "true");
    await page.locator("#dateOfBirth").fill("31");
    await page.locator("#birthMonth").fill("2");
    await page.locator("#birthYear").fill("2025");
    await page.getByText(messages.en.Auth.register.invalidDate).waitFor();

    await page.goto(baseUrl + "/verify-email");
    await page.locator("#otp-0").fill("123456");
    assert.equal(await page.locator("#otp-5").inputValue(), "6");
    await page.locator("#otp-5").press("ArrowLeft");
    assert.equal(await page.evaluate(() => document.activeElement.id), "otp-4");
    await page.getByRole("button", { name: messages.en.Auth.verify.submit }).click();
    assert.equal(await page.evaluate(() => document.activeElement.id), "verify-email");

    await page.goto(baseUrl + "/forgot-password");
    await page.getByRole("button", { name: messages.en.Auth.forgot.submit }).click();
    assert.equal(await page.locator("#email").getAttribute("aria-invalid"), "true");
    await page.goto(baseUrl + "/reset-password");
    await page.getByRole("button", { name: messages.en.Auth.reset.submit }).click();
    assert.equal(await page.evaluate(() => document.activeElement.id), "reset-email");

    for (const locale of ["en", "bn"]) {
      const prefix = locale === "bn" ? "/bn" : "";
      for (const theme of ["light", "dark"]) {
        for (const route of ["/login", "/register"]) {
          await page.context().clearCookies();
          await page.goto(baseUrl + prefix + route);
          await page.evaluate((mode) => localStorage.setItem("familytree-theme", mode), theme);
          await page.reload();
          assert.equal(await page.locator("html").evaluate((element) => element.classList.contains("dark")), theme === "dark");
          for (const width of [320, 375, 768, 1024, 1440]) {
            await page.setViewportSize({ width, height: 900 });
            const sizes = await page.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
            assert(sizes.scroll <= sizes.client + 1, `${locale} ${theme} ${route} ${width} overflow`);
          }
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log("Auth browser checks passed: en/bn routes, validation, keyboard input, light/dark, five viewports.");
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
