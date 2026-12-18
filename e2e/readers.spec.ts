import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { seedProfile } from "./helpers";

const serious = async (page: Page) => {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  return results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
};

const stored = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("kids-bible:profile:v1") ?? "{}"));

test.describe("readers, games and preferences", () => {
  test("two readers can share a device and keep separate profiles", async ({ page }) => {
    await seedProfile(page, { nickname: "Ada" });
    await page.goto("/who");
    await expect(page.getByRole("heading", { name: /who's reading/i })).toBeVisible();
    await page.getByRole("button", { name: /add a reader/i }).click();
    await page.getByLabel(/nickname/i).fill("Ben");
    await page.getByLabel(/age path/i).selectOption("6-8");
    await page.getByRole("button", { name: "Add reader", exact: true }).click();
    await page.waitForURL("**/home");
    expect((await stored(page)).nickname).toBe("Ben");
    expect((await stored(page)).ageId).toBe("6-8");

    await page.goto("/who");
    await page.getByRole("button", { name: /switch to ada/i }).click();
    await page.waitForURL("**/home");
    expect((await stored(page)).nickname).toBe("Ada");
    expect((await stored(page)).ageId).toBe("9-12");
  });

  test("verse scramble can be completed by tapping words", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/scramble");
    const tiles = page.locator(".scramble-tile");
    for (let guard = 0; guard < 400; guard += 1) {
      if (await page.getByText(/put the whole verse together/i).isVisible()) break;
      const before = await tiles.count();
      for (let i = 0; i < before; i += 1) {
        await tiles.nth(i).click();
        if ((await tiles.count()) < before) break;
      }
    }
    await expect(page.getByText(/put the whole verse together/i)).toBeVisible();
    expect((await stored(page)).streak.current).toBe(1);
  });

  test("story scenes let a child discover Bible context", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/stories/the-good-shepherd");
    const chip = page.locator(".discover-chip").first();
    await expect(chip).toBeVisible();
    await chip.click();
    await expect(page.locator(".discover-fact p")).toContainText(/\d/);
  });

  test("language, easy reading and high contrast apply to the page", async ({ page }) => {
    await seedProfile(page, { reading: "easy", contrast: "high", locale: "es", ageId: "3-5" } as never);
    await page.goto("/home");
    const html = page.locator("html");
    await expect(html).toHaveAttribute("lang", "es");
    await expect(html).toHaveAttribute("data-reading", "easy");
    await expect(html).toHaveAttribute("data-contrast", "high");
    await expect(html).toHaveAttribute("data-world", "3-5");
    await expect(page.getByRole("link", { name: "Hoy" }).first()).toBeVisible();
  });

  test("new pages are accessible, including high contrast and easy reading", async ({ page }) => {
    await seedProfile(page, { reading: "easy", contrast: "high" } as never);
    for (const path of ["/who", "/scramble", "/devotion", "/home"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(await serious(page), path).toEqual([]);
    }
  });

  test("devotion card shows every step", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/devotion");
    await expect(page.locator(".devotion-step")).toHaveCount(5);
    await expect(page.getByRole("button", { name: /print this card/i })).toBeVisible();
  });
});
