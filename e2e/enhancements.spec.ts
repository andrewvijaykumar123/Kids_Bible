import { expect, test } from "@playwright/test";
import { profile, seedProfile } from "./helpers";

test.describe("enhancements", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "feature flows run once");
  });

  test("a reading plan can be started and ticked off, and shows on Today", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/plans");
    await page.getByRole("link", { name: /Start this plan/ }).first().click();
    await expect(page).toHaveURL(/\/plans\//);
    await page.getByRole("button", { name: "Mark done" }).first().click();
    await expect(page.getByRole("button", { name: "Done" }).first()).toBeVisible();
    await page.locator(".desktop-rail").getByRole("link", { name: "Today" }).click();
    await expect(page.locator(".tx-plan")).toContainText("day 2");
  });

  test("a Catholic reader can open Daniel 13 and its place is saved once", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await seedProfile(page, { ageId: "13-15", tradition: "catholic" });
    await page.addInitScript(() => {
      const set = Storage.prototype.setItem;
      Object.assign(window, { writes: 0 });
      Storage.prototype.setItem = function (key, value) {
        if (key === "kids-bible:profile:v1") (window as unknown as { writes: number }).writes += 1;
        return set.call(this, key, value);
      };
    });
    await page.goto("/bible/daniel?chapter=13");
    await expect(page.locator("#verse-1")).toBeVisible();
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => (window as unknown as { writes: number }).writes)).toBeLessThan(8);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("kids-bible:profile:v1")!).lastBibleReading.chapter)).toBe(13);
    expect(errors).toEqual([]);
  });

  test("typing a note is not interrupted, and verses can be chosen from the keyboard", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/bible/john?chapter=3");
    const choose = page.getByRole("button", { name: "Select verse 16", exact: true });
    await choose.focus();
    await page.keyboard.press("Enter");
    await expect(choose).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("n");
    const note = page.getByRole("dialog").locator("textarea");
    await note.click();
    await note.pressSequentially("God loves me", { delay: 20 });
    await expect(note).toHaveValue("God loves me");
  });

  test("the rest screen covers the page and holds the keyboard", async ({ page }) => {
    const today = new Date();
    const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    await seedProfile(page, { limits: { minutes: 15, quietFrom: null, quietTo: null }, usage: { [key]: 20 } } as never);
    await page.goto("/stories");
    const gate = page.getByRole("dialog", { name: /time to rest/i });
    await expect(gate).toBeVisible();
    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press("Tab");
      expect(await gate.evaluate((node) => node.contains(document.activeElement))).toBe(true);
    }
  });

  test("a film collection opens its next story and leads on to the one after", async ({ page }) => {
    await seedProfile(page, { completedStories: ["the-birth-of-moses"] });
    await page.goto("/stories");
    const card = page.locator(".sagas").getByRole("link", { name: /Out of Egypt/ });
    await expect(card).toContainText("1 of 8 explored");
    await card.click();
    await expect(page).toHaveURL(/the-burning-bush/);
    const forward = page.getByRole("button", { name: /Next part|Pause and wonder/ });
    const parts = Number((await page.locator(".reader-progress > span").innerText()).split(" of ")[1]);
    for (let part = 1; part <= parts; part += 1) {
      await expect(page.locator(".reader-progress > span")).toHaveText(`Part ${part} of ${parts}`);
      await forward.click();
    }
    await page.getByRole("button", { name: /made space/ }).click();
    await page.locator(".quiz-option").first().click();
    await page.getByRole("button", { name: /Finish this moment/ }).click();
    await expect(page.locator(".done-actions a").first()).toHaveAttribute("href", "/stories/moses-before-pharaoh?film=1");
  });

  test("journal notes can be written, answered and deleted", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/journal");
    await page.getByLabel("Your note").fill("Thank you for my family");
    await page.getByRole("button", { name: "Save note" }).click();
    await expect(page.locator(".journal-entry")).toContainText("Thank you for my family");
    await page.getByRole("button", { name: /Mark answered/ }).click();
    await expect(page.locator(".journal-entry")).toHaveAttribute("data-answered", "true");
    await page.getByRole("button", { name: "Delete note" }).click();
    await expect(page.locator(".journal-entry")).toHaveCount(0);
  });

  test("the journey page shows the streak calendar", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/journey");
    await expect(page.getByRole("heading", { name: /Look how far/ })).toBeVisible();
    await expect(page.locator(".jy-cell[data-state='off']").first()).toBeVisible();
  });

  test("a verse card renders and can be saved", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/cards?verse=psalm-23");
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Save picture" }).click();
    expect((await download).suggestedFilename()).toBe("psalm-23-verse-card.png");
  });

  test("the welcome tour runs once and can be operated with the keyboard", async ({ page }) => {
    await seedProfile(page, { tourDone: false });
    await page.goto("/home");
    const tour = page.getByRole("dialog", { name: /Welcome to Kids Bible/ });
    await expect(tour).toBeVisible({ timeout: 10_000 });
    for (let i = 0; i < 4; i += 1) await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Go and wonder" })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.locator(".tour")).toHaveCount(0);
    const saved = await page.evaluate(() => JSON.parse(window.localStorage.getItem("kids-bible:profile:v1") ?? "{}").tourDone);
    expect(saved).toBe(true);
  });

  test("the rest screen appears during quiet hours but never blocks Talk", async ({ page }) => {
    await seedProfile(page, {
      limits: { minutes: 0, quietFrom: "00:00", quietTo: "23:59" },
    } as never);
    await page.goto("/home");
    await expect(page.getByRole("dialog", { name: /quiet time/i })).toBeVisible();
    await page.getByRole("link", { name: /talk to someone/i }).click();
    await expect(page).toHaveURL(/\/companion/);
    await expect(page.locator(".rest-gate")).toHaveCount(0);
  });

  test("the whole-story audio control and sleep timer are offered", async ({ page }) => {
    await seedProfile(page);
    await page.addInitScript(() => {
      Object.defineProperty(window, "speechSynthesis", {
        value: { speaking: false, pending: false, getVoices: () => [], cancel() {}, speak() {}, resume() {}, pause() {} },
        configurable: true,
      });
    });
    await page.goto("/stories/the-good-shepherd");
    await expect(page.getByRole("button", { name: /Listen to the whole story/ })).toBeVisible();
    await expect(page.getByLabel("Sleep timer")).toBeVisible();
  });
});

test("profile fixture keeps tour off by default", () => {
  expect(profile().tourDone).toBe(true);
});

for (const recorded of [true, false])
  test(recorded ? "stories play the recorded storyteller" : "without recordings, the device's voice tells the story", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "feature flows run once");
    await seedProfile(page);
    await page.addInitScript(() => {
      const spoken: { text: string; rate: number; pitch: number }[] = [];
      Object.assign(window, { spoken });
      Object.defineProperty(window, "speechSynthesis", {
        value: {
          speaking: false, pending: false, getVoices: () => [], cancel() {}, resume() {}, pause() {}, addEventListener() {}, removeEventListener() {},
          speak: ({ text, rate, pitch }: SpeechSynthesisUtterance) => spoken.push({ text, rate, pitch }),
        },
        configurable: true,
      });
    });
    const heard = new Set<string>();
    await page.route("**/narration/**", (route) => {
      heard.add(new URL(route.request().url()).pathname);
      return recorded ? route.continue() : route.abort();
    });
    await page.goto("/stories/jesus-calms-the-storm");
    await page.getByRole("button", { name: /Listen to the whole story/ }).click();
    const spoken = () => page.evaluate(() => (window as unknown as { spoken: { text: string; rate: number; pitch: number }[] }).spoken);
    if (recorded) {
      // The third file is only asked for once the first has played to its end.
      await expect.poll(() => heard.size, { timeout: 20_000 }).toBeGreaterThan(2);
      expect(await spoken()).toEqual([]);
      await page.getByRole("button", { name: "Pause story" }).click();
      await expect(page.getByRole("button", { name: "Resume story" })).toBeVisible();
      return;
    }
    await expect.poll(async () => (await spoken()).length).toBeGreaterThan(3);
    const lines = await spoken();
    expect(new Set(lines.map((line) => line.pitch.toFixed(2))).size).toBeGreaterThan(1);
    expect(new Set(lines.map((line) => line.rate.toFixed(2))).size).toBeGreaterThan(1);
  });
