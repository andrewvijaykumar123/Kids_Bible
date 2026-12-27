import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { BIBLE_PAIRS } from "../src/content/games/pairs";
import { expectNoHorizontalOverflow, seedProfile } from "./helpers";

const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("kids-bible:profile:v1") ?? "{}"));

async function playChoices(page: Page) {
  for (let round = 0; round < 5; round += 1) {
    await expect(page.getByText(`Round ${round + 1} of 5`)).toBeVisible();
    for (let i = 0; i < 4; i += 1) {
      if (await page.locator(".quiz-explain").isVisible()) break;
      const option = page.locator(".quiz-option").nth(i);
      if (await option.isEnabled()) await option.click();
    }
    await expect(page.locator(".quiz-explain")).toBeVisible();
    await page.getByRole("button", { name: /next round|see my stars/i }).click();
  }
  await expect(page.getByRole("img", { name: /of 3 stars/ })).toBeVisible();
}

test.describe("Bible games", () => {
  test("the games page is in the main navigation and opens the quiz", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/home");
    await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Games" }).filter({ visible: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Bible games" })).toBeVisible();
    await expect(page.locator(".game-card")).toHaveCount(6);
    await page.getByRole("link", { name: /Bible quiz/ }).click();
    await page.getByRole("button", { name: /start the quiz/i }).click();
    // The answer text must fill its button rather than being squeezed into a small circle.
    const width = await page.locator(".quiz-option > span").first().evaluate((el) => ({ text: el.scrollWidth, box: el.clientWidth }));
    expect(width.text).toBeLessThanOrEqual(width.box + 1);
    const box = await page.locator(".quiz-option").first().boundingBox();
    expect(box!.height).toBeLessThan(120);
  });

  for (const ageId of ["3-5", "13-15"] as const) {
    test(`matching pairs can be finished at ages ${ageId}`, async ({ page }) => {
      await seedProfile(page, { ageId });
      await page.goto("/games/match");
      const cards = page.locator(".match-card");
      await expect(cards.first()).toBeVisible();
      const count = await cards.count();
      // Look at every card once, then play from memory.
      const places = new Map<string, number[]>();
      for (let i = 0; i < count; i += 1) {
        if ((await cards.nth(i).getAttribute("data-matched")) === "true") continue;
        await cards.nth(i).click();
        const label = await cards.nth(i).locator("strong").innerText();
        const pair = BIBLE_PAIRS.find((item) => item.who === label || item.what === label)!;
        places.set(pair.id, [...(places.get(pair.id) ?? []), i]);
      }
      // Two cards may still be showing; let them turn back so each pair starts clean.
      await expect(page.locator('.match-card[data-shown="true"][data-matched="false"]')).toHaveCount(0);
      for (const [first, second] of places.values()) {
        if ((await cards.nth(first).getAttribute("data-matched")) === "true") continue;
        await cards.nth(first).click();
        await cards.nth(second).click();
        await expect(cards.nth(second)).toHaveAttribute("data-matched", "true");
      }
      await expect(page.getByText(/You found all/)).toBeVisible();
      expect((await stored(page)).games.match.plays).toBe(1);
      expect((await stored(page)).badges).toContain("first-game");
    });
  }

  for (const [path, id] of [["/games/who", "who"], ["/games/missing", "missing"]] as const) {
    test(`${path} can be played to the end`, async ({ page }) => {
      await seedProfile(page);
      await page.goto(path);
      await playChoices(page);
      expect((await stored(page)).games[id].plays).toBe(1);
    });
  }

  test("a story can be put back in order", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/games/order");
    for (let guard = 0; guard < 30; guard += 1) {
      if (await page.getByText(/You put/).isVisible()) break;
      const options = page.locator(".quiz-option");
      const before = await options.count();
      for (let i = 0; i < before; i += 1) {
        await options.nth(i).click();
        if ((await page.locator(".quiz-option").count()) < before) break;
      }
    }
    await expect(page.getByText(/You put/)).toBeVisible();
    expect((await stored(page)).games.order.plays).toBe(1);
  });

  for (const theme of ["day", "night", "bedtime"] as const) {
    test(`games are accessible and fit in the ${theme} theme`, async ({ page }) => {
      await seedProfile(page, { theme } as never);
      for (const path of ["/games", "/games/match", "/games/who", "/games/order", "/games/missing"]) {
        await page.goto(path);
        await expect(page.locator("h1")).toBeVisible();
        await expectNoHorizontalOverflow(page);
        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
        expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical"), `${theme} ${path}`).toEqual([]);
      }
    });
  }
});

test.describe("progress is never lost", () => {
  test("choosing a new age path keeps everything a reader has done", async ({ page }) => {
    await page.goto("/privacy");
    await page.evaluate(() =>
      localStorage.setItem("kids-bible:profile:v1", JSON.stringify({
        version: 1, ageId: "9-12", nickname: "Ada", onboardedAt: "2026-12-12T00:00:00.000Z",
        completedStories: ["the-good-shepherd"], savedStories: [], completedScenarios: [], moments: 7, typeScale: "comfortable", tourDone: true,
      })),
    );
    await page.goto("/welcome");
    await page.getByRole("radio", { name: /3 to 5/ }).click();
    await page.getByRole("button", { name: /continue as/i }).click();
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: /begin my path/i }).click();
    await page.waitForURL("**/home");
    const saved = await stored(page);
    expect(saved.ageId).toBe("3-5");
    expect(saved.completedStories).toEqual(["the-good-shepherd"]);
    expect(saved.moments).toBe(7);
  });

  test("the memory result shows the verse that was just practised", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/memory");
    const reference = await page.locator(".memory-meta strong").innerText();
    const verse = await page.locator(".memory-verse").innerText();
    await page.getByRole("button", { name: /i read it/i }).click();
    await expect(page.locator(".memory-meta strong")).toHaveText(reference);
    await expect(page.locator(".memory-result .memory-verse")).toContainText(verse.trim());
  });

  test("searching for a verse opens it, even inside the same book", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/bible/john?chapter=1");
    await expect(page.locator("#verse-1")).toBeVisible();
    await page.keyboard.press("Control+k");
    await page.getByRole("combobox", { name: /search the bible/i }).fill("John 3:16");
    await page.keyboard.press("Enter");
    await expect(page.locator(".bible-paper-heading strong")).toHaveText("3");
    await expect(page.locator("#verse-16")).toBeInViewport();
  });

  test("the last tour step reads correctly", async ({ page }) => {
    await seedProfile(page, { tourDone: false });
    await page.goto("/home");
    const tour = page.locator(".tour");
    for (let i = 0; i < 4; i += 1) await tour.getByRole("button", { name: "Next" }).click();
    await expect(tour.getByRole("button", { name: "Let’s go" })).toBeVisible();
  });
});
