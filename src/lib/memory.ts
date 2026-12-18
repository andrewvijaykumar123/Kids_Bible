import type { MemoryCard } from "@/content/types";
import { addDays } from "@/lib/gamify";

/** Days until a verse returns, by Leitner box. */
export const BOX_INTERVALS = [0, 1, 3, 7, 14] as const;
export const MAX_BOX = BOX_INTERVALS.length - 1;

export function newCard(today: string): MemoryCard {
  return { box: 0, due: today };
}

/** A correct recall moves up a box; a miss goes back to the start (box 1, due tomorrow). */
export function reviewCard(card: MemoryCard | undefined, correct: boolean, today: string): MemoryCard {
  const box = card?.box ?? 0;
  const nextBox = correct ? Math.min(MAX_BOX, box + 1) : Math.min(1, box);
  return { box: nextBox, due: addDays(today, BOX_INTERVALS[Math.max(1, nextBox)]) };
}

export function isDue(card: MemoryCard | undefined, today: string): boolean {
  return !card || card.due <= today;
}

export const LEVELS = ["Read it", "Fill in some words", "Fill in most words", "From memory"] as const;

/** Practice level for a box: higher boxes hide more of the verse. */
export function levelForBox(box: number): number {
  return Math.max(0, Math.min(LEVELS.length - 1, box));
}

const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu;

export interface VerseToken {
  text: string;
  /** True when this token is a word that can be hidden. */
  word: boolean;
  index: number;
}

export function tokenize(verse: string): VerseToken[] {
  const tokens: VerseToken[] = [];
  let last = 0;
  let index = 0;
  for (const match of verse.matchAll(WORD)) {
    const start = match.index ?? 0;
    if (start > last) tokens.push({ text: verse.slice(last, start), word: false, index: -1 });
    tokens.push({ text: match[0], word: true, index: index++ });
    last = start + match[0].length;
  }
  if (last < verse.length) tokens.push({ text: verse.slice(last), word: false, index: -1 });
  return tokens;
}

const RATIO = [0, 0.3, 0.6, 1] as const;

/** Deterministically picks which word indexes to hide so the same level always hides the same words. */
export function hiddenWords(wordCount: number, level: number, seed: number): Set<number> {
  const ratio = RATIO[Math.max(0, Math.min(RATIO.length - 1, level))];
  const target = Math.round(wordCount * ratio);
  if (target <= 0) return new Set();
  const order = Array.from({ length: wordCount }, (_, i) => i);
  let state = (seed >>> 0) || 1;
  for (let i = order.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return new Set(order.slice(0, target));
}

export function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/[’']/gu, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

export function seedFrom(id: string, box: number): number {
  let h = 2166136261;
  for (const ch of `${id}:${box}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** True when the typed words match the verse word-for-word, ignoring case and punctuation. */
export function checkRecall(expected: string, typed: string): boolean {
  const want = tokenize(expected).filter((t) => t.word).map((t) => normalizeWord(t.text));
  const got = tokenize(typed).filter((t) => t.word).map((t) => normalizeWord(t.text));
  return want.length === got.length && want.every((word, i) => word === got[i]);
}
