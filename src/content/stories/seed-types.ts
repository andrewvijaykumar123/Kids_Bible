import type { Story } from "../types";

export interface StorySeed {
  slug: string;
  title: string;
  scripture: string;
  theme: string;
  summary: string;
  practice: string;
}

export interface CalendarSeed extends StorySeed {
  /** 1 to 365 for the core annual cycle, or 366 for the leap-day bonus. */
  day: number;
}

export type StoryArt = Story["art"];
