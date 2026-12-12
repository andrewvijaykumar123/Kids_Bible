"use client";

import { BookOpenText, X } from "lucide-react";
import { useEffect } from "react";
import { AiWordHelp } from "@/components/ai/ai-word-help";
import type { GlossaryEntry } from "@/content/bible/glossary";
import type { AgeId, ReadingTier } from "@/content/types";

export function GlossaryPanel({
  entry,
  tier,
  ageId,
  aiContext,
  onClose,
}: {
  entry: GlossaryEntry;
  tier: ReadingTier;
  ageId: AgeId;
  aiContext?: { bookSlug: string; chapter: number; verse: number };
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <aside className="glossary-panel" role="dialog" aria-label={`${entry.term} meaning`}>
      <span className="glossary-panel-icon"><BookOpenText size={18} /></span>
      <div>
        <span className="eyebrow">A word to know</span>
        <h2>{entry.term}</h2>
        <p>{tier === "little" ? entry.little : entry.definition}</p>
        {aiContext && (
          <AiWordHelp
            word={entry.term}
            bookSlug={aiContext.bookSlug}
            chapter={aiContext.chapter}
            verse={aiContext.verse}
            ageId={ageId}
          />
        )}
      </div>
      <button className="icon-button" type="button" onClick={onClose} aria-label="Close word help">
        <X size={18} />
      </button>
    </aside>
  );
}

export function ChapterGlossary({
  entries,
  tier,
  onSelect,
}: {
  entries: readonly GlossaryEntry[];
  tier: ReadingTier;
  onSelect: (entry: GlossaryEntry) => void;
}) {
  if (entries.length === 0) return null;

  return (
    <details className="chapter-glossary">
      <summary>Words to know in this chapter <span>{entries.length}</span></summary>
      <div className="chapter-glossary-list">
        {entries.map((entry) => (
          <button key={entry.id} type="button" onClick={() => onSelect(entry)}>
            <strong>{entry.term}</strong>
            <span>{tier === "little" ? entry.little : entry.definition}</span>
          </button>
        ))}
      </div>
    </details>
  );
}
