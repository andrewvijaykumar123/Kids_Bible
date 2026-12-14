"use client";

import { Map as MapIcon } from "lucide-react";
import { bibleOrderKey } from "@/content/stories/catalog";
import type { StoryCatalogEntry } from "@/content/stories/catalog-types";
import { cn } from "@/lib/utils";

interface Era {
  id: string;
  label: string;
  years: string;
  from: string;
  to: string;
}

export const ERAS: readonly Era[] = [
  { id: "beginnings", label: "Beginnings", years: "Creation to Babel", from: "Genesis 1:1", to: "Genesis 11:99" },
  { id: "patriarchs", label: "Patriarchs", years: "Abraham to Joseph", from: "Genesis 12:1", to: "Genesis 99:99" },
  { id: "exodus", label: "Exodus & Wilderness", years: "Moses", from: "Exodus 1:1", to: "Deuteronomy 99:99" },
  { id: "land", label: "Land & Judges", years: "Joshua to Ruth", from: "Joshua 1:1", to: "Ruth 99:99" },
  { id: "kings", label: "Kings", years: "Samuel to the Exile", from: "1 Samuel 1:1", to: "2 Chronicles 99:99" },
  { id: "return", label: "Return", years: "Ezra to Esther", from: "Ezra 1:1", to: "Esther 99:99" },
  { id: "wisdom", label: "Wisdom & Prophets", years: "Job to Malachi", from: "Job 1:1", to: "Malachi 99:99" },
  { id: "jesus", label: "Jesus", years: "The Gospels", from: "Matthew 1:1", to: "John 99:99" },
  { id: "church", label: "The Early Church", years: "Acts", from: "Acts 1:1", to: "Acts 99:99" },
  { id: "letters", label: "Letters & Revelation", years: "Romans to Revelation", from: "Romans 1:1", to: "Revelation 99:99" },
];

const RANGES = ERAS.map((era) => [era.id, bibleOrderKey(era.from), bibleOrderKey(era.to)] as const);

/** The era a story belongs to; stories outside the 66 books (for example Tobit) have none. */
export function eraOf(story: Pick<StoryCatalogEntry, "scripture">): string | null {
  const key = bibleOrderKey(story.scripture);
  return RANGES.find(([, from, to]) => key >= from && key <= to)?.[0] ?? null;
}

export function StoryMap({
  stories,
  active,
  onSelect,
}: {
  stories: readonly StoryCatalogEntry[];
  active: string;
  onSelect: (id: string) => void;
}) {
  const counts = new Map<string, number>();
  for (const story of stories) {
    const era = eraOf(story);
    if (era) counts.set(era, (counts.get(era) ?? 0) + 1);
  }

  return (
    <section className="story-map" aria-label="Story map: the Bible from Creation to Revelation">
      <h2><MapIcon size={16} aria-hidden /> Story Map</h2>
      <ol className="story-map-track">
        {ERAS.map((era, index) => (
          <li key={era.id}>
            <button
              type="button"
              className={cn("era-node", active === era.id && "is-active")}
              aria-pressed={active === era.id}
              onClick={() => onSelect(active === era.id ? "all" : era.id)}
              style={{ animationDelay: `${index * 40}ms` }}
            >
              <span className="era-dot" aria-hidden>{counts.get(era.id) ?? 0}</span>
              <strong>{era.label}</strong>
              <small>{era.years}</small>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
