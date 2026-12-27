import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { seedProfile } from "./helpers";

const ROUTES = [
  "/", "/welcome", "/home", "/stories", "/stories/the-good-shepherd", "/bible", "/bible/genesis", "/companion",
  "/scripture", "/my-bible", "/parent", "/memory", "/games", "/games/match", "/games/who", "/games/order", "/games/missing", "/quiz", "/scramble", "/journey", "/plans", "/plans/life-of-jesus", "/journal", "/cards", "/bedtime", "/devotion", "/who", "/privacy", "/offline", "/no-such-page",
];

async function setTheme(page: Page, mode: "light" | "dark") {
  await page.addInitScript((m) => window.localStorage.setItem("kids-bible:theme", m), mode);
}

const serious = async (page: Page) => {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  return results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes[0]?.target?.[0]}`);
};

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "theme matrix runs once");
});

for (const mode of ["light", "dark"] as const) {
  test.describe(`${mode} theme`, () => {
    test.use({ colorScheme: mode });

    test(`every page uses one uniform ${mode} theme and passes contrast`, async ({ page }) => {
      test.setTimeout(240_000);
      await seedProfile(page, { motion: "off" });
      await setTheme(page, mode);
      const problems: string[] = [];
      for (const route of ROUTES) {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        const state = await page.evaluate(() => ({
          theme: document.documentElement.dataset.theme,
          bg: getComputedStyle(document.body).backgroundColor,
        }));
        if (state.theme !== (mode === "dark" ? "night" : "day")) problems.push(`${route}: theme ${state.theme}`);
        const [r, g, b] = state.bg.match(/\d+/g)!.map(Number);
        const isDark = (r + g + b) / 3 < 100;
        if (isDark !== (mode === "dark")) problems.push(`${route}: body background ${state.bg} is not ${mode}`);
        for (const issue of await serious(page)) problems.push(`${route}: ${issue}`);
        if ((await page.getByRole("switch", { name: "Dark mode" }).count()) === 0) problems.push(`${route}: no light/dark switch`);
      }
      expect(problems).toEqual([]);
    });
  });
}

test.describe("light/dark switch", () => {
  test("is on every kind of page and switches the whole app, remembering the choice", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("switch", { name: "Dark mode" });
    await expect(toggle).toBeVisible();
    const before = await page.evaluate(() => document.documentElement.dataset.theme);
    await toggle.click();
    const after = await page.evaluate(() => document.documentElement.dataset.theme);
    expect(after).not.toBe(before);
    expect(["day", "night"]).toContain(after);
    await expect(toggle).toHaveAttribute("aria-checked", after === "night" ? "true" : "false");

    // The choice survives a reload with no flash of the other theme (boot script).
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(after);

    // And it carries into the welcome page and the app itself.
    await page.goto("/welcome");
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(after);
    await expect(page.getByRole("switch", { name: "Dark mode" })).toBeVisible();
  });

  test("works inside the app and in grownup settings", async ({ page }) => {
    await seedProfile(page, { motion: "off" });
    await page.addInitScript(() => window.localStorage.setItem("kids-bible:theme", "light"));
    await page.goto("/home");
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("day");
    await page.getByRole("switch", { name: "Dark mode" }).first().click();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("night");
    await page.getByRole("switch", { name: "Dark mode" }).first().click();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("day");
  });

  test("a device in dark mode starts dark with no stored choice, and a stored light choice wins", async ({ browser }) => {
    const dark = await browser.newContext({ colorScheme: "dark" });
    const p1 = await dark.newPage();
    await p1.goto("/privacy");
    expect(await p1.evaluate(() => document.documentElement.dataset.theme)).toBe("night");
    await p1.evaluate(() => localStorage.setItem("kids-bible:theme", "light"));
    await p1.reload();
    expect(await p1.evaluate(() => document.documentElement.dataset.theme)).toBe("day");
    await dark.close();
  });
});
