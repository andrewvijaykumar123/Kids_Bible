import { expect, test } from "@playwright/test";
import { auditPage } from "./device-audit";
import { expectNoHorizontalOverflow, seedProfile } from "./helpers";

// Runs in Safari's and Firefox's engines as well as Chromium: see the projects in playwright.config.ts.
const ROUTES = ["/", "/welcome", "/home", "/stories", "/stories/the-good-shepherd", "/bible/genesis", "/companion", "/my-bible", "/parent", "/games", "/games/match", "/quiz", "/journal", "/cards", "/bedtime"];

test("every main page works in this browser", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => {
    // Safari reports link previews cancelled by moving to the next page.
    if (!/_rsc=|access control checks/u.test(error.message)) errors.push(error.message);
  });
  await seedProfile(page);
  const problems: string[] = [];
  for (const route of ROUTES) {
    await page.goto(route);
    await expect(page.locator("h1").first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
    for (const issue of await auditPage(page, Boolean(testInfo.project.use.hasTouch))) problems.push(`${route}: ${issue}`);
  }
  expect(problems).toEqual([]);
  expect(errors).toEqual([]);
});

test("a child can play the quiz and keep the result in this browser", async ({ page }) => {
  await seedProfile(page);
  await page.goto("/quiz");
  await page.getByRole("button", { name: /start the quiz/i }).click();
  for (let round = 0; round < 6; round += 1) {
    for (let i = 0; i < 3 && !(await page.locator(".quiz-explain").isVisible()); i += 1) {
      const option = page.locator(".quiz-option").nth(i);
      if (await option.isEnabled()) await option.click();
    }
    await page.getByRole("button", { name: /next question|see my stars/i }).click();
  }
  await expect(page.getByRole("img", { name: /of 3 stars/ })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("kids-bible:profile:v1") ?? "{}").games.quiz.plays)).toBe(1);
});
