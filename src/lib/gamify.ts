import { GAME_IDS, type MemoryCard, type Profile, type Streak } from "@/content/types";

export const EMPTY_STREAK: Streak = { current: 0, best: 0, lastDay: null, grace: 1 };

const MAX_GRACE = 2;

export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Whole calendar days between two day keys (b - a), DST-safe. */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + days));
}

/**
 * Records activity for a day. Missing a single day spends a grace day instead of
 * resetting; a grace day is earned back every seventh consecutive day.
 */
export function recordStreak(streak: Streak, today: string): Streak {
  if (streak.lastDay === today) return streak;
  if (!streak.lastDay) return { current: 1, best: Math.max(1, streak.best), lastDay: today, grace: streak.grace };

  const gap = daysBetween(streak.lastDay, today);
  if (gap < 0) return streak;

  let current: number;
  let grace = streak.grace;
  if (gap === 1) current = streak.current + 1;
  else if (gap === 2 && grace > 0) {
    current = streak.current + 1;
    grace -= 1;
  } else current = 1;

  if (current > 0 && current % 7 === 0) grace = Math.min(MAX_GRACE, grace + 1);
  return { current, best: Math.max(streak.best, current), lastDay: today, grace };
}

/** The streak a child should see now: still alive today, alive with grace, or resting. */
export function liveStreak(streak: Streak, today: string): number {
  if (!streak.lastDay) return 0;
  const gap = daysBetween(streak.lastDay, today);
  if (gap <= 1) return streak.current;
  if (gap === 2 && streak.grace > 0) return streak.current;
  return 0;
}

export interface BadgeDef {
  id: string;
  title: string;
  hint: string;
  glyph: string;
  earned: (profile: Profile) => boolean;
}

export const BADGES: BadgeDef[] = [
  { id: "first-story", title: "First light", hint: "Finish your first story", glyph: "✦", earned: (p) => p.completedStories.length >= 1 },
  { id: "five-stories", title: "Story walker", hint: "Finish 5 stories", glyph: "🥾", earned: (p) => p.completedStories.length >= 5 },
  { id: "twenty-five-stories", title: "Pathfinder", hint: "Finish 25 stories", glyph: "🧭", earned: (p) => p.completedStories.length >= 25 },
  { id: "hundred-stories", title: "Lamp bearer", hint: "Finish 100 stories", glyph: "🪔", earned: (p) => p.completedStories.length >= 100 },
  { id: "streak-3", title: "Three-day glow", hint: "Keep a 3 day streak", glyph: "🔥", earned: (p) => p.streak.best >= 3 },
  { id: "streak-7", title: "Week of light", hint: "Keep a 7 day streak", glyph: "🌟", earned: (p) => p.streak.best >= 7 },
  { id: "streak-30", title: "Faithful friend", hint: "Keep a 30 day streak", glyph: "🌳", earned: (p) => p.streak.best >= 30 },
  { id: "first-verse", title: "Hidden in the heart", hint: "Learn your first memory verse", glyph: "💛", earned: (p) => Object.values(p.memory).some((c) => c.box >= 2) },
  { id: "five-verses", title: "Verse keeper", hint: "Learn 5 memory verses", glyph: "📜", earned: (p) => Object.values(p.memory).filter((c) => c.box >= 2).length >= 5 },
  { id: "first-game", title: "Joyful player", hint: "Finish your first game", glyph: "🎈", earned: (p) => Object.keys(p.games).length >= 1 },
  { id: "all-games", title: "Game explorer", hint: "Finish every kind of game", glyph: "🎲", earned: (p) => GAME_IDS.every((id) => p.games[id]) },
  { id: "talker", title: "Brave heart", hint: "Explore a real-life topic", glyph: "🕊️", earned: (p) => p.completedScenarios.length >= 1 },
  { id: "bookmarker", title: "Treasure marker", hint: "Bookmark a Bible chapter", glyph: "🔖", earned: (p) => p.bibleBookmarks.length >= 1 },
];

/** Returns ids of badges newly earned by this profile. */
export function newBadges(profile: Profile): string[] {
  return BADGES.filter((b) => !profile.badges.includes(b.id) && b.earned(profile)).map((b) => b.id);
}

/** Applies today's activity: updates the streak and awards any new badges. */
export function applyActivity(profile: Profile, today: string): Profile {
  const streak = recordStreak(profile.streak, today);
  let next = streak === profile.streak ? profile : { ...profile, streak };
  if (!next.activity.includes(today)) next = { ...next, activity: [...next.activity, today].sort().slice(-120) };
  const earned = newBadges(next);
  return earned.length ? { ...next, badges: [...next.badges, ...earned] } : next;
}

/** A garden that grows with finished stories: a tree for every ten, a sprout on the way. */
export function gardenSlots(completed: number, slots = 12): ("tree" | "plant" | "sprout" | "empty")[] {
  const trees = Math.min(slots, Math.floor(completed / 10));
  const rest = completed % 10;
  return Array.from({ length: slots }, (_, i) => {
    if (i < trees) return "tree";
    if (i === trees && rest > 0) return rest >= 5 ? "plant" : "sprout";
    return "empty";
  });
}

export type { MemoryCard };
