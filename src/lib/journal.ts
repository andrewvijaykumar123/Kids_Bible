import type { JournalEntry, JournalKind } from "@/content/types";
import { MAX_JOURNAL, MAX_JOURNAL_TEXT } from "@/lib/profile-extras";

export const JOURNAL_KINDS: readonly { id: JournalKind; label: string; emoji: string; prompt: string }[] = [
  { id: "prayer", label: "Prayer", emoji: "🙏", prompt: "Dear God, …" },
  { id: "thanks", label: "Thank you", emoji: "💛", prompt: "Thank you God for …" },
  { id: "wonder", label: "I wonder", emoji: "✨", prompt: "I wonder why …" },
];

export function newEntry(kind: JournalKind, text: string, ref = "", now = new Date()): JournalEntry | null {
  const clean = text.trim().slice(0, MAX_JOURNAL_TEXT);
  if (!clean) return null;
  const id = `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  return { id, kind, text: clean, at: now.toISOString(), answered: false, ref: ref.trim().slice(0, 60) };
}

/** Newest first, capped so storage stays small. */
export function addEntry(list: readonly JournalEntry[], entry: JournalEntry): JournalEntry[] {
  return [entry, ...list].slice(0, MAX_JOURNAL);
}

export function toggleAnswered(list: readonly JournalEntry[], id: string): JournalEntry[] {
  return list.map((entry) => (entry.id === id ? { ...entry, answered: !entry.answered } : entry));
}

export function removeEntry(list: readonly JournalEntry[], id: string): JournalEntry[] {
  return list.filter((entry) => entry.id !== id);
}
