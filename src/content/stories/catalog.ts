import { dayOfYear, isLeapDay } from "@/lib/utils";
import type { AgeId } from "../types";
import type { ScheduledStory, StoryCatalogEntry } from "./catalog-types";
import { CORE_STORY_DAYS } from "./catalog-types";
import { artFor, testamentFor } from "./generated";
import { ALL_STORY_SEEDS, LEAP_DAY_STORY_SEED, STORY_SEEDS } from "./seed-data";
import type { StorySeed } from "./seed-types";

function catalogEntry(seed: StorySeed & { day: number }, leapDay: boolean): StoryCatalogEntry {
  return {
    slug: seed.slug,
    title: seed.title,
    scripture: seed.scripture,
    theme: seed.theme,
    summary: seed.summary,
    day: seed.day,
    leapDay,
  };
}

export const STORY_CATALOG: readonly StoryCatalogEntry[] = ALL_STORY_SEEDS.map((seed) =>
  catalogEntry(seed, seed.day === LEAP_DAY_STORY_SEED.day),
);

export const CORE_STORY_CATALOG: readonly StoryCatalogEntry[] = STORY_SEEDS.map((seed) =>
  catalogEntry(seed, false),
);

const CATALOG_BY_SLUG = new Map(STORY_CATALOG.map((entry) => [entry.slug, entry]));

export function getCatalogStory(slug: string): StoryCatalogEntry | undefined {
  return CATALOG_BY_SLUG.get(slug);
}

export function catalogTitleForAge(entry: Pick<StoryCatalogEntry, "title">, ageId: AgeId): string {
  void ageId;
  return entry.title;
}

export function catalogMinutes(ageId: AgeId): number {
  return { "3-5": 3, "6-8": 4, "9-12": 7, "13-15": 9, "16-18": 11 }[ageId];
}

export function catalogArt(entry: StoryCatalogEntry) {
  return artFor(entry.theme);
}

export function catalogTestament(entry: StoryCatalogEntry) {
  return testamentFor(entry.scripture);
}

/**
 * Returns the fixed story scheduled for a local calendar date.
 * Day 366 is a genuine leap-day bonus; December 31 always remains day 365.
 */
export function getScheduledStory(date = new Date()): ScheduledStory {
  const ordinal = dayOfYear(date);
  const leapDay = isLeapDay(date);
  const index = leapDay ? CORE_STORY_DAYS : Math.min(ordinal, CORE_STORY_DAYS) - 1;
  const entry = STORY_CATALOG[index] ?? STORY_CATALOG[0];
  return {
    entry,
    day: entry.day,
    leapDay,
  };
}

export { CORE_STORY_DAYS };
