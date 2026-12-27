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
export type JournalKind = "prayer" | "thanks" | "wonder";

export interface JournalEntry {
  id: string;
  kind: JournalKind;
  text: string;
  /** ISO timestamp. */
  at: string;
  answered: boolean;
  /** Optional linked verse reference, for example "Psalm 23:1". */
  ref: string;
}

export interface PlanProgress {
  /** Local day (YYYY-MM-DD) the plan was started. */
  startedOn: string;
  /** Completed day numbers, 1-based. */
  done: number[];
}

export interface ReminderSettings {
  enabled: boolean;
  /** Local time, HH:MM. */
  time: string;
  /** Days of the week, 0 = Sunday. */
  days: number[];
}

export interface LimitSettings {
  /** Minutes per day; 0 means no limit. */
  minutes: number;
  /** Quiet hours as HH:MM; both empty means off. */
  quietFrom: string;
  quietTo: string;
}

export type ThemePreference = "system" | "day" | "night" | "bedtime";
export type ReadingMode = "standard" | "easy";
export type ContrastMode = "standard" | "high";
export type LocaleId = "en" | "es";

export interface Streak {
  current: number;
  best: number;
  /** Local calendar day (YYYY-MM-DD) of the last activity. */
  lastDay: string | null;
  /** Gentle grace days available, so one missed day never resets progress. */
  grace: number;
}

export interface MemoryCard {
  /** Leitner box, 0 (new) to 4 (known well). */
  box: number;
  /** Local calendar day (YYYY-MM-DD) the verse is next due. */
  due: string;
}

export const GAME_IDS = ["quiz", "match", "who", "order", "missing", "scramble"] as const;
export type GameId = (typeof GAME_IDS)[number];

export interface GameRecord {
  plays: number;
  /** Best stars earned, 0 to 3. */
  stars: number;
}

export type GameProgress = Partial<Record<GameId, GameRecord>>;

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
  theme: ThemePreference;
  avatar: string;
  /** Easy reading adds generous letter, word and line spacing. */
  reading: ReadingMode;
  contrast: ContrastMode;
  locale: LocaleId;
  streak: Streak;
  badges: string[];
  /** Memory-verse practice state keyed by Scripture id. */
  memory: Record<string, MemoryCard>;
  /** Local days with activity, newest last (most recent 120). */
  activity: string[];
  journal: JournalEntry[];
  plans: Record<string, PlanProgress>;
  games: GameProgress;
  tourDone: boolean;
  reminders: ReminderSettings;
  limits: LimitSettings;
  /** Active minutes per local day (most recent 30 days). */
  usage: Record<string, number>;
}
