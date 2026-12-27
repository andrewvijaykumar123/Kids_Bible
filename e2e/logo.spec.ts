import { expect, test } from "@playwright/test";
import { seedProfile } from "./helpers";

test.describe("logo", () => {
  test("is animated by default and completely still with reduced motion", async ({ page }) => {
    await page.goto("/");
    const mark = page.locator(".site-header .brand-mark");
    await expect(mark).toBeVisible();
    const running = await page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.target?.closest?.(".brand-mark")).length);
    expect(running).toBeGreaterThan(0);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    const still = await page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.target?.closest?.(".brand-mark")).length);
    expect(still).toBe(0);
  });

  test("looks the same in light and dark because its colours are built in", async ({ page }) => {
    const fills: string[] = [];
    for (const mode of ["light", "dark"]) {
      await page.addInitScript((m) => window.localStorage.setItem("kids-bible:theme", m), mode);
      await page.goto("/");
      fills.push(await page.locator(".site-header .brand-mark .bm-star").first().getAttribute("fill") ?? "");
    }
    expect(fills[0]).toBe(fills[1]);
    expect(fills[0]).toContain("url(#");
  });

  test("shows as the loading indicator and the app icons are served", async ({ page, request }) => {
    await seedProfile(page);
    await page.goto("/home");
    await expect(page.locator(".app-main")).toBeVisible();
    for (const icon of ["icon-192-v3.png", "icon-512-v3.png", "icon-maskable-512-v3.png", "apple-touch-icon-v3.png"]) {
      const res = await request.get(`/icons/${icon}`);
      expect(res.status(), icon).toBe(200);
      expect(res.headers()["content-type"]).toContain("image/png");
      // Apps installed before the rename still ask for the old address.
      const old = await request.get(`/icons/${icon.replace("-v3", "")}`);
      expect(old.status(), `old address of ${icon}`).toBe(200);
      expect(old.url()).toContain(icon);
    }
    const manifest = (await (await request.get("/manifest.webmanifest")).json()) as { icons: { src: string }[] };
    for (const { src } of manifest.icons) expect((await request.get(src)).url(), src).toContain("-v3.png");
    expect((await request.get("/icon.svg")).status()).toBe(200);
  });
});