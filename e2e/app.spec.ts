import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { expectNoHorizontalOverflow, replaceProfile, seedProfile } from "./helpers";

async function solveParentGate(page: Page) {
  await page.waitForTimeout(400);
  const [, a, b] = /What is (\d+)\D+(\d+)/u.exec((await page.locator("label[for=gate-answer]").textContent()) ?? "") ?? [];
  await page.getByLabel(/What is \d/).fill(String(Number(a) * Number(b)));
}

test.describe("public and child journeys", () => {
  test("landing page renders without overflow", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Big questions");
    await expect(page.getByText("A product of Cornerstone Tech Advisory LLP")).toBeVisible();
    await expect(page.getByRole("button", { name: "Download app" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Download Kids Bible" })).toBeVisible();
    const upi = page.locator(".donation-upi");
    await expect(upi).toHaveText("cornerstonetechllp@idfcbank");
    await expect(upi).toBeVisible();
    const upiMetrics = await upi.evaluate((element) => {
      const styles = window.getComputedStyle(element);
      return {
        whiteSpace: styles.whiteSpace,
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth,
      };
    });
    expect(upiMetrics.whiteSpace).toBe("nowrap");
    expect(upiMetrics.scrollWidth).toBeLessThanOrEqual(upiMetrics.clientWidth + 1);
    await expect(page.locator('meta[name="publisher"]')).toHaveAttribute(
      "content",
      "Cornerstone Tech Advisory LLP",
    );
    const contact = page.getByRole("link", { name: "wecare@cornerstonetech.co.in" });
    await expect(contact).toBeVisible();
    await expect(contact).toHaveAttribute("href", "mailto:wecare@cornerstonetech.co.in");
    expect(await contact.evaluate((element) => element.getClientRects().length)).toBe(1);
    await expect(page.getByText(/To share feedback or ask for support/u)).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("public story and Bible render before onboarding", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto("/stories/the-good-shepherd");
    await expect(
      page.getByRole("heading", { level: 1, name: "Known by the Shepherd" }),
    ).toBeVisible();
    await expect(page.getByText("Where shall we begin?")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Listen", exact: true })).toBeVisible();
    expect(pageErrors).toEqual([]);

    await page.goto("/bible");
    await expect(
      page.getByRole("heading", { level: 1, name: /The whole story/ }),
    ).toBeVisible();
  });


  test("download app opens install guidance", async ({ page }) => {
    await page.addInitScript(() => {
      window.addEventListener = new Proxy(window.addEventListener, {
        apply(target, thisArg, args) {
          if (args[0] === "beforeinstallprompt") return undefined;
          return Reflect.apply(target, thisArg, args);
        },
      });
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Download app" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading")).toContainText("Kids Bible");
    await expect(dialog).toContainText("No app store. No ads. No account required.");
    await page.getByRole("button", { name: "Close install instructions" }).click();
    await expect(dialog).toBeHidden();
  });

  test("onboarding creates a profile and opens Today", async ({ page }) => {
    await page.goto("/welcome");
    await page.getByRole("radio").nth(1).click();
    await page.getByRole("button", { name: /Continue as/ }).click();
    await page.getByLabel(/Nickname/).fill("Ada");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: /Begin my path/ }).click();
    await expect(page).toHaveURL(/\/home$/u);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Ada");
    await expect(page.getByText("6 to 8 telling")).toBeVisible();
  });

  test("a returning reader finds their own details on the welcome page", async ({ page }) => {
    await seedProfile(page, { ageId: "13-15", nickname: "Ruth" });
    await page.goto("/welcome");
    await expect(page.getByRole("radio").nth(3)).toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: /Continue as/ }).click();
    await expect(page.getByLabel(/Nickname/)).toHaveValue("Ruth");
  });

  test("Today exposes the selected age telling", async ({ page }) => {
    await seedProfile(page, { ageId: "3-5", nickname: "Sam" });
    await page.goto("/home");
    await expect(page.getByText("3 to 5 telling")).toBeVisible();
    const ringCenter = await page.locator(".progress-ring").evaluate((ring) => {
      const label = ring.querySelector(":scope > span");
      if (!label) return null;
      const outer = ring.getBoundingClientRect();
      const inner = label.getBoundingClientRect();
      return {
        dx: inner.left + inner.width / 2 - (outer.left + outer.width / 2),
        dy: inner.top + inner.height / 2 - (outer.top + outer.height / 2),
      };
    });
    expect(ringCenter).not.toBeNull();
    expect(Math.abs(ringCenter!.dx)).toBeLessThan(2);
    expect(Math.abs(ringCenter!.dy)).toBeLessThan(2);

    const youngestTitle = await page.locator(".today-story-overlay h2").innerText();
    const youngestPreview = await page.locator(".today-story-overlay p").innerText();
    await replaceProfile(page, { ageId: "16-18", nickname: "Sam" });
    await expect(page.getByText("16 to 18 telling")).toBeVisible();
    const oldestTitle = await page.locator(".today-story-overlay h2").innerText();
    const oldestPreview = await page.locator(".today-story-overlay p").innerText();
    expect(oldestTitle).not.toBe(youngestTitle);
    expect(oldestPreview).not.toBe(youngestPreview);
  });

  test("library continues a saved reading position", async ({ page }) => {
    await seedProfile(page, {
      lastStory: {
        slug: "the-good-shepherd",
        page: 1,
        at: "2026-12-12T00:00:00.000Z",
      },
    });
    await page.goto("/stories");
    await expect(page.getByText("Continue your journey")).toBeVisible();
    await expect(page.getByText("Pick up at part 2")).toBeVisible();
    await page.getByText("Continue your journey").click();
    await expect(page).toHaveURL(/\/stories\/the-good-shepherd$/u);
    await expect(page.getByText("Part 2 of 2")).toBeVisible();
  });

  test("library search and saved filters work together", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/stories");
    await page.getByRole("button", { name: "Saved" }).click();
    await page.getByPlaceholder("Search a story or feeling…").fill("shepherd");
    await expect(page.getByRole("heading", { name: /Shepherd/i })).toBeVisible();
    await expect(page.getByLabel("Theme")).toBeVisible();
    await expect(page.locator(".story-card h3").first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("Bible reader loads a chapter and navigation controls", async ({ page }) => {
    await seedProfile(page, {
      ageId: "16-18",
      lastBibleReading: { bookSlug: "genesis", chapter: 1, at: "2026-12-12T00:00:00.000Z" },
    });
    await page.goto("/bible/genesis?chapter=1");
    await expect(page.getByRole("heading", { level: 1, name: "Genesis" })).toBeVisible();
    await expect(page.getByText(/In the beginning/u).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Listen", exact: true })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("Library lists every Bible story with animated scene cards", async ({ page }) => {
    await seedProfile(page, { ageId: "9-12" });
    await page.goto("/stories");
    await expect(page.getByText(/of [45]\d\d stories explored/u)).toBeVisible();
    await expect.poll(() => page.locator(".story-card .story-poster img").first().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(async () => {
      await page.getByLabel("Book").selectOption("Numbers");
      await expect(page.getByRole("heading", { name: "Balaam's Donkey" })).toBeVisible({ timeout: 1000 });
    }).toPass();
    await page.getByLabel("Book").selectOption("All");
    await page.getByLabel("Type").selectOption("poem");
    await expect(page.getByRole("heading", { name: "Psalm 139: Known by God" })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("A full story has a scene and several parts", async ({ page }) => {
    await seedProfile(page, { ageId: "9-12" });
    await page.goto("/stories/the-holy-coal");
    await expect(page).toHaveURL(/\/stories\/isaiahs-call$/u);
    await page.goto("/stories");
    await expect(page.getByRole("button", { name: /Early Church/u })).toBeVisible();
    await page.goto("/stories/the-lions-den");
    await expect.poll(() => page.locator(".reader-art.story-poster img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByText(/Part 1 of [2-4]/u)).toBeVisible();
    await page.goto("/stories/balaams-donkey");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("Reader keeps highlights, notes and settings across reloads", async ({ page }) => {
    await seedProfile(page, { ageId: "16-18" });
    await page.goto("/bible/john?chapter=3&verse=16");
    const verse = page.locator("#verse-16");
    await expect(verse).toContainText("God so loved");
    await verse.locator(".verse-body").click({ position: { x: 4, y: 4 } });
    const toolbar = page.getByRole("toolbar");
    await expect(toolbar).toBeVisible();
    await toolbar.getByRole("button", { name: "Highlight blue" }).click();
    await expect(verse).toHaveClass(/hl-blue/u);
    await toolbar.getByRole("button", { name: /Note/u }).click();
    await page.getByLabel("Note text").fill("Remember this");
    await page.getByRole("button", { name: "Save note" }).click();
    await page.getByRole("button", { name: "Reading settings" }).click();
    await page.getByRole("radio", { name: "Night" }).click();
    await page.keyboard.press("Escape");
    await page.reload();
    await expect(page.locator("#verse-16")).toHaveClass(/hl-blue/u);
    await expect(page.locator('.bible-reader[data-rtheme="night"]')).toBeVisible();
    await expect(page.getByRole("button", { name: "Open note on verse 16" })).toBeVisible();
    await page.goto("/my-bible");
    await page.getByRole("tab", { name: /Notes/u }).click();
    await expect(page.getByText("Remember this")).toBeVisible();
  });

  test("Dictionary finds a Bible word", async ({ page }) => {
    await seedProfile(page, { ageId: "16-18" });
    await page.goto("/bible/genesis?chapter=1");
    await page.getByRole("button", { name: "Dictionary" }).click();
    await page.getByLabel("Word to look up").fill("Abraham");
    await page.getByRole("button", { name: "Look up" }).click();
    await expect(page.getByText(/Easton/u)).toBeVisible();
  });

  test("Catholic reader shows deuterocanonical books and the Douay-Rheims text", async ({ page }) => {
    await seedProfile(page, { ageId: "16-18", tradition: "catholic" });
    await page.goto("/bible/tobit?chapter=1");
    await expect(page.getByRole("heading", { level: 1, name: "Tobit" })).toBeVisible();
    await expect(page.locator(":not(option)", { hasText: /Douay-Rheims/u }).last()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("tradition choices keep their label clear of the check mark", async ({ page }) => {
    await page.goto("/welcome");
    await page.getByRole("button", { name: /Continue as/ }).click();
    const options = page.locator(".tradition-option");
    await expect(options).toHaveCount(4);
    for (let index = 0; index < 4; index += 1) {
      const label = await options.nth(index).locator("strong").boundingBox();
      const check = await options.nth(index).locator(".age-option-check").boundingBox();
      expect(label && check && label.x + label.width <= check.x + 1).toBe(true);
      expect(label && label.height < 30).toBe(true);
    }
  });

  test("a reader can switch denomination and Bible on the Bible page", async ({ page }) => {
    await seedProfile(page, { ageId: "16-18" });
    await page.goto("/bible");
    await expect(async () => {
      await page.locator(".reading-choice select").first().selectOption("catholic");
      await expect(page.locator(".reading-choice select").nth(1)).toHaveValue("dra", { timeout: 1000 });
    }).toPass();
    await page.getByPlaceholder(/Search a book/u).fill("Tobit");
    await expect(page.locator('a[href^="/bible/tobit"]').first()).toBeVisible();
    await page.locator(".reading-choice select").nth(1).selectOption("web-c");
    await page.goto("/bible/genesis?chapter=1");
    await expect(page.locator(":not(option)", { hasText: /Catholic/u }).last()).toBeVisible();
  });

  test("guests can choose a denomination before creating a profile", async ({ page }) => {
    await page.goto("/bible");
    await expect(async () => {
      await page.locator(".reading-choice select").first().selectOption("anglican");
      await expect(page.locator(".reading-choice select").nth(1)).toHaveValue("kjv", { timeout: 1000 });
      expect(await page.evaluate(() => window.localStorage.getItem("kids-bible:reading:v1"))).toContain("anglican");
    }).toPass();
    await page.reload();
    await expect(page.locator(".reading-choice select").first()).toHaveValue("anglican");
  });

  test("companion keeps trusted-adult guidance visible", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/companion?topic=fear");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("When I feel afraid");
    await expect(page.getByText(/trusted adult/u).first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("parent gate opens settings and persists reduced motion", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/parent");
    await solveParentGate(page);
    await page.getByRole("button", { name: "Open controls" }).click();
    await expect(page.getByRole("heading", { name: /Care, clarity/u })).toBeVisible();
    await page.getByRole("button", { name: "Calmer" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
    await page.reload();
    await expect(page.getByLabel(/What is \d/)).toBeVisible();
  });

  test("grownup space still works when the account service is down", async ({ page }) => {
    await page.route("**/api/v2/**", (route) => route.fulfill({ status: 503, body: "{}" }));
    await seedProfile(page);
    await page.goto("/parent");
    await solveParentGate(page);
    await page.getByRole("button", { name: "Open controls" }).click();
    await expect(page.getByRole("heading", { name: /Care, clarity/u })).toBeVisible();
    await expect(page.getByRole("button", { name: "Email me a sign in link" })).toBeDisabled();
  });

  test("privacy page lists help numbers and the Bible shelf shows a tradition prayer", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.getByText("Childline (children): 1098")).toBeVisible();
    await seedProfile(page, { tradition: "orthodox" });
    await page.goto("/bible");
    await expect(page.locator(".kb-prayer")).toContainText(/Jesus Prayer|Trisagion|Our Father/u);
  });
});

test.describe("accessibility", () => {
  for (const route of ["/home", "/stories", "/bible/genesis?chapter=1", "/companion", "/privacy"]) {
    test(`no serious accessibility violations on ${route}`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop-chromium", "Axe scan runs once per route");
      await seedProfile(page);
      await page.goto(route);
      await expect(page.locator("body")).toBeVisible();
      if (route.startsWith("/bible/")) {
        await expect(page.locator(".bible-verse").first()).toBeVisible();
      }
      if (route.startsWith("/home")) {
        await expect(page.getByText(/telling/).first()).toBeVisible();
      }
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      const blocking = results.violations.filter(
        (violation) => violation.impact === "critical" || violation.impact === "serious",
      );
      expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
    });
  }
});

test.describe("redesign navigation", () => {
  test("search palette jumps straight to a passage", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/home");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(async () => {
      await page.keyboard.press("Control+k");
      await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible({ timeout: 1000 });
    }).toPass();
    await page.getByRole("combobox").fill("John 3:16");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/bible\/john\?chapter=3/);
  });

  test("launcher fans out and opens a section in one tap", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/home");
    const seed = page.getByRole("button", { name: "Quick launcher" });
    await expect(async () => {
      await seed.click();
      await expect(page.getByRole("button", { name: "Stories" })).toBeVisible({ timeout: 1000 });
    }).toPass();
    await page.getByRole("button", { name: "Stories" }).click();
    await expect(page).toHaveURL(/\/stories$/);
  });

  test("reader chapter scrubber is keyboard operable", async ({ page }) => {
    await page.goto("/bible/genesis?chapter=1");
    const slider = page.getByRole("slider", { name: /chapter/i });
    await expect(slider).toBeVisible();
    await expect(async () => {
      await slider.focus();
      await page.keyboard.press("ArrowDown");
      await expect(page).toHaveURL(/chapter=2/, { timeout: 1000 });
    }).toPass();
  });
});