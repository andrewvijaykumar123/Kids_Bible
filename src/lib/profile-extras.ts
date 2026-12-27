import {
  GAME_IDS,
  type GameProgress,
  type JournalEntry,
  type JournalKind,
  type LimitSettings,
  type PlanProgress,
  type ReminderSettings,
} from "@/content/types";

export const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/u;
export const TIME_KEY = /^([01]\d|2[0-3]):[0-5]\d$/u;

export const DEFAULT_REMINDERS: ReminderSettings = { enabled: false, time: "18:30", days: [0, 1, 2, 3, 4, 5, 6] };
export const DEFAULT_LIMITS: LimitSettings = { minutes: 0, quietFrom: "", quietTo: "" };

export const MAX_JOURNAL = 300;
export const MAX_JOURNAL_TEXT = 1000;
export const MAX_ACTIVITY_DAYS = 120;
export const MAX_USAGE_DAYS = 30;
export const LIMIT_CHOICES = [0, 15, 30, 45, 60] as const;

const KINDS: readonly JournalKind[] = ["prayer", "thanks", "wonder"];

export function parseJournal(value: unknown): JournalEntry[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: JournalEntry[] = [];
  for (const raw of value.slice(0, MAX_JOURNAL)) {
    if (!raw || typeof raw !== "object") continue;
    const e = raw as Partial<JournalEntry>;
    if (typeof e.id !== "string" || !/^[a-z0-9-]{4,40}$/u.test(e.id) || seen.has(e.id)) continue;
    if (!KINDS.includes(e.kind as JournalKind) || typeof e.text !== "string") continue;
    const text = e.text.trim().slice(0, MAX_JOURNAL_TEXT);
    if (!text) continue;
    const at = typeof e.at === "string" && !Number.isNaN(Date.parse(e.at)) ? e.at : new Date().toISOString();
    seen.add(e.id);
    out.push({
      id: e.id,
      kind: e.kind as JournalKind,
      text,
      at,
      answered: e.answered === true,
      ref: typeof e.ref === "string" ? e.ref.trim().slice(0, 60) : "",
    });
  }
  return out;
}

export function parsePlans(value: unknown): Record<string, PlanProgress> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, PlanProgress> = {};
  for (const [id, raw] of Object.entries(value as Record<string, unknown>).slice(0, 20)) {
    if (!/^[a-z0-9-]{1,40}$/u.test(id) || !raw || typeof raw !== "object") continue;
    const p = raw as Partial<PlanProgress>;
    if (typeof p.startedOn !== "string" || !DAY_KEY.test(p.startedOn)) continue;
    const done = Array.isArray(p.done)
      ? [...new Set(p.done.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 400))].sort((a, b) => a - b)
      : [];
    out[id] = { startedOn: p.startedOn, done };
  }
  return out;
}

export function parseGames(value: unknown): GameProgress {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const whole = (n: unknown, max: number) =>
    typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : 0;
  const out: GameProgress = {};
  for (const id of GAME_IDS) {
    const raw = (value as Record<string, unknown>)[id];
    if (!raw || typeof raw !== "object") continue;
    const record = raw as { plays?: unknown; stars?: unknown };
    out[id] = { plays: whole(record.plays, 100000), stars: whole(record.stars, 3) };
  }
  return out;
}

export function parseReminders(value: unknown): ReminderSettings {
  if (!value || typeof value !== "object") return { ...DEFAULT_REMINDERS, days: [...DEFAULT_REMINDERS.days] };
  const r = value as Partial<ReminderSettings>;
  const days = Array.isArray(r.days)
    ? [...new Set(r.days.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))].sort()
    : DEFAULT_REMINDERS.days;
  return {
    enabled: r.enabled === true,
    time: typeof r.time === "string" && TIME_KEY.test(r.time) ? r.time : DEFAULT_REMINDERS.time,
    days: days.length ? days : [...DEFAULT_REMINDERS.days],
  };
}

export function parseLimits(value: unknown): LimitSettings {
  if (!value || typeof value !== "object") return { ...DEFAULT_LIMITS };
  const l = value as Partial<LimitSettings>;
  const minutes = (LIMIT_CHOICES as readonly number[]).includes(l.minutes as number) ? (l.minutes as number) : 0;
  const from = typeof l.quietFrom === "string" && TIME_KEY.test(l.quietFrom) ? l.quietFrom : "";
  const to = typeof l.quietTo === "string" && TIME_KEY.test(l.quietTo) ? l.quietTo : "";
  return { minutes, quietFrom: from && to ? from : "", quietTo: from && to ? to : "" };
}

export function parseActivity(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((d): d is string => typeof d === "string" && DAY_KEY.test(d)))]
    .sort()
    .slice(-MAX_ACTIVITY_DAYS);
}

export function parseUsage(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([day, n]) => DAY_KEY.test(day) && typeof n === "number" && Number.isFinite(n) && n >= 0)
    .map(([day, n]) => [day, Math.min(1440, Math.round(n as number))] as const)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-MAX_USAGE_DAYS);
  return Object.fromEntries(entries);
}
