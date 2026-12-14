import type { Story } from "../types";
import type { StorySeed } from "./seed-types";

/** The core annual cycle always contains 365 distinct stories. */
export const CORE_STORY_DAYS = 365;

interface StoryCatalogEntry {
  slug: string;
  title: string;
  scripture: string;
  theme: string;
  summary: string;
  day: number;
  leapDay: boolean;
}

export interface ScheduledStory {
  entry: StoryCatalogEntry;
  day: number;
  leapDay: boolean;
}

export function isStoryCatalogEntry(value: unknown): value is StoryCatalogEntry {
  return Boolean(
    value &&
      typeof value === "object" &&
      typeof (value as StoryCatalogEntry).slug === "string" &&
      typeof (value as StoryCatalogEntry).day === "number",
  );
}

export type { StoryCatalogEntry, StorySeed, Story };
