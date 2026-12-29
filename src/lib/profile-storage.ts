import { AGE_IDS, isAgeId } from "@/content/ages";
import { getBibleBook } from "@/content/bible/books";
import { highestChapter, isTraditionId, isTranslationId, type TraditionId } from "@/content/bible/translations";
import type { AgeId, BibleReading, MemoryCard, MotionPreference, Profile, Streak, StoryReading, ThemePreference } from "@/content/types";
import { AVATARS, isAvatar } from "@/content/avatars";
import { EMPTY_STREAK } from "@/lib/gamify";
import { parseActivity, parseJournal, parseLimits, parseGames, parsePlans, parseReminders, parseUsage } from "@/lib/profile-extras";
import { ANALYTICS_KEY } from "@/lib/analytics";
import { QUIZ_KEY } from "@/lib/quiz";
import { clearReaderData } from "@/lib/reader-store";

export const PROFILE_KEY = "kids-bible:profile:v1";
export const STORAGE_EVENT = "kids-bible:profile-changed";
export const FAMILY_KEY = "kids-bible:family:v1";
export const LAST_REMINDER_KEY = "kb:reminder-last";

/** Comfortably above the size of the story library, so finishing it never forgets the first stories. */
export const STORY_LIMIT = 1000;

/** Holds the profile for this visit when the browser blocks storage or it is full. */
let unsaved: string | null = null;

export function readRawProfile(): string | null {
  if (unsaved !== null) return unsaved;
  try {
    return window.localStorage.getItem(PROFILE_KEY);
  } catch {
    return null;
  }
}

export function makeProfile(
  ageId: AgeId,
  nickname = "",
  tradition: TraditionId = "protestant",
): Profile {
  return {
    version: 1,
    ageId,
    tradition,
    bible: null,
    nickname: nickname.trim().slice(0, 24),
    onboardedAt: new Date().toISOString(),
    completedStories: [],
    savedStories: [],
    completedScenarios: [],
    moments: 0,
    typeScale: "comfortable",
    motion: "system",
    lastBibleReading: null,
    bibleBookmarks: [],
    lastStory: null,
    theme: "system",
    avatar: AVATARS[0],
    reading: "standard",
    contrast: "standard",
    locale: "en",
    streak: { ...EMPTY_STREAK },
    badges: [],
    memory: {},
    activity: [],
    journal: [],
    plans: {},
    games: {},
    tourDone: false,
    reminders: parseReminders(null),
    limits: parseLimits(null),
    usage: {},
  };
}

function themePreference(value: unknown): ThemePreference {
  return value === "day" || value === "night" || value === "bedtime" ? value : "system";
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/u;

function streakValue(value: unknown): Streak {
  if (!value || typeof value !== "object") return { ...EMPTY_STREAK };
  const c = value as Partial<Streak>;
  const num = (n: unknown, max: number) =>
    typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : 0;
  return {
    current: num(c.current, 100000),
    best: num(c.best, 100000),
    lastDay: typeof c.lastDay === "string" && DAY_KEY.test(c.lastDay) ? c.lastDay : null,
    grace: typeof c.grace === "number" ? num(c.grace, 2) : 1,
  };
}

function memoryValue(value: unknown): Record<string, MemoryCard> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, MemoryCard> = {};
  for (const [id, raw] of Object.entries(value as Record<string, unknown>).slice(0, 200)) {
    if (!/^[a-z0-9-]{1,60}$/u.test(id) || !raw || typeof raw !== "object") continue;
    const card = raw as Partial<MemoryCard>;
    if (typeof card.due !== "string" || !DAY_KEY.test(card.due)) continue;
    const box = typeof card.box === "number" ? Math.max(0, Math.min(4, Math.round(card.box))) : 0;
    out[id] = { box, due: card.due };
  }
  return out;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function bibleBookmarks(value: unknown): string[] {
  return stringArray(value)
    .filter((item) => {
      const [slug, chapterText] = item.split(":");
      if (!chapterText || !/^\d+$/u.test(chapterText)) return false;
      const chapter = Number.parseInt(chapterText, 10);
      const book = slug ? getBibleBook(slug) : undefined;
      return Boolean(book && chapter >= 1 && chapter <= highestChapter(book.slug));
    })
    .slice(0, 200);
}

function bibleReading(value: unknown): BibleReading | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<BibleReading>;
  if (typeof candidate.bookSlug !== "string" || !getBibleBook(candidate.bookSlug)) return null;
  if (
    typeof candidate.chapter !== "number" ||
    !Number.isFinite(candidate.chapter) ||
    candidate.chapter < 1
  ) {
    return null;
  }
  const book = getBibleBook(candidate.bookSlug);
  if (!book || candidate.chapter > highestChapter(book.slug)) return null;
  return {
    bookSlug: candidate.bookSlug,
    chapter: Math.round(candidate.chapter),
    at: typeof candidate.at === "string" ? candidate.at : new Date().toISOString(),
  };
}

function storyReading(value: unknown): StoryReading | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<StoryReading>;
  if (typeof candidate.slug !== "string" || !/^[a-z0-9-]{2,80}$/u.test(candidate.slug)) {
    return null;
  }
  const page =
    typeof candidate.page === "number" && Number.isFinite(candidate.page)
      ? Math.max(0, Math.min(100, Math.round(candidate.page)))
      : 0;
  return {
    slug: candidate.slug,
    page,
    at: typeof candidate.at === "string" ? candidate.at : new Date().toISOString(),
  };
}

function motionPreference(value: unknown): MotionPreference {
  return value === "full" || value === "reduced" || value === "off" ? value : "system";
}

export function parseProfile(value: unknown): Profile | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<Profile>;
  if (candidate.version !== 1 || !isAgeId(candidate.ageId)) return null;

  return {
    version: 1,
    ageId: candidate.ageId,
    tradition: isTraditionId(candidate.tradition) ? candidate.tradition : "protestant",
    bible: isTranslationId(candidate.bible) ? candidate.bible : null,
    nickname: typeof candidate.nickname === "string" ? candidate.nickname.slice(0, 24) : "",
    onboardedAt:
      typeof candidate.onboardedAt === "string" ? candidate.onboardedAt : new Date().toISOString(),
    completedStories: stringArray(candidate.completedStories).slice(0, STORY_LIMIT),
    savedStories: stringArray(candidate.savedStories).slice(0, STORY_LIMIT),
    completedScenarios: stringArray(candidate.completedScenarios).slice(0, 100),
    moments:
      typeof candidate.moments === "number" && Number.isFinite(candidate.moments)
        ? Math.max(0, Math.min(100000, Math.round(candidate.moments)))
        : 0,
    typeScale: candidate.typeScale === "large" ? "large" : "comfortable",
    motion: motionPreference(candidate.motion),
    lastBibleReading: bibleReading(candidate.lastBibleReading),
    bibleBookmarks: bibleBookmarks(candidate.bibleBookmarks),
    lastStory: storyReading(candidate.lastStory),
    theme: themePreference(candidate.theme),
    avatar: isAvatar(candidate.avatar) ? candidate.avatar : AVATARS[0],
    reading: candidate.reading === "easy" ? "easy" : "standard",
    contrast: candidate.contrast === "high" ? "high" : "standard",
    locale: candidate.locale === "es" ? "es" : "en",
    streak: streakValue(candidate.streak),
    badges: stringArray(candidate.badges).slice(0, 100),
    memory: memoryValue(candidate.memory),
    activity: parseActivity(candidate.activity),
    journal: parseJournal(candidate.journal),
    plans: parsePlans(candidate.plans),
    games: parseGames(candidate.games),
    tourDone: candidate.tourDone === true,
    reminders: parseReminders(candidate.reminders),
    limits: parseLimits(candidate.limits),
    usage: parseUsage(candidate.usage),
  };
}

export function readProfile(): Profile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = readRawProfile();
    return raw ? parseProfile(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function writeProfile(profile: Profile): void {
  if (typeof window === "undefined") return;
  const raw = JSON.stringify(profile);
  try {
    window.localStorage.setItem(PROFILE_KEY, raw);
    unsaved = null;
  } catch {
    unsaved = raw;
  }
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

/** Erases every reader and everything they saved on this device, including Bible notes and highlights. */
export function clearProfile(): void {
  if (typeof window === "undefined") return;
  unsaved = null;
  try {
    for (const key of [PROFILE_KEY, QUIZ_KEY, FAMILY_KEY, ANALYTICS_KEY, LAST_REMINDER_KEY]) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Storage is blocked, so nothing was saved.
  }
  clearReaderData();
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

/** What a grownup account may store. Journal notes and screen time never leave the device. */
export function profileForSync(profile: Profile): Profile {
  return { ...profile, journal: [], usage: {} };
}

/** Applies a saved profile without losing the notes and screen time kept only on this device. */
export function mergeRestored(restored: Profile, local: Profile | null): Profile {
  if (!local) return restored;
  return {
    ...restored,
    journal: local.journal.length > 0 ? local.journal : restored.journal,
    usage: local.usage,
  };
}

export function exportProfile(profile: Profile): string {
  return JSON.stringify(profile, null, 2);
}

export function isValidAge(value: unknown): value is AgeId {
  return isAgeId(value);
}

export const ALL_AGE_IDS = AGE_IDS;
