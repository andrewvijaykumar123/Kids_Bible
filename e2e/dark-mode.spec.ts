import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("public pages when the device is in dark mode", () => {
  test.use({ colorScheme: "dark" });

  for (const path of ["/", "/welcome", "/privacy"]) {
    test(`${path} stays legible`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(background).toBe("rgb(247, 241, 229)");
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(serious, path).toEqual([]);
    });
  }
});
