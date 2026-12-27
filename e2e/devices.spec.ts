import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { auditPage, DEVICES, TV_USER_AGENT_STRING } from "./device-audit";
import { seedProfile } from "./helpers";

const ROUTES = [
  "/", "/welcome", "/home", "/stories", "/stories/the-good-shepherd", "/bible", "/bible/genesis",
  "/companion", "/my-bible", "/parent", "/memory", "/games", "/games/match", "/games/who", "/games/order", "/games/missing", "/quiz", "/scramble", "/journey", "/plans", "/plans/life-of-jesus", "/journal", "/cards", "/bedtime", "/devotion", "/who", "/privacy",
];

// The matrix drives its own viewports, so it only needs to run once.
test.beforeEach(({ browserName }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium" || browserName !== "chromium", "device matrix runs once");
});

for (const device of DEVICES) {
  test.describe(device.name, () => {
    test.use({
      viewport: { width: device.width, height: device.height },
      hasTouch: device.touch,
      isMobile: device.touch && device.width < 900,
      userAgent: device.userAgent,
    });

    test(`every route is usable on ${device.name}`, async ({ page }) => {
      test.setTimeout(240_000);
      await seedProfile(page, { motion: "off" });
      const problems: string[] = [];
      for (const route of ROUTES) {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        for (const issue of await auditPage(page, device.touch)) problems.push(`${route}: ${issue}`);
      }
      expect(problems).toEqual([]);
    });

    test(`accessibility holds on ${device.name}`, async ({ page }) => {
      test.setTimeout(120_000);
      await seedProfile(page, { motion: "off" });
      const problems: string[] = [];
      for (const route of ["/", "/home", "/stories/the-good-shepherd", "/bible/genesis", "/parent"]) {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
        for (const v of results.violations.filter((x) => x.impact === "serious" || x.impact === "critical")) {
          problems.push(`${route}: ${v.id} (${v.nodes.length})`);
        }
      }
      expect(problems).toEqual([]);
    });
  });
}

test("a large tablet without a mouse is not mistaken for a TV", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1376, height: 1032 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await seedProfile(page);
  await page.goto("/home");
  await expect(page.locator(".seed-button")).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-tv", "true");
  await context.close();
});

test.describe("TV remote control", () => {
  test.use({ viewport: { width: 1920, height: 1080 }, userAgent: TV_USER_AGENT_STRING });

  for (const path of ["/stories", "/bible", "/bible/genesis", "/parent", "/my-bible", "/journal", "/cards"]) {
    test(`the remote can always leave a field on ${path}`, async ({ page }) => {
      await seedProfile(page, { motion: "off" });
      await page.goto(path);
      const fields = page.locator("#main-content").locator("select, input, textarea");
      await expect(fields.first()).toBeVisible();
      for (let i = 0; i < (await fields.count()); i += 1) {
        const field = fields.nth(i);
        if (!(await field.isVisible())) continue;
        const before = await field.inputValue();
        let left = false;
        for (const key of ["ArrowDown", "ArrowUp"]) {
          await field.focus();
          await page.keyboard.press(key);
          if (!(await field.evaluate((el) => el === document.activeElement))) left = true;
        }
        expect(left, `field ${i}`).toBe(true);
        expect(await field.inputValue(), "passing over a field must not change it").toBe(before);
      }
    });
  }

  test("focus stays by the game when an answer disappears", async ({ page }) => {
    await seedProfile(page, { motion: "off", ageId: "3-5" });
    await page.goto("/games/order");
    const options = page.locator(".quiz-option");
    await expect(options.first()).toBeVisible();
    for (let i = 0; i < 3 && (await options.count()) === 3; i += 1) {
      await options.nth(i).focus();
      await page.keyboard.press("Enter");
    }
    await page.keyboard.press("ArrowDown");
    await expect(page.locator(".quiz-page .quiz-option:focus, .quiz-page .button:focus")).toHaveCount(1);
  });

  test("arrow keys move focus with a large visible ring, and Back leaves a dialog", async ({ page }) => {
    await seedProfile(page, { motion: "off" });
    await page.goto("/home");
    await expect(page.locator("html")).toHaveAttribute("data-tv", "true");

    // data-tv is set before the page's scripts load, so press until the remote is being listened to.
    await expect(async () => {
      await page.keyboard.press("ArrowDown");
      const first = await page.evaluate(() => document.activeElement?.tagName ?? "");
      expect(["A", "BUTTON"]).toContain(first);
    }).toPass({ timeout: 10_000 });

    const before = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80));
    await page.keyboard.press("ArrowDown");
    const after = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80));
    expect(after).not.toBe(before);

    const ring = await page.evaluate(() => parseFloat(getComputedStyle(document.activeElement as Element).outlineWidth));
    expect(ring).toBeGreaterThanOrEqual(4);

    await page.keyboard.press("Control+k");
    await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible();
    await page.evaluate(() =>
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Unidentified", keyCode: 10009, bubbles: true })),
    );
    await expect(page.getByRole("dialog", { name: "Search" })).toBeHidden();
  });

  test("the quiz can be played with arrow keys and Enter only", async ({ page }) => {
    await seedProfile(page, { motion: "off" });
    await page.goto("/quiz");
    const start = page.getByRole("button", { name: /start the quiz/i });
    await start.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".quiz-option").first()).toBeVisible();
    await page.locator(".quiz-option").first().focus();
    await page.keyboard.press("ArrowDown");
    const moved = await page.evaluate(() => document.activeElement?.classList.contains("quiz-option"));
    expect(moved).toBe(true);
  });
});
