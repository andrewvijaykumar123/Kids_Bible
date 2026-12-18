import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { seedProfile } from "./helpers";

test.describe("progress, quiz, memory and themes", () => {
  test("quiz can be completed and progress is saved locally", async ({ page }) => {
    await seedProfile(page, { ageId: "9-12" });
    await page.goto("/quiz");
    await page.getByRole("button", { name: /start the quiz/i }).click();

    for (let round = 0; round < 6; round += 1) {
      const options = page.locator(".quiz-option");
      await expect(options.first()).toBeVisible();
      for (let i = 0; i < 3; i += 1) {
        if (await page.locator(".quiz-explain").isVisible()) break;
        await options.nth(i).click();
      }
      await expect(page.locator(".quiz-explain")).toBeVisible();
      await page.getByRole("button", { name: /next question|see my stars/i }).click();
    }

    await expect(page.getByRole("img", { name: /of 3 stars/ })).toBeVisible();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("kids-bible:quiz:v1") ?? "{}"));
    expect(saved["9-12"].sessions).toBe(1);
    const profile = await page.evaluate(() => JSON.parse(localStorage.getItem("kids-bible:profile:v1") ?? "{}"));
    expect(profile.streak.current).toBe(1);
  });

  test("a memory verse can be practised and is scheduled for later", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/memory");
    await page.getByRole("button", { name: /i read it/i }).click();
    await expect(page.locator(".memory-result")).toBeVisible();
    const profile = await page.evaluate(() => JSON.parse(localStorage.getItem("kids-bible:profile:v1") ?? "{}"));
    const cards = Object.values(profile.memory) as { box: number }[];
    expect(cards).toHaveLength(1);
    expect(cards[0].box).toBe(1);
  });

  test("bedtime routine walks to lights-out and switches to the bedtime theme", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/bedtime");
    await expect(page.getByRole("heading", { name: /let's slow down/i })).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: /bedtime prayer/i })).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Goodnight" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "bedtime");
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  });

  for (const theme of ["day", "night", "bedtime"] as const) {
    test(`${theme} theme is applied and new pages stay accessible`, async ({ page }) => {
      await seedProfile(page, { theme } as never);
      for (const path of ["/quiz", "/memory"]) {
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
        const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        expect(serious, `${theme} ${path}`).toEqual([]);
      }
    });
  }
});
