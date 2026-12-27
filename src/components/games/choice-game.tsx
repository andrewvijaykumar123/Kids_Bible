"use client";

import { ArrowRight, Check, Lightbulb, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { GameDone, GamesLink, SpeakButton, useRoundFocus } from "@/components/games/game-ui";
import { useProfile } from "@/components/profile-provider";
import type { GameId } from "@/content/types";
import { celebrate } from "@/lib/celebrate";
import { BLANK, type ChoiceRound } from "@/lib/games";
import { starsFor } from "@/lib/quiz";
import { feedback } from "@/lib/sfx";
import { cn } from "@/lib/utils";

/** Five gentle rounds of "pick the right one": two tries, extra clues, no timer and no ranking. */
export function ChoiceGame({ id, build, clueLabel }: { id: GameId; build: () => ChoiceRound[]; clueLabel: string }) {
  const { finishGame } = useProfile();
  const [rounds, setRounds] = useState(build);
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [clues, setClues] = useState(0);
  const [first, setFirst] = useState(0);
  const [done, setDone] = useState(false);
  const heading = useRoundFocus<HTMLHeadingElement>(index);
  const round = rounds[index];

  const restart = () => {
    setRounds(build());
    setIndex(0);
    setWrong([]);
    setSolved(false);
    setClues(0);
    setFirst(0);
    setDone(false);
  };

  if (done) {
    return (
      <GameDone stars={starsFor(first, rounds.length)} onAgain={restart}>
        <p>You got {first} of {rounds.length} on the first try.</p>
      </GameDone>
    );
  }
  if (!round) return null;

  const choose = (option: number) => {
    if (solved || wrong.includes(option)) return;
    if (option === round.answer) {
      feedback("chime");
      setSolved(true);
      if (wrong.length === 0) setFirst(first + 1);
      return;
    }
    feedback("oops");
    const next = [...wrong, option];
    setWrong(next);
    setClues(Math.min(round.clues.length, clues + 1));
    if (next.length >= 2) setSolved(true);
  };

  const advance = () => {
    if (index + 1 < rounds.length) {
      setIndex(index + 1);
      setWrong([]);
      setSolved(false);
      setClues(0);
      return;
    }
    const stars = starsFor(first, rounds.length);
    finishGame(id, stars);
    if (stars === 3) celebrate();
    setDone(true);
  };

  const shownClues = round.clues.slice(0, clues);
  const spoken = `${[round.prompt, ...shownClues].join(" ").replace(BLANK, "blank")} ${round.options.join(", or ")}?`;

  return (
    <div className="quiz-page">
      <GamesLink />
      <div className="quiz-progress" role="progressbar" aria-valuemin={1} aria-valuemax={rounds.length} aria-valuenow={index + 1} aria-label="Round progress">
        <span style={{ width: `${((index + 1) / rounds.length) * 100}%` }} />
      </div>
      <p className="quiz-count">Round {index + 1} of {rounds.length} · {round.kicker}</p>
      <h1 className="quiz-prompt" ref={heading} tabIndex={-1}>{round.prompt.replace(BLANK, " _____ ").replace(/ {2,}/gu, " ")}</h1>
      <div aria-live="polite">
        {shownClues.map((clue) => <p key={clue} className="quiz-hint">{clue}</p>)}
      </div>

      <ul className="quiz-options">
        {round.options.map((option, optionIndex) => {
          const isRight = solved && optionIndex === round.answer;
          const isWrong = wrong.includes(optionIndex);
          return (
            <li key={option}>
              <button
                type="button"
                className={cn("quiz-option", isRight && "is-right", isWrong && "is-wrong")}
                disabled={solved || isWrong}
                onClick={() => choose(optionIndex)}
              >
                <span>{option}</span>
                {isRight && <Check size={20} aria-hidden="true" />}
                {isWrong && <X size={20} aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="quiz-feedback" aria-live="polite">
        {wrong.length > 0 && !solved && <p>Not quite. Try once more.</p>}
        {solved && <p className="quiz-explain">{wrong.length >= 2 ? "Good trying. It is " : "Yes! "}{round.explanation}</p>}
      </div>
      <div className="quiz-actions">
        {solved ? (
          <>
            <button type="button" className="button button-primary" onClick={advance}>
              {index + 1 < rounds.length ? "Next round" : "See my stars"} <ArrowRight size={18} aria-hidden="true" />
            </button>
            {round.slug && <Link className="button button-soft" href={`/stories/${round.slug}`}>Read the story</Link>}
          </>
        ) : (
          <>
            {clues < round.clues.length && (
              <button type="button" className="button button-soft" onClick={() => setClues(clues + 1)}>
                <Lightbulb size={16} aria-hidden="true" /> {clueLabel}
              </button>
            )}
            <SpeakButton text={spoken} />
          </>
        )}
      </div>
    </div>
  );
}
