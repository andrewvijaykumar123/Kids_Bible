"use client";

import { Map as MapIcon } from "lucide-react";
import type { CSSProperties } from "react";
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

/** One deliberate palette: dawn gold through teal to twilight violet, deep enough for text in the light theme and bright enough on dark. */
export const ERA_TONES: readonly { day: string; night: string }[] = [
  { day: "#b8741a", night: "#f0b455" },
  { day: "#a8601f", night: "#ec9d5d" },
  { day: "#b04a30", night: "#ee8a6e" },
  { day: "#9a4a56", night: "#e58f9d" },
  { day: "#7e4f78", night: "#c99bd0" },
  { day: "#5a5694", night: "#a5a3ee" },
  { day: "#3f6396", night: "#86b0ee" },
  { day: "#2b7480", night: "#6fcbd6" },
  { day: "#2f7a62", night: "#76d1ac" },
  { day: "#4f7a34", night: "#a3d36f" },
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
  const largest = Math.max(1, ...counts.values());

  return (
    <section className="story-map" aria-label="Story map: the Bible from Creation to Revelation">
      <header className="story-map-head">
        <h2><MapIcon size={16} aria-hidden /> Journey through the Bible</h2>
        <p>Choose a chapter of the story. Tap it again to see everything.</p>
      </header>
      <ol className="story-map-track">
        {ERAS.map((era, index) => {
          const count = counts.get(era.id) ?? 0;
          const selected = active === era.id;
          return (
            <li key={era.id} style={{ "--era-day": ERA_TONES[index].day, "--era-night": ERA_TONES[index].night } as CSSProperties}>
              <button
                type="button"
                className={cn("era-node", selected && "is-active")}
                aria-pressed={selected}
                onClick={() => onSelect(selected ? "all" : era.id)}
              >
                <span className="era-index" aria-hidden>{String(index + 1).padStart(2, "0")}</span>
                <strong className="era-title">{era.label}</strong>
                <small className="era-years">{era.years}</small>
                <span className="era-count">
                  <b>{count}</b> {count === 1 ? "story" : "stories"}
                </span>
                <span className="era-share" aria-hidden>
                  <i style={{ width: `${Math.max(6, Math.round((count / largest) * 100))}%` }} />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}