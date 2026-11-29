const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE || "playwright-core",
);

const baseURL = process.env.PREVIEW_URL || "http://localhost:3000";
const results = {
  url: baseURL,
  checks: [],
  viewportChecks: [],
  contrast: [],
  errors: [],
  failedResources: [],
};
const output = path.join(process.cwd(), ".next", "design-system-qa");
fs.mkdirSync(output, { recursive: true });

async function main() {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    colorScheme: "light",
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => results.errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") results.errors.push(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400)
      results.failedResources.push({
        url: response.url(),
        status: response.status(),
      });
  });
  try {
    assert.equal((await page.goto(baseURL + "/design-system")).status(), 200);
    await page
      .getByRole("heading", { name: "Modern Heirloom", exact: true })
      .waitFor();
    results.checks.push("Direct design-system preview route");
    await page
      .getByRole("button", { name: "Appearance: System" })
      .first()
      .waitFor();
    await page.waitForFunction(
      () =>
        !document.querySelector('[aria-label="Appearance: System"]').disabled,
    );

    async function theme(value) {
      await page
        .getByRole("button", { name: /^Appearance:/ })
        .first()
        .click();
      await page
        .getByRole("menuitemradio", { name: value, exact: true })
        .click();
      await page.waitForFunction(
        (expected) => localStorage.getItem("familytree-theme") === expected,
        value.toLowerCase(),
      );
    }

    await theme("Dark");
    await page.reload();
    await page.waitForFunction(() =>
      document.documentElement.classList.contains("dark"),
    );
    assert.equal(
      await page.evaluate(() => localStorage.getItem("familytree-theme")),
      "dark",
    );
    results.checks.push("Dark theme persists after reload");
    await theme("Light");
    assert.equal(
      await page.evaluate(() =>
        document.documentElement.classList.contains("dark"),
      ),
      false,
    );
    await theme("System");
    await page.emulateMedia({ colorScheme: "dark" });
    await page.waitForFunction(() =>
      document.documentElement.classList.contains("dark"),
    );
    await page.emulateMedia({ colorScheme: "light" });
    await page.waitForFunction(
      () => !document.documentElement.classList.contains("dark"),
    );
    results.checks.push("Light, Dark, System; live OS preference changes");

    const font = await page.evaluate(async () => {
      await document.fonts.load('16px "Noto Sans Bengali Variable"', "পরিবার");
      await document.fonts.ready;
      return {
        loaded: document.fonts.check(
          '16px "Noto Sans Bengali Variable"',
          "পরিবার",
        ),
        family: getComputedStyle(document.querySelector('[lang="bn"]'))
          .fontFamily,
        requests: performance
          .getEntriesByType("resource")
          .filter((entry) => entry.name.includes(".woff2"))
          .map((entry) => entry.name),
      };
    });
    assert(font.loaded && font.family.includes("Noto Sans Bengali"));
    assert(
      font.requests.length > 0 &&
        font.requests.every((url) => url.startsWith(baseURL)),
    );
    results.checks.push("Bengali webfont loaded from local bundled assets");
    results.font = font;
    const bengaliHeadingLeading = await page
      .locator('[lang="bn"] h3')
      .first()
      .evaluate((el) => {
        const style = getComputedStyle(el);
        return parseFloat(style.lineHeight) / parseFloat(style.fontSize);
      });
    assert(bengaliHeadingLeading >= 1.5);
    results.checks.push("Bengali headings retain at least 1.5 line height");

    for (const mode of ["Light", "Dark"]) {
      await theme(mode);
      for (const width of [320, 375, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.evaluate(() => window.scrollTo(0, 0));
        const size = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
        }));
        assert(
          size.scroll <= size.client + 1,
          `Overflow at ${width}px ${mode}: ${JSON.stringify(size)}`,
        );
        results.viewportChecks.push({
          theme: mode,
          width,
          ...size,
          passed: true,
        });
        if ([375, 1440].includes(width)) {
          await page.screenshot({
            path: path.join(output, `${mode.toLowerCase()}-${width}.png`),
            fullPage: true,
          });
          await page.screenshot({
            path: path.join(output, `${mode.toLowerCase()}-${width}-top.png`),
          });
        }
      }
      const contrast = await page.evaluate(() => {
        function rgb(token) {
          const node = document.createElement("span");
          node.style.color = `var(--${token})`;
          document.body.append(node);
          const value = getComputedStyle(node)
            .color.match(/[\d.]+/g)
            .slice(0, 3)
            .map(Number);
          node.remove();
          return value;
        }
        function luminance(color) {
          return color
            .map((v) => {
              v /= 255;
              return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
            })
            .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
        }
        const pairs = [
          ["foreground", "background", 4.5],
          ["foreground", "surface", 4.5],
          ["muted-foreground", "background", 4.5],
          ["muted-foreground", "surface", 4.5],
          ["primary-foreground", "primary", 4.5],
          ["primary-foreground", "primary-hover", 4.5],
          ["primary-foreground", "primary-active", 4.5],
          ["primary", "primary-soft", 4.5],
          ["accent-foreground", "accent", 4.5],
          ["brand-accent-foreground", "brand-accent-soft", 4.5],
          ["destructive-foreground", "destructive", 4.5],
          ["destructive-foreground", "destructive-hover", 4.5],
          ["input", "surface", 3],
          ["ring", "surface", 3],
          ["ring", "background", 3],
          ...[
            "success",
            "danger",
            "warning",
            "information",
            "emergency",
          ].flatMap((s) => [
            [s, s + "-soft", 4.5],
            [s + "-foreground", s, 4.5],
          ]),
        ];
        return pairs.map(([fg, bg, minimum]) => {
          const a = luminance(rgb(fg));
          const b = luminance(rgb(bg));
          const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          return {
            fg,
            bg,
            ratio: Number(ratio.toFixed(2)),
            minimum,
            passed: ratio >= minimum,
          };
        });
      });
      results.contrast.push({ theme: mode, pairs: contrast });
      assert(
        contrast.every((pair) => pair.passed),
        `Contrast failure: ${JSON.stringify(contrast.filter((pair) => !pair.passed))}`,
      );
    }
    await theme("Light");
    await page.setViewportSize({ width: 1440, height: 1000 });
    const headingStyle = await page
      .getByRole("heading", { name: "Buttons", exact: true })
      .evaluate((el) => ({
        color: getComputedStyle(el).color,
        size: getComputedStyle(el).fontSize,
      }));
    assert.equal(headingStyle.color, "rgb(38, 33, 42)");
    assert.equal(headingStyle.size, "18px");
    results.checks.push("Card headings use visible foreground and 18px type");

    await page
      .getByRole("button", { name: "Validate preview", exact: true })
      .click();
    assert.equal(
      await page.locator("#preview-name").getAttribute("aria-invalid"),
      "true",
    );
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      "preview-name",
    );
    await page.getByLabel("Display name").fill("Amina Rahman");
    await page.locator("#preview-email").fill("amina@example.com");
    await page
      .getByRole("button", { name: "Validate preview", exact: true })
      .click();
    await page
      .getByText("Valid preview. No data saved.", { exact: true })
      .waitFor();
    results.checks.push(
      "Form validation, error association, focus on invalid input, valid form feedback",
    );

    await page.getByLabel("Preferred language").click();
    await page.getByRole("option", { name: "বাংলা", exact: true }).click();
    assert(
      (await page.getByLabel("Preferred language").innerText()).includes(
        "বাংলা",
      ),
    );
    const checkbox = page.getByRole("checkbox", {
      name: "This is fictional preview data.",
    });
    await checkbox.uncheck();
    assert.equal(await checkbox.isChecked(), false);
    const radio = page.getByRole("radio", { name: "Only me", exact: true });
    await radio.check();
    assert.equal(await radio.isChecked(), true);
    const toggle = page.getByRole("switch", { name: "Preview reminders" });
    await toggle.click();
    assert.equal(await toggle.isChecked(), false);
    await page
      .getByRole("searchbox", { name: "Search fictional members" })
      .fill("missing");
    await page.getByRole("heading", { name: "No matching members" }).waitFor();
    await page
      .getByRole("button", { name: "Clear search fictional members" })
      .click();
    await page.getByRole("button", { name: "Show loading demo" }).click();
    assert.equal(
      await page.getByRole("button", { name: "Loading preview" }).isDisabled(),
      true,
    );
    await page.getByRole("button", { name: "Stop loading demo" }).click();
    await page.getByRole("button", { name: "Advance progress" }).click();
    assert.equal(
      await page.getByRole("progressbar").getAttribute("aria-valuenow"),
      "75",
    );
    await page.getByRole("button", { name: "Try again" }).click();
    await page.getByText("Recovery state preview", { exact: true }).waitFor();
    results.checks.push(
      "Select, checkbox, radio, switch, search empty/reset, loading, progress, error recovery",
    );

    const trigger = page.getByRole("button", {
      name: "Open sample dialog",
      exact: true,
    });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "A memory worth keeping" });
    await dialog.waitFor();
    assert(await dialog.evaluate((el) => el.contains(document.activeElement)));
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      assert(
        await dialog.evaluate((el) => el.contains(document.activeElement)),
      );
    }
    await page.keyboard.press("Escape");
    assert(await trigger.evaluate((el) => el === document.activeElement));
    await page.getByRole("button", { name: "Open confirmation" }).click();
    await page.getByRole("alertdialog").waitFor();
    assert.equal(
      await page.evaluate(() => document.activeElement.textContent),
      "Cancel",
    );
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.getByRole("button", { name: "Open sample sheet" }).click();
    await page.getByRole("dialog", { name: "Memory details" }).waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Open popover" }).click();
    await page.getByLabel("Sample note").fill("Fictional note");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Sample menu" }).click();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Success toast" }).click();
    await page.getByText("Preview saved", { exact: true }).waitFor();
    results.checks.push(
      "Dialog focus trap/return, alert-dialog cancel focus, sheet, popover, keyboard menu, toast",
    );

    await page.getByRole("tab", { name: "Public", exact: true }).click();
    await page.getByText("Public layout preview", { exact: true }).waitFor();
    await page
      .getByRole("tab", { name: "Authentication", exact: true })
      .click();
    await page
      .getByText("Authentication layout preview", { exact: true })
      .waitFor();
    await page.getByRole("tab", { name: "Application", exact: true }).click();
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await page.getByRole("button", { name: "Expand sidebar" }).waitFor();
    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await page.setViewportSize({ width: 768, height: 1000 });
    await page
      .getByRole("button", { name: "Open navigation", exact: true })
      .click();
    await page.getByRole("dialog", { name: "FamilyTree" }).waitFor();
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 375, height: 900 });
    await page.getByRole("button", { name: "More" }).click();
    await page.getByRole("menuitem", { name: "Events", exact: true }).waitFor();
    await page.keyboard.press("Escape");
    results.checks.push(
      "Public/auth/application layout tabs, sidebar collapse/expand, tablet drawer, mobile More menu",
    );

    await page.setViewportSize({ width: 320, height: 700 });
    for (const [button, role, name] of [
      ["Open sample dialog", "dialog", "A memory worth keeping"],
      ["Open confirmation", "alertdialog", "Remove this sample memory?"],
      ["Open sample sheet", "dialog", "Memory details"],
      ["Open popover", "dialog", "Sample context"],
    ]) {
      await page.getByRole("button", { name: button, exact: true }).click();
      const panel = page.getByRole(role, { name });
      await panel.waitFor();
      const bounds = await panel.boundingBox();
      assert(
        bounds.x >= -1 && bounds.x + bounds.width <= 321,
        button + " exceeds 320px viewport",
      );
      assert(bounds.height <= 700, button + " exceeds viewport height");
      await page.keyboard.press("Escape");
    }
    results.checks.push(
      "Dialog, confirmation, sheet, and popover fit a 320px viewport",
    );

    await page.setViewportSize({ width: 1440, height: 1000 });
    const hint = page.getByRole("button", { name: "About keyboard support" });
    await hint.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await page.getByRole("tooltip").waitFor();
    const focus = await hint.evaluate((el) => ({
      width: getComputedStyle(el).outlineWidth,
      style: getComputedStyle(el).outlineStyle,
    }));
    assert(parseFloat(focus.width) >= 2 && focus.style !== "none");
    await page.keyboard.press("Escape");
    results.checks.push("Keyboard tooltip and visible 2px focus outline");

    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      const fits = await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth + 1,
      );
      assert(
        fits,
        "Horizontal overflow at 200% root font scaling, width " + width,
      );
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "";
      });
    }
    results.checks.push(
      "200% root font scaling at 375px and 1440px without document overflow",
    );

    await page.emulateMedia({ reducedMotion: "reduce" });
    const duration = await page
      .locator(".app-sidebar")
      .evaluate((el) => getComputedStyle(el).transitionDuration);
    assert(duration.split(",").every((value) => parseFloat(value) <= 0.001));
    results.checks.push("Reduced-motion transition override");
    assert.deepEqual(results.errors, [], "Browser console/runtime errors");
    assert.deepEqual(
      results.failedResources,
      [],
      "Failed browser resource requests",
    );
    results.checks.push(
      "No console errors or hydration errors during tested flows",
    );
    results.passed = true;
  } finally {
    fs.writeFileSync(
      path.join(output, "results.json"),
      JSON.stringify(results, null, 2),
    );
    await browser.close();
  }
  console.log(JSON.stringify(results, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
