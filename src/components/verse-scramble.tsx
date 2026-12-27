"use client";

import { RotateCcw, Shuffle } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { GamesLink } from "@/components/games/game-ui";
import { useProfile } from "@/components/profile-provider";
import { SCRIPTURES } from "@/content/scriptures";
import { celebrate } from "@/lib/celebrate";
import { buildScramble, isNextWord, type ScrambleTile } from "@/lib/scramble";
import { isLittleAge, starsForMisses } from "@/lib/games";
import { tokenize } from "@/lib/memory";
import { feedback } from "@/lib/sfx";
import { cn } from "@/lib/utils";

/** Tap the words in order to rebuild a verse. No timer and no penalty for a wrong tap. */
export function VerseScramble() {
  const { profile, ready, finishGame } = useProfile();
  const little = isLittleAge(profile?.ageId ?? "9-12");
  // Long verses are too much to rebuild for the youngest readers.
  const verses = useMemo(
    () => (little ? SCRIPTURES.filter((item) => tokenize(item.text).filter((token) => token.word).length <= 14) : SCRIPTURES),
    [little],
  );
  const [index, setIndex] = useState(0);
  const [seed, setSeed] = useState(1);
  const [placed, setPlaced] = useState<ScrambleTile[]>([]);
  const [misses, setMisses] = useState(0);
  const [nudge, setNudge] = useState<number | null>(null);

  const verse = verses[index % verses.length];
  const round = useMemo(() => buildScramble(verse.text, seed + index * 97), [verse.text, seed, index]);

  if (!ready || !profile) return <div className="content-loading" role="status">Shuffling the words…</div>;

  const done = placed.length === round.answer.length;
  const remaining = round.bank.filter((tile) => !placed.some((p) => p.id === tile.id));

  const tap = (tile: ScrambleTile) => {
    if (done) return;
    if (!isNextWord(round, placed.length, tile)) {
      feedback("oops");
      setNudge(tile.id);
      setMisses(misses + 1);
      return;
    }
    feedback("chime");
    setNudge(null);
    const next = [...placed, tile];
    setPlaced(next);
    if (next.length === round.answer.length) {
      finishGame("scramble", starsForMisses(misses, round.answer.length / 2));
      celebrate();
    }
  };

  const restart = () => {
    setPlaced([]);
    setNudge(null);
    setMisses(0);
    setSeed((s) => s + 1);
  };

  const nextVerse = () => {
    setIndex((i) => i + 1);
    setMisses(0);
    setPlaced([]);
    setNudge(null);
  };

  return (
    <div className="scramble-page">
      <GamesLink />
      <span className="eyebrow"><Shuffle size={14} /> Verse scramble</span>
      <h1>{verse.reference}</h1>
      <p className="scramble-lead">Tap the words in the right order to put the verse back together.</p>

      <p className="scramble-built" aria-live="polite">
        {placed.length === 0 ? <span className="scramble-empty">Your verse appears here</span> : placed.map((t) => t.text).join(" ")}
      </p>

      {done ? (
        <div className="scramble-done" role="status">
          <p>Well done! You put the whole verse together.</p>
          <div className="scramble-actions">
            <button type="button" className="button button-primary" onClick={nextVerse}>Next verse</button>
            <button type="button" className="button button-soft" onClick={restart}><RotateCcw size={16} aria-hidden="true" /> Again</button>
            <Link className="button button-soft" href="/memory">Learn it by heart</Link>
          </div>
        </div>
      ) : (
        <>
          <ul className="scramble-bank">
            {remaining.map((tile) => (
              <li key={tile.id}>
                <button type="button" className={cn("scramble-tile", nudge === tile.id && "is-wrong")} onClick={() => tap(tile)}>
                  {tile.text}
                </button>
              </li>
            ))}
          </ul>
          <div className="scramble-actions">
            <button type="button" className="button button-soft" onClick={restart}><RotateCcw size={16} aria-hidden="true" /> Shuffle again</button>
            <button type="button" className="button button-soft" onClick={() => setPlaced(placed.slice(0, -1))} disabled={placed.length === 0}>Undo</button>
          </div>
        </>
      )}
    </div>
  );
}
