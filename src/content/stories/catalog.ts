import { dayOfYear, isLeapDay } from "@/lib/utils";
import { BIBLE_BOOKS } from "../bible/books";
import type { AgeId } from "../types";
import type { ScheduledStory, StoryCatalogEntry, StoryKind } from "./catalog-types";
import { CORE_STORY_DAYS } from "./catalog-types";
import { artFor, testamentFor } from "./generated";
import { ALL_STORY_SEEDS, EXTRA_STORY_SEEDS, LEAP_DAY_STORY_SEED, STORY_SEEDS } from "./seed-data";
import { deuterocanonicalSeeds } from "./seeds/deutero";
import { MERGED_STORY_SLUGS } from "./merged";
import type { StorySeed } from "./seed-types";

const POEM_BOOKS = new Set(["Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon"]);
const PROPHECY_BOOKS = new Set([
  "Isaiah", "Lamentations", "Ezekiel", "Hosea", "Joel", "Amos", "Obadiah", "Micah", "Nahum",
  "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi", "Revelation",
]);
const TEACHING_BOOKS = new Set([
  "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians",
  "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus",
  "Philemon", "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude",
]);

export function bookOf(scripture: string): string {
  const book = scripture.match(/^(?:\d\s+)?\p{L}+(?:\s+of\s+Solomon)?/u)?.[0] ?? scripture;
  return book === "Psalm" ? "Psalms" : book;
}

export function kindFor(scripture: string): StoryKind {
  const book = bookOf(scripture);
  if (POEM_BOOKS.has(book)) return "poem";
  if (PROPHECY_BOOKS.has(book)) return "prophecy";
  return TEACHING_BOOKS.has(book) ? "teaching" : "story";
}

const BOOK_ORDER = new Map(BIBLE_BOOKS.map((book) => [book.name, book.order]));

/** Sort key that places a passage in Bible order; unknown books go last. */
export function bibleOrderKey(scripture: string): number {
  const order = BOOK_ORDER.get(bookOf(scripture)) ?? 900;
  const ref = scripture.slice(bookOf(scripture).length).match(/(\d+):?(\d+)?/u);
  return order * 1_000_000 + Number(ref?.[1] ?? 0) * 1000 + Number(ref?.[2] ?? 0);
}

const DEUTERO_SLUGS = new Set(deuterocanonicalSeeds.map((seed) => seed.slug));

function catalogEntry(seed: StorySeed & { day: number }, leapDay: boolean): StoryCatalogEntry {
  return {
    slug: seed.slug,
    title: seed.title,
    scripture: seed.scripture,
    theme: seed.theme,
    summary: seed.summary,
    day: seed.day,
    leapDay,
    kind: kindFor(seed.scripture),
    deutero: DEUTERO_SLUGS.has(seed.slug),
  };
}

/** The daily plan: 365 core stories plus the leap-day bonus. */
export const STORY_CATALOG: readonly StoryCatalogEntry[] = ALL_STORY_SEEDS.map((seed) =>
  catalogEntry(seed, seed.day === LEAP_DAY_STORY_SEED.day),
);

export const CORE_STORY_CATALOG: readonly StoryCatalogEntry[] = STORY_SEEDS.map((seed) =>
  catalogEntry(seed, false),
);

/** Every story in the app, in Bible order: the daily plan plus library-only stories. */
export const LIBRARY_CATALOG: readonly StoryCatalogEntry[] = [
  ...STORY_CATALOG,
  ...EXTRA_STORY_SEEDS.map((seed) => catalogEntry({ ...seed, day: 0 }, false)),
].sort((a, b) => bibleOrderKey(a.scripture) - bibleOrderKey(b.scripture));

const CATALOG_BY_SLUG = new Map(LIBRARY_CATALOG.map((entry) => [entry.slug, entry]));

const AGE_STORY_OFFSETS: Record<AgeId, number> = {
  "3-5": 0,
  "6-8": 73,
  "9-12": 146,
  "13-15": 219,
  "16-18": 292,
};
const LEAP_BONUS_AGE: AgeId = "16-18";

export function getCatalogStory(slug: string): StoryCatalogEntry | undefined {
  return CATALOG_BY_SLUG.get(MERGED_STORY_SLUGS[slug] ?? slug);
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

  // After 29 February a leap year is one day ahead of the calendar the stories follow.
  const leapYear = new Date(date.getFullYear(), 1, 29).getMonth() === 1;
  const day = Math.max(1, Math.min(leapYear && date.getMonth() > 1 ? ordinal - 1 : ordinal, CORE_STORY_DAYS));
  const index = (day - 1 + AGE_STORY_OFFSETS[ageId]) % CORE_STORY_DAYS;
  return {
    entry: CORE_STORY_CATALOG[index] ?? CORE_STORY_CATALOG[0],
    day,
    leapDay: false,
  };
}

export { CORE_STORY_DAYS };
