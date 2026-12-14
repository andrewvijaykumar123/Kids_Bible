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

const AGE_STORY_OFFSETS: Record<AgeId, number> = {
  "3-5": 0,
  "6-8": 73,
  "9-12": 146,
  "13-15": 219,
  "16-18": 292,
};
const LEAP_BONUS_AGE: AgeId = "16-18";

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
 * Returns the fixed story scheduled for a local calendar date and age path.
 * Each age receives a different story on the same date, while every age still
 * receives 365 distinct stories across a non-leap year. Day 366 is a genuine
 * leap-day bonus; December 31 always remains day 365.
 */
export function getScheduledStory(date = new Date(), ageId: AgeId = "9-12"): ScheduledStory {
  const ordinal = dayOfYear(date);
  const leapDay = isLeapDay(date);
  if (leapDay) {
    const entry =
      ageId === LEAP_BONUS_AGE
        ? STORY_CATALOG[CORE_STORY_DAYS]
        : CORE_STORY_CATALOG[AGE_STORY_OFFSETS[ageId] % CORE_STORY_DAYS];
    return {
      entry: entry ?? STORY_CATALOG[0],
      day: CORE_STORY_DAYS + 1,
      leapDay: true,
    };
  }

  const day = Math.max(1, Math.min(ordinal, CORE_STORY_DAYS));
  const index = (day - 1 + AGE_STORY_OFFSETS[ageId]) % CORE_STORY_DAYS;
  return {
    entry: CORE_STORY_CATALOG[index] ?? CORE_STORY_CATALOG[0],
    day,
    leapDay: false,
  };
}

export { CORE_STORY_DAYS };
