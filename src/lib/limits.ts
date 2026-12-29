import type { LimitSettings } from "@/content/types";
import { MAX_USAGE_DAYS } from "@/lib/profile-extras";

function minutesOf(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** True when `now` falls inside quiet hours, including windows that cross midnight. */
export function inQuietHours(limits: LimitSettings, now: Date): boolean {
  if (!limits.quietFrom || !limits.quietTo) return false;
  const from = minutesOf(limits.quietFrom);
  const to = minutesOf(limits.quietTo);
  if (from === to) return false;
  const at = now.getHours() * 60 + now.getMinutes();
  return from < to ? at >= from && at < to : at >= from || at < to;
}

export type RestReason = "limit" | "quiet" | null;

export function restReason(limits: LimitSettings, usedToday: number, now: Date): RestReason {
  if (inQuietHours(limits, now)) return "quiet";
  if (limits.minutes > 0 && usedToday >= limits.minutes) return "limit";
  return null;
}

/** Adds minutes to a day and drops anything older than the retention window. */
export function addUsage(usage: Record<string, number>, day: string, minutes: number): Record<string, number> {
  const next = { ...usage, [day]: Math.min(1440, (usage[day] ?? 0) + minutes) };
  const keys = Object.keys(next).sort();
  for (const key of keys.slice(0, Math.max(0, keys.length - MAX_USAGE_DAYS))) delete next[key];
  return next;
}

/** Sent when it is time to rest, so a film that is playing closes itself. */
export const REST_EVENT = "kids-bible:rest";

/** True while the rest screen is up; nothing may open, play or take focus behind it. */
export const resting = (): boolean => document.documentElement.dataset.rest === "on";
