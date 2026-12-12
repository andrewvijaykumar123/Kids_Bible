"use client";

import { Fragment, useMemo } from "react";
import {
  GLOSSARY_PATTERN,
  getGlossaryEntry,
  type GlossaryEntry,
} from "@/content/bible/glossary";

export function VerseText({
  text,
  onSelect,
}: {
  text: string;
  onSelect: (entry: GlossaryEntry) => void;
}) {
  const parts = useMemo(() => text.split(GLOSSARY_PATTERN), [text]);

  return (
    <>
      {parts.map((part, index) => {
        const entry = getGlossaryEntry(part);
        if (!entry) return <Fragment key={index}>{part}</Fragment>;
        return (
          <button
            className="glossary-word"
            type="button"
            key={`${entry.id}-${index}`}
            onClick={() => onSelect(entry)}
            aria-label={`What does ${part} mean?`}
          >
            {part}
          </button>
        );
      })}
    </>
  );
}
