import { expect, test } from "@playwright/test";
import { seedProfile } from "./helpers";

const SIZES = [[2560, 1300], [1920, 950], [1920, 800], [1440, 620], [1280, 560], [1100, 480]] as const;

test("everything in the side menu stays inside it at every window size", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones use the bottom bar");
  await seedProfile(page);
  await page.goto("/home");
  const rail = page.locator(".desktop-rail");
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await expect(rail).toBeVisible();
    const spill = await rail.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return [...el.children].filter((child) => {
        const r = child.getBoundingClientRect();
        return r.height > 0 && (r.bottom > box.bottom || r.right > box.right || r.left < box.left);
      }).map((child) => child.className);
    });
    expect(spill, `${width}x${height}`).toEqual([]);
    const label = await rail.locator(".rail-theme > span").evaluate((el) => el.getClientRects().length > 0 && el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).fontSize));
    expect(label, `"Dark mode" on one line at ${width}x${height}`).toBeLessThan(2.4);
  }
});
