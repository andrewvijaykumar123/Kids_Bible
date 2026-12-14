import { AGE_IDS, isAgeId } from "@/content/ages";
import { getBibleBook } from "@/content/bible/books";
import { isTraditionId, isTranslationId, type TraditionId } from "@/content/bible/translations";
import type { AgeId, BibleReading, MotionPreference, Profile, StoryReading } from "@/content/types";

export const PROFILE_KEY = "kids-bible:profile:v1";
export const STORAGE_EVENT = "kids-bible:profile-changed";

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
  };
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
      return Boolean(book && chapter >= 1 && chapter <= book.chapters);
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
  if (!book || candidate.chapter > book.chapters) return null;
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
    completedStories: stringArray(candidate.completedStories).slice(0, 400),
    savedStories: stringArray(candidate.savedStories).slice(0, 400),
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
  };
}

export function readProfile(): Profile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    return raw ? parseProfile(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function writeProfile(profile: Profile): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

export function clearProfile(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PROFILE_KEY);
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

export function exportProfile(profile: Profile): string {
  return JSON.stringify(profile, null, 2);
}

export function isValidAge(value: unknown): value is AgeId {
  return isAgeId(value);
}

export const ALL_AGE_IDS = AGE_IDS;
