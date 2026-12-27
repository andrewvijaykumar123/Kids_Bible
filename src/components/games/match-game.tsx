"use client";

import { useEffect, useRef, useState } from "react";
import { ForReader, GameDone, GamesLink } from "@/components/games/game-ui";
import { useProfile } from "@/components/profile-provider";
import { BIBLE_PAIRS } from "@/content/games/pairs";
import type { AgeId } from "@/content/types";
import { celebrate } from "@/lib/celebrate";
import { buildDeck, isLittleAge, starsForMisses } from "@/lib/games";
import { feedback } from "@/lib/sfx";

const LOOK_MS = 1100;

function Board({ ageId }: { ageId: AgeId }) {
  const { finishGame } = useProfile();
  const [deck, setDeck] = useState(() => buildDeck(BIBLE_PAIRS, ageId));
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pairs = deck.length / 2;
  // Every pair has to be met before it can be remembered, so some misses are free.
  const stars = starsForMisses(Math.max(0, misses - Math.floor(pairs / 2)), pairs);

  const restart = () => {
    window.clearTimeout(timer.current);
    setDeck(buildDeck(BIBLE_PAIRS, ageId));
    setOpen([]);
    setFound([]);
    setMisses(0);
    setMessage("");
    setDone(false);
  };

  const turn = (index: number) => {
    const card = deck[index];
    if (open.includes(index) || found.includes(card.pairId)) return;
    // Tapping on while two cards are still showing turns them back straight away.
    window.clearTimeout(timer.current);
    if (open.length !== 1) {
      feedback("tap");
      setOpen([index]);
      return;
    }
    const other = deck[open[0]];
    if (other.pairId === card.pairId) {
      feedback("chime");
      const next = [...found, card.pairId];
      setFound(next);
      setOpen([]);
      setMessage(BIBLE_PAIRS.find((pair) => pair.id === card.pairId)?.fact ?? "");
      if (next.length === pairs) {
        finishGame("match", stars);
        if (stars === 3) celebrate();
        timer.current = window.setTimeout(() => setDone(true), 1600);
      }
      return;
    }
    feedback("tap");
    setOpen([open[0], index]);
    setMisses(misses + 1);
    setMessage("Not a pair this time. Remember where they are.");
    timer.current = window.setTimeout(() => setOpen([]), LOOK_MS);
  };

  if (done) {
    return (
      <GameDone stars={stars} onAgain={restart}>
        <p>You found all {pairs} pairs.</p>
      </GameDone>
    );
  }

  return (
    <div className="quiz-page">
      <GamesLink />
      <span className="eyebrow">Matching pairs</span>
      <h1>Find the friends</h1>
      <p className="quiz-lead">
        {isLittleAge(ageId) ? "Turn over two cards. Can you find two the same?" : "Match each person with their part in the story."}
      </p>
      <ul className="match-grid">
        {deck.map((card, index) => {
          const matched = found.includes(card.pairId);
          const shown = matched || open.includes(index);
          return (
            <li key={card.key}>
              <button
                type="button"
                className="match-card"
                data-shown={shown}
                data-matched={matched}
                aria-disabled={matched}
                aria-label={shown ? `Card ${index + 1}: ${card.label}${matched ? ", found" : ""}` : `Card ${index + 1}, face down`}
                onClick={() => turn(index)}
              >
                {shown ? (
                  <>
                    {card.emoji && <span className="match-emoji" aria-hidden="true">{card.emoji}</span>}
                    <strong>{card.label}</strong>
                  </>
                ) : (
                  <span className="match-back" aria-hidden="true">✦</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="quiz-feedback" role="status">{message || `${found.length} of ${pairs} pairs found`}</p>
    </div>
  );
}

export function MatchGame() {
  return <ForReader>{(ageId) => <Board key={ageId} ageId={ageId} />}</ForReader>;
}
