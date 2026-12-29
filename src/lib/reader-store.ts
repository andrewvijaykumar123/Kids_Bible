import { useSyncExternalStore } from "react";

export const HIGHLIGHT_COLORS = ["gold", "rose", "green", "blue", "violet"] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

export const READER_FONTS = ["serif", "sans", "dyslexic"] as const;
export const READER_THEMES = ["day", "sepia", "night", "contrast"] as const;
export const READER_LAYOUTS = ["paragraph", "verse"] as const;

export interface ReaderSettings {
  font: (typeof READER_FONTS)[number];
  size: 1 | 2 | 3 | 4 | 5;
  line: 1 | 2 | 3;
  width: 1 | 2 | 3;
  theme: (typeof READER_THEMES)[number];
  layout: (typeof READER_LAYOUTS)[number];
  numbers: boolean;
  focus: boolean;
  compare: string | null;
  voiceUri: string | null;
  rate: number;
  autoNext: boolean;
}

export interface ReaderData {
  v: 1;
  highlights: Record<string, { c: HighlightColor; t: number }>;
  notes: Record<string, { text: string; t: number }>;
  bookmarks: Record<string, number>;
  read: Record<string, number>;
  days: Record<string, number>;
  settings: ReaderSettings;
}

export const DEFAULT_SETTINGS: ReaderSettings = {
  font: "serif",
  size: 3,
  line: 2,
  width: 2,
  theme: "day",
  layout: "verse",
  numbers: true,
  focus: false,
  compare: null,
  voiceUri: null,
  rate: 1,
  autoNext: false,
};

export const STORAGE_KEY = "kids-bible:reader:v1";
export const LIMITS = { highlights: 5000, notes: 2000, bookmarks: 1000, read: 1500, days: 400, noteText: 2000 } as const;
const MAX_IMPORT_BYTES = 2_000_000;

const VERSE_KEY = /^[a-z0-9-]{2,40}:\d{1,3}:\d{1,3}$/;
const CHAPTER_KEY = /^[a-z0-9-]{2,40}:\d{1,3}$/;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

export const verseKey = (slug: string, chapter: number, verse: number) => `${slug}:${chapter}:${verse}`;
export const chapterKey = (slug: string, chapter: number) => `${slug}:${chapter}`;
export const isVerseKey = (key: string) => VERSE_KEY.test(key);

export function parseVerseKey(key: string): { slug: string; chapter: number; verse: number } | null {
  if (!VERSE_KEY.test(key)) return null;
  const [slug, chapter, verse] = key.split(":");
  return { slug, chapter: Number(chapter), verse: Number(verse) };
}

export function emptyReaderData(): ReaderData {
  return { v: 1, highlights: {}, notes: {}, bookmarks: {}, read: {}, days: {}, settings: { ...DEFAULT_SETTINGS } };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const finite = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;

function newest<T>(entries: [string, T, number][], max: number): Record<string, T> {
  return Object.fromEntries(
    entries
      .sort((a, b) => b[2] - a[2])
      .slice(0, max)
      .map(([key, value]) => [key, value]),
  );
}

function pick<T extends readonly string[]>(list: T, value: unknown, fallback: T[number]): T[number] {
  return typeof value === "string" && (list as readonly string[]).includes(value) ? value : fallback;
}

function range<T extends number>(value: unknown, min: number, max: number, fallback: T): T {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max ? (value as T) : fallback;
}

function parseSettings(raw: unknown): ReaderSettings {
  const s = isRecord(raw) ? raw : {};
  const d = DEFAULT_SETTINGS;
  return {
    font: pick(READER_FONTS, s.font, d.font),
    size: range(s.size, 1, 5, d.size),
    line: range(s.line, 1, 3, d.line),
    width: range(s.width, 1, 3, d.width),
    theme: pick(READER_THEMES, s.theme, d.theme),
    layout: pick(READER_LAYOUTS, s.layout, d.layout),
    numbers: typeof s.numbers === "boolean" ? s.numbers : d.numbers,
    focus: typeof s.focus === "boolean" ? s.focus : d.focus,
    compare: typeof s.compare === "string" && /^[a-z0-9-]{2,20}$/.test(s.compare) ? s.compare : null,
    voiceUri: typeof s.voiceUri === "string" && s.voiceUri.length < 300 ? s.voiceUri : null,
    rate: typeof s.rate === "number" && s.rate >= 0.5 && s.rate <= 1.6 ? s.rate : d.rate,
    autoNext: typeof s.autoNext === "boolean" ? s.autoNext : d.autoNext,
  };
}

/** Validates untrusted data (storage or an imported file) into a safe ReaderData. */
export function parseReaderData(raw: unknown): ReaderData {
  const out = emptyReaderData();
  if (!isRecord(raw)) return out;

  const highlights: [string, ReaderData["highlights"][string], number][] = [];
  if (isRecord(raw.highlights)) {
    for (const [key, value] of Object.entries(raw.highlights)) {
      if (!VERSE_KEY.test(key) || !isRecord(value)) continue;
      const t = finite(value.t) ?? 1;
      if (!(HIGHLIGHT_COLORS as readonly unknown[]).includes(value.c)) continue;
      highlights.push([key, { c: value.c as HighlightColor, t }, t]);
    }
  }
  const notes: [string, ReaderData["notes"][string], number][] = [];
  if (isRecord(raw.notes)) {
    for (const [key, value] of Object.entries(raw.notes)) {
      if (!VERSE_KEY.test(key) || !isRecord(value) || typeof value.text !== "string") continue;
      const text = value.text.slice(0, LIMITS.noteText);
      if (!text.trim()) continue;
      const t = finite(value.t) ?? 1;
      notes.push([key, { text, t }, t]);
    }
  }
  const timed = (source: unknown, test: RegExp, max: number) => {
    const list: [string, number, number][] = [];
    if (isRecord(source)) {
      for (const [key, value] of Object.entries(source)) {
        const t = finite(value);
        if (t && test.test(key)) list.push([key, t, t]);
      }
    }
    return newest(list, max);
  };

  out.highlights = newest(highlights, LIMITS.highlights);
  out.notes = newest(notes, LIMITS.notes);
  out.bookmarks = timed(raw.bookmarks, VERSE_KEY, LIMITS.bookmarks);
  out.read = timed(raw.read, CHAPTER_KEY, LIMITS.read);
  out.days = timed(raw.days, DAY_KEY, LIMITS.days);
  out.settings = parseSettings(raw.settings);
  return out;
}

/** Merge an import into current data; the newer timestamp wins per entry. Settings are kept. */
export function mergeReaderData(base: ReaderData, incoming: ReaderData): ReaderData {
  const mergeMap = <T extends { t: number }>(a: Record<string, T>, b: Record<string, T>) => {
    const out = { ...a };
    for (const [key, value] of Object.entries(b)) if (!out[key] || out[key].t < value.t) out[key] = value;
    return out;
  };
  const mergeNum = (a: Record<string, number>, b: Record<string, number>) => {
    const out = { ...a };
    for (const [key, value] of Object.entries(b)) out[key] = Math.max(out[key] ?? 0, value);
    return out;
  };
  return parseReaderData({
    ...base,
    highlights: mergeMap(base.highlights, incoming.highlights),
    notes: mergeMap(base.notes, incoming.notes),
    bookmarks: mergeNum(base.bookmarks, incoming.bookmarks),
    read: mergeNum(base.read, incoming.read),
    days: mergeNum(base.days, incoming.days),
  });
}

export function serializeExport(data: ReaderData): string {
  return JSON.stringify({ app: "kids-bible", ...data }, null, 2);
}

export function parseImport(text: string): ReaderData | null {
  if (text.length > MAX_IMPORT_BYTES) return null;
  try {
    const raw: unknown = JSON.parse(text);
    if (!isRecord(raw) || raw.app !== "kids-bible") return null;
    return parseReaderData(raw);
  } catch {
    return null;
  }
}

export function dayKey(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Consecutive days read, ending today (or yesterday if today is not read yet). */
export function computeStreak(days: Record<string, number>, today = new Date()): number {
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!days[dayKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days[dayKey(cursor)]) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// --- store ---------------------------------------------------------------

const EMPTY = emptyReaderData();
let snapshot: ReaderData | null = null;
const listeners = new Set<() => void>();

function load(): ReaderData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? parseReaderData(JSON.parse(raw)) : emptyReaderData();
  } catch {
    return emptyReaderData();
  }
}

let watching = false;

/** Another tab may switch reader at any time, so this copy must never outlive what is stored. */
function watchOtherTabs(): void {
  if (watching || typeof window.addEventListener !== "function") return;
  watching = true;
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    snapshot = null;
    emit();
  });
}

export function getReaderData(): ReaderData {
  if (typeof window === "undefined") return EMPTY;
  snapshot ??= load();
  watchOtherTabs();
  return snapshot;
}

function emit() {
  for (const listener of listeners) listener();
}

export function updateReaderData(change: (data: ReaderData) => ReaderData): void {
  const next = parseReaderData(change(getReaderData()));
  snapshot = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: keep the in-memory copy for this session.
  }
  emit();
}

/** Puts another reader's notes, highlights and settings in place. */
export const replaceReaderData = (data: ReaderData): void => updateReaderData(() => data);

/** Forgets notes, highlights, bookmarks and reading history on this device. */
export function clearReaderData(): void {
  snapshot = emptyReaderData();
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage is blocked, so nothing was saved.
  }
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useReaderData(): ReaderData {
  return useSyncExternalStore(subscribe, getReaderData, () => EMPTY);
}

// --- actions -------------------------------------------------------------

export const setHighlight = (key: string, color: HighlightColor | null) =>
  updateReaderData((d) => {
    const highlights = { ...d.highlights };
    if (color) highlights[key] = { c: color, t: Date.now() };
    else delete highlights[key];
    return { ...d, highlights };
  });

export const setNote = (key: string, text: string) =>
  updateReaderData((d) => {
    const notes = { ...d.notes };
    if (text.trim()) notes[key] = { text: text.slice(0, LIMITS.noteText), t: Date.now() };
    else delete notes[key];
    return { ...d, notes };
  });

export const toggleVerseBookmark = (key: string) =>
  updateReaderData((d) => {
    const bookmarks = { ...d.bookmarks };
    if (bookmarks[key]) delete bookmarks[key];
    else bookmarks[key] = Date.now();
    return { ...d, bookmarks };
  });

export const markChapterRead = (slug: string, chapter: number) =>
  updateReaderData((d) => {
    const now = Date.now();
    return { ...d, read: { ...d.read, [chapterKey(slug, chapter)]: now }, days: { ...d.days, [dayKey()]: now } };
  });

export const updateSettings = (patch: Partial<ReaderSettings>) =>
  updateReaderData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
