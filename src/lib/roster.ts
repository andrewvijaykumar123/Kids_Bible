import { PROFILE_KEY, STORAGE_EVENT, parseProfile, readProfile, writeProfile } from "@/lib/profile-storage";
import { SETTINGS_KEY, parseSettings } from "@/lib/settings";
import type { Profile } from "@/content/types";

// The active child stays under PROFILE_KEY so existing installs carry over untouched.
export const ROSTER_KEY = "kids-bible:roster:v1";
export const MAX_PROFILES = 6;

export interface Roster {
  others: Profile[];
}

export function parseRoster(value: unknown): Roster {
  const list = (value as Partial<Roster> | null)?.others;
  return {
    others: Array.isArray(list)
      ? list.map(parseProfile).filter((item): item is Profile => item !== null).slice(0, MAX_PROFILES - 1)
      : [],
  };
}

export function readRoster(): Roster {
  try {
    return parseRoster(JSON.parse(window.localStorage.getItem(ROSTER_KEY) ?? "null"));
  } catch {
    return { others: [] };
  }
}

function writeRoster(roster: Roster): void {
  window.localStorage.setItem(ROSTER_KEY, JSON.stringify(roster));
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

/** Parks the active profile and makes `next` the active one. */
export function activateProfile(next: Profile): void {
  const current = readProfile();
  const others = readRoster().others.filter((item) => item.onboardedAt !== next.onboardedAt);
  if (current && current.onboardedAt !== next.onboardedAt) others.unshift(current);
  writeRoster({ others: others.slice(0, MAX_PROFILES - 1) });
  writeProfile(next);
}

export function removeOtherProfile(onboardedAt: string): void {
  writeRoster({ others: readRoster().others.filter((item) => item.onboardedAt !== onboardedAt) });
}

export function clearEverything(): void {
  window.localStorage.removeItem(PROFILE_KEY);
  window.localStorage.removeItem(ROSTER_KEY);
  window.localStorage.removeItem(SETTINGS_KEY);
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

export function makeBackup(): string {
  return JSON.stringify(
    {
      kind: "kids-bible-backup",
      active: readProfile(),
      others: readRoster().others,
      settings: parseSettings(JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? "null")),
    },
    null,
    2,
  );
}

export function parseBackup(text: string): { active: Profile; others: Profile[]; settings: unknown } | null {
  try {
    const data = JSON.parse(text) as { kind?: unknown; active?: unknown; others?: unknown; settings?: unknown };
    if (data.kind !== "kids-bible-backup") return null;
    const active = parseProfile(data.active);
    return active ? { active, others: parseRoster(data).others, settings: data.settings } : null;
  } catch {
    return null;
  }
}

export function restoreBackup(text: string): boolean {
  const backup = parseBackup(text);
  if (!backup) return false;
  writeRoster({ others: backup.others });
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(parseSettings(backup.settings)));
  writeProfile(backup.active);
  return true;
}
