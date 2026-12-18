"use client";

import { ArrowRight, Check, Lightbulb, RotateCcw, Star, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { getAgeBand } from "@/content/ages";
import { QUIZ_QUESTIONS } from "@/content/quiz/questions";
import type { QuizAnswer, QuizProgress } from "@/content/quiz/types";
import { celebrate } from "@/lib/celebrate";
import { track } from "@/lib/analytics";
import {
  applySession,
  buildSession,
  loadQuizProgress,
  questionsFor,
  saveQuizProgress,
  scoreAnswer,
  shuffledOptions,
  summarise,
} from "@/lib/quiz";
import { feedback } from "@/lib/sfx";
import { cn } from "@/lib/utils";

type Phase = "intro" | "play" | "done";

function Stars({ count }: { count: number }) {
  return (
    <span className="quiz-stars" role="img" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((n) => (
        <Star key={n} size={30} fill={n <= count ? "currentColor" : "none"} data-on={n <= count} aria-hidden="true" />
      ))}
    </span>
  );
}

/** Solo Scripture quiz. Gentle by design: two tries, hints, no timers and no rankings. */
export function QuizGame() {
  const { profile, ready, addMoment } = useProfile();
  const ageId = profile?.ageId ?? "9-12";
  const [progress, setProgress] = useState<QuizProgress>(() =>
    typeof window === "undefined" ? {} : loadQuizProgress(),
  );
  const [phase, setPhase] = useState<Phase>("intro");
  const [round, setRound] = useState(0);
  const [session, setSession] = useState(() => buildSession([], []));
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [wrong, setWrong] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [hint, setHint] = useState(false);

  const pool = useMemo(() => questionsFor(QUIZ_QUESTIONS, ageId), [ageId]);
  const question = session[round];
  const shown = useMemo(() => (question ? shuffledOptions(question) : null), [question]);
  const age = getAgeBand(ageId);
  const mine = progress[ageId];

  if (!ready || !profile) {
    return <div className="content-loading" role="status">Preparing the quiz…</div>;
  }

  const start = () => {
    setSession(buildSession(pool, mine?.mastered ?? []));
    setRound(0);
    setAnswers([]);
    setWrong([]);
    setPicked(null);
    setHint(false);
    setPhase("play");
  };

  const choose = (index: number) => {
    if (!question || !shown || picked !== null || wrong.includes(index)) return;
    if (index === shown.answer) {
      feedback("chime");
      setPicked(index);
      return;
    }
    feedback("oops");
    const next = [...wrong, index];
    setWrong(next);
    if (next.length >= 2) setPicked(shown.answer);
  };

  const advance = () => {
    if (!question) return;
    const attempt = wrong.length + 1;
    const first = wrong.length === 0;
    const record: QuizAnswer = {
      questionId: question.id,
      correctFirstTry: first,
      hintUsed: hint,
      points: wrong.length >= 2 ? 0 : scoreAnswer(attempt, hint),
    };
    const nextAnswers = [...answers, record];
    setAnswers(nextAnswers);
    setWrong([]);
    setPicked(null);
    setHint(false);
    if (round + 1 < session.length) {
      setRound(round + 1);
      return;
    }
    const updated = applySession(progress, ageId, nextAnswers);
    setProgress(updated);
    saveQuizProgress(updated);
    addMoment();
    track("quiz_completed", ageId);
    if (summarise(nextAnswers).stars === 3) celebrate();
    setPhase("done");
  };

  if (phase === "intro" || pool.length === 0) {
    return (
      <div className="quiz-page">
        <span className="eyebrow">Quiz time</span>
        <h1>How much do you remember?</h1>
        <p className="quiz-lead">
          Six gentle questions for {age.years}. You get two tries and a hint. There are no timers,
          and nobody else sees your score.
        </p>
        {mine && (
          <p className="quiz-best">
            Played {mine.sessions} time{mine.sessions === 1 ? "" : "s"}. Best score: {mine.bestPoints}.
          </p>
        )}
        <button type="button" className="button button-primary" onClick={start} disabled={pool.length === 0}>
          {mine ? "Play again" : "Start the quiz"} <ArrowRight size={18} aria-hidden="true" />
        </button>
        <p className="quiz-other"><Link className="text-link" href="/scramble">Try Verse Scramble</Link></p>
      </div>
    );
  }

  if (phase === "done") {
    const result = summarise(answers);
    return (
      <div className="quiz-page quiz-done" role="status">
        <Stars count={result.stars} />
        <h1>{result.stars === 3 ? "Wonderful!" : result.stars === 2 ? "Well done!" : "Good try!"}</h1>
        <p className="quiz-lead">
          You got {result.correct} of {result.total} on the first try and earned {result.points} points.
          {result.bestStreak > 1 ? ` Your best run was ${result.bestStreak} in a row.` : ""}
        </p>
        <div className="quiz-actions">
          <button type="button" className="button button-primary" onClick={start}>
            <RotateCcw size={17} aria-hidden="true" /> Play again
          </button>
          <Link className="button button-soft" href="/stories">Read a story</Link>
        </div>
      </div>
    );
  }

  if (!question || !shown) return null;
  const revealed = picked !== null;

  return (
    <div className="quiz-page">
      <div className="quiz-progress" role="progressbar" aria-valuemin={1} aria-valuemax={session.length} aria-valuenow={round + 1} aria-label="Question progress">
        <span style={{ width: `${((round + 1) / session.length) * 100}%` }} />
      </div>
      <p className="quiz-count">Question {round + 1} of {session.length} · {question.scripture}</p>
      {question.emoji && <p className="quiz-emoji" aria-hidden="true">{question.emoji}</p>}
      <h1 className="quiz-prompt">{question.prompt}</h1>

      <ul className="quiz-options">
        {shown.options.map((option, index) => {
          const isRight = revealed && index === shown.answer;
          const isWrong = wrong.includes(index);
          return (
            <li key={option}>
              <button
                type="button"
                className={cn("quiz-option", isRight && "is-right", isWrong && "is-wrong")}
                disabled={revealed || isWrong}
                onClick={() => choose(index)}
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
        {wrong.length > 0 && !revealed && <p>Not quite. Try once more.</p>}
        {hint && question.hint && !revealed && <p className="quiz-hint">Hint: {question.hint}</p>}
        {revealed && (
          <>
            <p className="quiz-explain">{question.explanation}</p>
            <button type="button" className="button button-primary" onClick={advance}>
              {round + 1 < session.length ? "Next question" : "See my stars"} <ArrowRight size={18} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {!revealed && question.hint && !hint && (
        <button type="button" className="button button-soft quiz-hint-button" onClick={() => setHint(true)}>
          <Lightbulb size={16} aria-hidden="true" /> Show a hint
        </button>
      )}
    </div>
  );
}
