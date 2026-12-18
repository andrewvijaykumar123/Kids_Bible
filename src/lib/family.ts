import type { Profile } from "@/content/types";
import type { QuizProgress } from "@/content/quiz/types";
import { loadQuizProgress, parseQuizProgress, saveQuizProgress } from "@/lib/quiz";
import { FAMILY_KEY, parseProfile, readProfile, writeProfile } from "@/lib/profile-storage";

/**
 * Several readers share one device. The active reader always lives in the normal profile
 * storage so every screen works unchanged; the others are parked here and swapped in.
 */
export const MAX_READERS = 6;

export interface Reader {
  id: string;
  profile: Profile;
  quiz: QuizProgress;
}

export interface FamilyStore {
  activeId: string;
  /** Every reader except the active one. */
  others: Reader[];
}

export interface ActiveReader {
  profile: Profile;
  quiz: QuizProgress;
}

export function emptyFamily(id: string): FamilyStore {
  return { activeId: id, others: [] };
}

export function parseFamily(value: unknown, fallbackId: string): FamilyStore {
  if (!value || typeof value !== "object") return emptyFamily(fallbackId);
  const raw = value as { activeId?: unknown; others?: unknown };
  const activeId = typeof raw.activeId === "string" && /^[a-z0-9-]{4,40}$/u.test(raw.activeId) ? raw.activeId : fallbackId;
  const others: Reader[] = [];
  const seen = new Set([activeId]);
  if (Array.isArray(raw.others)) {
    for (const item of raw.others.slice(0, MAX_READERS)) {
      const r = item as { id?: unknown; profile?: unknown; quiz?: unknown };
      const profile = parseProfile(r?.profile);
      if (typeof r?.id !== "string" || !/^[a-z0-9-]{4,40}$/u.test(r.id) || seen.has(r.id) || !profile) continue;
      seen.add(r.id);
      others.push({ id: r.id, profile, quiz: parseQuizProgress(r.quiz) });
    }
  }
  return { activeId, others };
}

export function readerCount(family: FamilyStore): number {
  return family.others.length + 1;
}

export function canAddReader(family: FamilyStore): boolean {
  return readerCount(family) < MAX_READERS;
}

/** Parks the active reader and activates another. Returns null for an unknown target. */
export function switchReader(
  family: FamilyStore,
  active: ActiveReader,
  targetId: string,
): { family: FamilyStore; active: ActiveReader } | null {
  const target = family.others.find((r) => r.id === targetId);
  if (!target) return null;
  return {
    family: {
      activeId: target.id,
      others: [...family.others.filter((r) => r.id !== targetId), { id: family.activeId, ...active }],
    },
    active: { profile: target.profile, quiz: target.quiz },
  };
}

export function addReader(
  family: FamilyStore,
  active: ActiveReader,
  profile: Profile,
  newId: string,
): { family: FamilyStore; active: ActiveReader } | null {
  if (!canAddReader(family) || newId === family.activeId || family.others.some((r) => r.id === newId)) return null;
  return {
    family: { activeId: newId, others: [...family.others, { id: family.activeId, ...active }] },
    active: { profile, quiz: {} },
  };
}

export function removeReader(family: FamilyStore, id: string): FamilyStore {
  return { ...family, others: family.others.filter((r) => r.id !== id) };
}

export function newReaderId(): string {
  return `r-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

export function loadFamily(): FamilyStore {
  try {
    const raw = window.localStorage.getItem(FAMILY_KEY);
    return parseFamily(raw ? JSON.parse(raw) : null, newReaderId());
  } catch {
    return emptyFamily(newReaderId());
  }
}

export function saveFamily(family: FamilyStore): void {
  try {
    window.localStorage.setItem(FAMILY_KEY, JSON.stringify(family));
  } catch {
    // Storage can be blocked; readers then last only for this visit.
  }
}

export function currentActive(): ActiveReader | null {
  const profile = readProfile();
  return profile ? { profile, quiz: loadQuizProgress() } : null;
}

function applyActive(active: ActiveReader): void {
  saveQuizProgress(active.quiz);
  writeProfile(active.profile);
}

export function switchToReader(targetId: string): boolean {
  const active = currentActive();
  if (!active) return false;
  const result = switchReader(loadFamily(), active, targetId);
  if (!result) return false;
  saveFamily(result.family);
  applyActive(result.active);
  return true;
}

export function addNewReader(profile: Profile): boolean {
  const active = currentActive();
  if (!active) return false;
  const result = addReader(loadFamily(), active, profile, newReaderId());
  if (!result) return false;
  saveFamily(result.family);
  applyActive(result.active);
  return true;
}

export function deleteReader(id: string): void {
  saveFamily(removeReader(loadFamily(), id));
}
