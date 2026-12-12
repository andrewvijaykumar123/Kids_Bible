import { AGE_IDS, isAgeId } from "@/content/ages";
import type { AgeId, Profile } from "@/content/types";

export const PROFILE_KEY = "kids-bible:profile:v1";
export const STORAGE_EVENT = "kids-bible:profile-changed";

export function makeProfile(ageId: AgeId, nickname = ""): Profile {
  return {
    version: 1,
    ageId,
    nickname: nickname.trim().slice(0, 24),
    onboardedAt: new Date().toISOString(),
    completedStories: [],
    savedStories: [],
    completedScenarios: [],
    moments: 0,
    typeScale: "comfortable",
  };
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export function parseProfile(value: unknown): Profile | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<Profile>;
  if (candidate.version !== 1 || !isAgeId(candidate.ageId)) return null;

  return {
    version: 1,
    ageId: candidate.ageId,
    nickname: typeof candidate.nickname === "string" ? candidate.nickname.slice(0, 24) : "",
    onboardedAt:
      typeof candidate.onboardedAt === "string" ? candidate.onboardedAt : new Date().toISOString(),
    completedStories: stringArray(candidate.completedStories).slice(0, 100),
    savedStories: stringArray(candidate.savedStories).slice(0, 100),
    completedScenarios: stringArray(candidate.completedScenarios).slice(0, 100),
    moments:
      typeof candidate.moments === "number" && Number.isFinite(candidate.moments)
        ? Math.max(0, Math.min(100000, Math.round(candidate.moments)))
        : 0,
    typeScale: candidate.typeScale === "large" ? "large" : "comfortable",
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
