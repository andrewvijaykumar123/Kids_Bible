import type { Page } from "@playwright/test";

export const PROFILE_KEY = "kids-bible:profile:v1";

export interface TestProfile {
  version: 1;
  ageId: "3-5" | "6-8" | "9-12" | "13-15" | "16-18";
  tradition?: "protestant" | "catholic" | "orthodox" | "anglican";
  bible?: string | null;
  nickname: string;
  onboardedAt: string;
  completedStories: string[];
  savedStories: string[];
  completedScenarios: string[];
  moments: number;
  typeScale: "comfortable" | "large";
  motion: "system" | "full" | "reduced" | "off";
  lastBibleReading: { bookSlug: string; chapter: number; at: string } | null;
  bibleBookmarks: string[];
  lastStory: { slug: string; page: number; at: string } | null;
  tourDone?: boolean;
}

export function profile(overrides: Partial<TestProfile> = {}): TestProfile {
  return {
    version: 1,
    ageId: "9-12",
    nickname: "Ada",
    onboardedAt: "2026-12-12T00:00:00.000Z",
    completedStories: [],
    savedStories: ["the-good-shepherd"],
    completedScenarios: [],
    moments: 3,
    typeScale: "comfortable",
    motion: "off",
    lastBibleReading: null,
    bibleBookmarks: ["genesis:1"],
    lastStory: null,
    tourDone: true,
    ...overrides,
  };
}

export async function seedProfile(page: Page, overrides: Partial<TestProfile> = {}): Promise<void> {
  const value = profile(overrides);
  await page.addInitScript(
    ({ key, data }) => window.localStorage.setItem(key, JSON.stringify(data)),
    { key: PROFILE_KEY, data: value },
  );
}

export async function replaceProfile(
  page: Page,
  overrides: Partial<TestProfile> = {},
): Promise<void> {
  const value = profile(overrides);
  await page.evaluate(
    ({ key, data }) => {
      window.localStorage.setItem(key, JSON.stringify(data));
      window.dispatchEvent(new Event("kids-bible:profile-changed"));
    },
    { key: PROFILE_KEY, data: value },
  );
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  if (overflow.scrollWidth > overflow.clientWidth + 1) {
    throw new Error(
      `Horizontal overflow: ${overflow.scrollWidth}px > ${overflow.clientWidth}px`,
    );
  }
}
