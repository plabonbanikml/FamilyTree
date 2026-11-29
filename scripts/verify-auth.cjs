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
  const result = { routes: [], checks: [], viewports: [], errors: [] };
  page.on("pageerror", (error) => result.errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") result.errors.push(message.text()); });

  try {
    for (const locale of ["en", "bn"]) {
      const prefix = locale === "bn" ? "/bn" : "";
      const auth = messages[locale].Auth;
      for (const [route, title] of [
        ["/login", auth.login.title],
        ["/register", auth.register.title],
        ["/verify-email", auth.verify.title],
        ["/forgot-password", auth.forgot.title],
        ["/reset-password", auth.reset.title],
      ]) {
        const response = await page.goto(baseUrl + prefix + route);
        assert.equal(response.status(), 200, prefix + route);
        await page.getByRole("heading", { level: 1, name: title }).waitFor();
        assert.equal(await page.locator("html").getAttribute("lang"), locale);
        result.routes.push(prefix + route);
      }
    }

    await page.context().clearCookies();

    await page.goto(baseUrl + "/login");
    await page.getByRole("button", { name: messages.en.Auth.login.submit, exact: true }).click();
    assert.equal(await page.locator("#email").getAttribute("aria-invalid"), "true");
    assert.equal(await page.locator("#password").getAttribute("aria-invalid"), "true");
    await page.locator("#email").fill("demo@example.com");
    await page.locator("#password").fill("password123");
    await page.getByRole("button", { name: messages.en.Auth.common.showPassword }).click();
    assert.equal(await page.locator("#password").getAttribute("type"), "text");
    await page.getByRole("button", { name: messages.en.Auth.login.submit, exact: true }).click();
    await page.getByText(messages.en.Auth.login.successTitle).waitFor();
    result.checks.push("Login validation, password visibility, and successful mock sign-in");

    await page.goto(baseUrl + "/login");
    await page.locator("#email").fill("wrong@example.com");
    await page.locator("#password").fill("password123");
    await page.getByRole("button", { name: messages.en.Auth.login.submit, exact: true }).click();
    await page.getByText(messages.en.Auth.login.invalid).waitFor();
    result.checks.push("Unsuccessful mock sign-in");

    await page.goto(baseUrl + "/register");
    await page.getByRole("button", { name: messages.en.Auth.register.submit }).click();
    assert.equal(await page.locator("#firstName").getAttribute("aria-invalid"), "true");
    assert.equal(await page.locator("#terms").getAttribute("aria-invalid"), "true");
    await page.locator("#firstName").fill("Sample");
    await page.locator("#lastName").fill("Person");
    await page.locator("#email").fill("sample@example.com");
    await page.locator("#dateOfBirth").fill("2099-01-01");
    await page.locator("#password").fill("longpassword123!");
    await page.locator("#confirmPassword").fill("different123!");
    await page.getByRole("button", { name: messages.en.Auth.register.submit }).click();
    await page.getByText(messages.en.Auth.register.futureDate).waitFor();
    await page.getByText(messages.en.Auth.common.passwordMismatch).waitFor();
    await page.locator("#dateOfBirth").fill("1998-05-12");
    await page.locator("#confirmPassword").fill("longpassword123!");
    await page.locator("#terms").click();
    await page.getByRole("button", { name: messages.en.Auth.register.submit }).click();
    await page.waitForURL(baseUrl + "/verify-email");
    await page.getByText("s***@example.com", { exact: false }).waitFor();
    result.checks.push("Registration validation, agreement, and masked-email verification handoff");

    await page.getByRole("button", { name: messages.en.Auth.verify.submit }).click();
    await page.getByText(messages.en.Auth.verify.codeError).waitFor();
    await page.locator("#otp-0").fill("000000");
    await page.getByRole("button", { name: messages.en.Auth.verify.submit }).click();
    await page.getByText(messages.en.Auth.verify.invalidCode).waitFor();
    await page.locator("#otp-0").focus();
    await page.evaluate(() => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text", "123456");
      document.getElementById("otp-0").dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData }));
    });
    assert.equal(await page.locator("#otp-5").inputValue(), "6");
    await page.locator("#otp-5").press("ArrowLeft");
    assert.equal(await page.evaluate(() => document.activeElement.id), "otp-4");
    await page.getByRole("button", { name: messages.en.Auth.verify.submit }).click();
    await page.getByText(messages.en.Auth.verify.successTitle).waitFor();
    result.checks.push("OTP validation, multi-digit input, unsuccessful and successful verification");

    await page.goto(baseUrl + "/forgot-password");
    await page.getByRole("button", { name: messages.en.Auth.forgot.submit }).click();
    assert.equal(await page.locator("#email").getAttribute("aria-invalid"), "true");
    await page.locator("#email").fill("unknown@example.com");
    await page.getByRole("button", { name: messages.en.Auth.forgot.submit }).click();
    await page.getByText(messages.en.Auth.forgot.confirmation).waitFor();
    await page.getByRole("link", { name: messages.en.Auth.forgot.tryReset }).click();
    await page.waitForURL(baseUrl + "/reset-password");
    await page.locator("#password").fill("newpassword123!");
    await page.locator("#confirmPassword").fill("newpassword123!");
    await page.getByRole("button", { name: messages.en.Auth.reset.submit }).click();
    await page.getByText(messages.en.Auth.reset.successTitle).waitFor();
    await page.goto(baseUrl + "/reset-password?state=expired");
    await page.getByText(messages.en.Auth.reset.invalidTitle).first().waitFor();
    result.checks.push("Generic recovery confirmation, reset success, and expired recovery state");

    await page.goto(baseUrl + "/login");
    await page.getByRole("link", { name: messages.en.Auth.login.demoButton }).last().click();
    await page.waitForURL(baseUrl + "/dashboard");
    await page.getByRole("heading", { level: 1, name: messages.en.Dashboard.title }).waitFor();
    result.checks.push("Development-only demo entry and fictional user");

    await page.goto(baseUrl + "/bn/login");
    await page.getByRole("button", { name: messages.bn.Auth.login.submit, exact: true }).click();
    await page.getByText(messages.bn.Auth.common.required).first().waitFor();
    await page.goto(baseUrl + "/bn/verify-email");
    await page.locator("#otp-0").fill("১২৩৪৫৬");
    assert.equal(await page.locator("#otp-5").inputValue(), "6");
    await page.getByRole("button", { name: messages.bn.Auth.verify.submit }).click();
    await page.getByText(messages.bn.Auth.verify.successTitle).waitFor();
    result.checks.push("Bengali validation feedback and Bengali-digit OTP input");

    for (const locale of ["en", "bn"]) {
      const prefix = locale === "bn" ? "/bn" : "";
      for (const theme of ["light", "dark"]) {
        await page.context().clearCookies();
        await page.goto(baseUrl + prefix + "/register");
        assert.equal(await page.locator("html").getAttribute("lang"), locale);
        await page.evaluate((mode) => localStorage.setItem("familytree-theme", mode), theme);
        await page.reload();
        assert.equal(await page.locator("html").evaluate((element) => element.classList.contains("dark")), theme === "dark");
        for (const width of [320, 375, 768, 1024, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          const sizes = await page.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
          assert(sizes.scroll <= sizes.client + 1, `${locale} ${theme} ${width} overflow: ${JSON.stringify(sizes)}`);
          result.viewports.push({ locale, theme, width });
        }
      }
    }
    result.checks.push("English/Bengali, light/dark, and five viewport widths without horizontal overflow");
    assert.deepEqual(result.errors, []);
    result.passed = true;
  } finally {
    await browser.close();
  }
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
