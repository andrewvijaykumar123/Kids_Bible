"use client";

import {
  BookOpenText,
  Brain,
  Bookmark,
  Copy,
  Headphones,
  Highlighter,
  Image as ImageIcon,
  Moon,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Square,
  StickyNote,
  X,
} from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { HIGHLIGHT_COLORS, type HighlightColor } from "@/lib/reader-store";
import type { NarratorState } from "@/lib/narrator";
import { cn } from "@/lib/utils";

export function SpokenVerse({ text, start, end }: { text: string; start: number; end: number }) {
  if (end <= start || start >= text.length) return <>{text}</>;
  return (
    <>
      {text.slice(0, start)}
      <mark className="saying-word">{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
}

const SLEEP_OPTIONS = [0, 10, 20, 30] as const;
type Sleep = (typeof SLEEP_OPTIONS)[number];

/** Kept outside the bar, so moving to another chapter or book does not start the time again. */
let sleepTimer: { minutes: Sleep; until: number } = { minutes: 0, until: 0 };
const sleepLeft = (): Sleep => (sleepTimer.until > Date.now() ? sleepTimer.minutes : 0);

export function NarratorBar({
  state,
  rate,
  repeating,
  onToggle,
  onSkip,
  onStop,
  onRate,
  onRepeat,
  label,
}: {
  state: NarratorState;
  rate: number;
  repeating: boolean;
  onToggle: () => void;
  onSkip: (direction: -1 | 1) => void;
  onStop: () => void;
  onRate: (rate: number) => void;
  onRepeat: () => void;
  label: string;
}) {
  const [sleep, setSleep] = useState<Sleep>(sleepLeft);
  const chooseSleep = (minutes: Sleep) => {
    sleepTimer = { minutes, until: Date.now() + minutes * 60_000 };
    setSleep(minutes);
  };

  const rest = useEffectEvent(onStop);
  useEffect(() => {
    if (!sleep) return;
    const timer = window.setTimeout(() => {
      rest();
      setSleep(0);
    }, sleepTimer.until - Date.now());
    return () => window.clearTimeout(timer);
  }, [sleep]);

  if (state.status === "idle") return null;
  return (
    <div className="narrator-bar" role="region" aria-label="Narrator controls">
      <div className="narrator-meta">
        <span className="narrator-wave" aria-hidden data-paused={state.status === "paused"}>
          <i /><i /><i /><i />
        </span>
        <span>
          <strong>{label}</strong>
          <small>{state.verse ? `Verse ${state.verse}` : "Starting…"}</small>
        </span>
      </div>
      <div className="narrator-buttons">
        <button type="button" className="icon-button" onClick={() => onSkip(-1)} aria-label="Previous verse"><SkipBack size={17} /></button>
        <button type="button" className="icon-button narrator-main" onClick={onToggle} aria-label={state.status === "paused" ? "Resume" : "Pause"}>
          {state.status === "paused" ? <Play size={19} /> : <Pause size={19} />}
        </button>
        <button type="button" className="icon-button" onClick={() => onSkip(1)} aria-label="Next verse"><SkipForward size={17} /></button>
        <button type="button" className="icon-button" onClick={onStop} aria-label="Stop listening"><Square size={16} /></button>
      </div>
      <div className="narrator-extras">
        <label>
          <span className="sr-only">Speed</span>
          <select value={rate} onChange={(event) => onRate(Number(event.target.value))} aria-label="Reading speed">
            {[0.7, 0.85, 1, 1.15, 1.3].map((value) => (
              <option key={value} value={value}>{value}×</option>
            ))}
          </select>
        </label>
        <button type="button" className={cn("icon-button", repeating && "is-on")} aria-pressed={repeating} onClick={onRepeat} aria-label="Repeat this verse three times" title="Repeat verse">
          <Repeat size={16} />
        </button>
        <label className="narrator-sleep">
          <Moon size={15} aria-hidden />
          <select value={sleep} onChange={(event) => chooseSleep(Number(event.target.value) as Sleep)} aria-label="Sleep timer">
            {SLEEP_OPTIONS.map((value) => (
              <option key={value} value={value}>{value ? `${value} min` : "Off"}</option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}

export function SelectionToolbar({
  count,
  color,
  bookmarked,
  hasNote,
  onColor,
  onNote,
  onBookmark,
  onCopy,
  onShare,
  onListen,
  onDefine,
  onMemorize,
  onClose,
}: {
  count: number;
  color: HighlightColor | null;
  bookmarked: boolean;
  hasNote: boolean;
  onColor: (color: HighlightColor | null) => void;
  onNote: () => void;
  onBookmark: () => void;
  onCopy: () => void;
  onShare: () => void;
  onListen: () => void;
  onDefine: () => void;
  onMemorize: () => void;
  onClose: () => void;
}) {
  if (count === 0) return null;
  return (
    <div className="selection-toolbar" role="toolbar" aria-label={`${count} verse${count > 1 ? "s" : ""} selected`}>
      <div className="swatches" role="group" aria-label="Highlight colour">
        <Highlighter size={16} aria-hidden />
        {HIGHLIGHT_COLORS.map((value) => (
          <button
            key={value}
            type="button"
            className={cn("swatch", `swatch-${value}`, color === value && "is-active")}
            aria-label={color === value ? `Remove ${value} highlight` : `Highlight ${value}`}
            aria-pressed={color === value}
            onClick={() => onColor(color === value ? null : value)}
          />
        ))}
      </div>
      <button type="button" aria-label="Note" className={cn("tool", hasNote && "is-on")} onClick={onNote}><StickyNote size={16} /><span>Note</span></button>
      <button type="button" aria-label="Bookmark verse" className={cn("tool", bookmarked && "is-on")} aria-pressed={bookmarked} onClick={onBookmark}>
        <Bookmark size={16} fill={bookmarked ? "currentColor" : "none"} /><span>Mark</span>
      </button>
      <button type="button" aria-label="Define a word" className="tool" onClick={onDefine}><BookOpenText size={16} /><span>Define</span></button>
      <button type="button" aria-label="Listen from here" className="tool" onClick={onListen}><Headphones size={16} /><span>Listen</span></button>
      <button type="button" aria-label="Copy verse" className="tool" onClick={onCopy}><Copy size={16} /><span>Copy</span></button>
      <button type="button" aria-label="Make a verse card" className="tool" onClick={onShare}><ImageIcon size={16} /><span>Card</span></button>
      <button type="button" aria-label="Learn by heart" className="tool" onClick={onMemorize}><Brain size={16} /><span>Learn</span></button>
      <button type="button" className="icon-button" onClick={onClose} aria-label="Clear selection"><X size={16} /></button>
    </div>
  );
}
