import type { TraditionId, TranslationId } from "@/content/bible/translations";

export const AGE_IDS = ["3-5", "6-8", "9-12", "13-15", "16-18"] as const;

export type AgeId = (typeof AGE_IDS)[number];
export type ReadingTier = "little" | "young" | "older";

export interface AgeBand {
  id: AgeId;
  years: string;
  name: string;
  stage: string;
  description: string;
  readingTier: ReadingTier;
  minutes: string;
  tone: string;
  accent: string;
  speechRate: number;
}

export interface StoryVariant {
  title: string;
  pages: string[];
  wonder: string;
  practice: string;
  prayer: string;
  /** Optional age-specific reading estimate. Falls back to the story estimate. */
  minutes?: number;
  /** Optional age-specific comprehension check. Falls back to the story quiz. */
  quiz?: StoryQuiz;
}

export interface StoryQuiz {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface Story {
  slug: string;
  title: string;
  subtitle: string;
  scripture: string;
  testament: "Old Testament" | "New Testament";
  theme: string;
  art: "shepherd" | "giant" | "storm" | "neighbour" | "tomb" | "creation";
  accent: string;
  minutes: number;
  summary: string;
  quiz: StoryQuiz;
  variants: Record<AgeId, StoryVariant>;
}


export interface ScenarioVariant {
  empathy: string;
  prompt: string;
  practice: string;
  prayer: string;
}

export interface Scenario {
  id: string;
  title: string;
  shortTitle: string;
  icon: "cloud" | "users" | "shield" | "heart" | "flame" | "sun" | "rain" | "hands" | "compass" | "question";
  color: string;
  summary: string;
  keywords: string[];
  scripture: { reference: string; text: string };
  needsAdult: boolean;
  variants: Record<AgeId, ScenarioVariant>;
}

export interface Scripture {
  id: string;
  reference: string;
  text: string;
  theme: string;
  meaning: Record<ReadingTier, string>;
}

export interface BibleReading {
  bookSlug: string;
  chapter: number;
  at: string;
}

export interface StoryReading {
  slug: string;
  page: number;
  at: string;
}

export type MotionPreference = "system" | "full" | "reduced" | "off";

export interface Profile {
  version: 1;
  ageId: AgeId;
  /** Family tradition; profiles saved before this field existed read as protestant. */
  tradition: TraditionId;
  /** Chosen Bible for that denomination; null means the denomination's default. */
  bible: TranslationId | null;
  nickname: string;
  onboardedAt: string;
  completedStories: string[];
  savedStories: string[];
  completedScenarios: string[];
  moments: number;
  typeScale: "comfortable" | "large";
  motion: MotionPreference;
  lastBibleReading: BibleReading | null;
  bibleBookmarks: string[];
  lastStory: StoryReading | null;
}
