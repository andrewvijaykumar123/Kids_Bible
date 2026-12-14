"use client";

import { ArrowRight, Check, Flame, Lightbulb, Sparkles, Star, Volume2, X } from "lucide-react";
import type { QuizQuestion } from "@/content/quiz/types";
import { cn } from "@/lib/utils";

const KIND_LABELS: Record<QuizQuestion["kind"], string> = {
  recall: "Remember",
  meaning: "Wonder",
  sequence: "Order it",
  application: "Live it",
  context: "Go deeper",
  interpretation: "Interpret",
};

export function QuizRound({
  question,
  index,
  total,
  points,
  streak,
  ageId,
  selected,
  wrongOptions,
  feedback,
  hintUsed,
  attempts,
  onAnswer,
  onHint,
  onNext,
  onExit,
}: {
  question: QuizQuestion;
  index: number;
  total: number;
  points: number;
  streak: number;
  ageId: string;
  selected: number | null;
  wrongOptions: readonly number[];
  feedback: "idle" | "wrong" | "correct";
  hintUsed: boolean;
  attempts: number;
  onAnswer: (index: number) => void;
  onHint: () => void;
  onNext: () => void;
  onExit: () => void;
}) {
  const progress = Math.round((index / total) * 100);
  const showHint = Boolean(question.hint) && (hintUsed || feedback === "wrong");

  const readAloud = () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      `${question.prompt} ${question.options.map((option, optionIndex) => `${String.fromCharCode(65 + optionIndex)}. ${option}`).join(" ")}`,
    );
    utterance.lang = "en-US";
    utterance.rate = ageId === "3-5" ? 0.82 : ageId === "6-8" ? 0.9 : 1;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="quiz-shell quiz-round">
      <header className="quiz-round-header">
        <button className="quiz-quiet-button" type="button" onClick={onExit}>
          <X size={16} /> Leave quest
        </button>
        <div className="quiz-round-stats">
          <span><Sparkles size={14} /> {points} pts</span>
          {streak > 0 && <span className="quiz-streak"><Flame size={14} /> {streak} streak</span>}
        </div>
      </header>

      <div className="quiz-progress-wrap" aria-label={`Question ${index + 1} of ${total}`}>
        <div className="quiz-progress-track">
          <span style={{ width: `${progress}%` }} />
        </div>
        <span>Question {index + 1} of {total}</span>
      </div>

      <article className="quiz-card">
        <div className="quiz-card-top">
          <span className="quiz-kind">{KIND_LABELS[question.kind]}</span>
          <span className="quiz-topic">{question.topic}</span>
        </div>

        <div className="quiz-visual" aria-hidden="true">
          <span>{question.emoji ?? "✦"}</span>
          <button className="quiz-read-button" type="button" onClick={readAloud}>
            <Volume2 size={16} /> Read aloud
          </button>
        </div>

        <h1 className="quiz-question">{question.prompt}</h1>
        <p className="quiz-reference">{question.scripture} · WEB</p>

        <div className="quiz-options" role="group" aria-label="Answer choices">
          {question.options.map((option, optionIndex) => {
            const correct = feedback === "correct" && optionIndex === question.answer;
            const wrong = wrongOptions.includes(optionIndex) || (feedback === "wrong" && selected === optionIndex);
            return (
              <button
                key={option}
                type="button"
                className={cn(
                  "quiz-option",
                  selected === optionIndex && "is-selected",
                  correct && "is-correct",
                  wrong && "is-wrong",
                )}
                disabled={feedback === "correct" || wrongOptions.includes(optionIndex)}
                aria-pressed={selected === optionIndex}
                onClick={() => onAnswer(optionIndex)}
              >
                <span className="quiz-option-letter">
                  {correct ? <Check size={16} /> : wrong ? <X size={16} /> : String.fromCharCode(65 + optionIndex)}
                </span>
                <span>{option}</span>
              </button>
            );
          })}
        </div>

        {showHint && (
          <div className="quiz-hint">
            <Lightbulb size={17} />
            <p>{question.hint}</p>
          </div>
        )}

        {feedback === "wrong" && (
          <p className="quiz-try-again" role="status">
            Not quite — try another answer. You can keep going.
          </p>
        )}

        {feedback === "correct" && (
          <div className="quiz-feedback" role="status">
            <span className="quiz-feedback-icon"><Star size={18} /></span>
            <div>
              <strong>{attempts === 0 ? "Beautifully done." : "You found it."}</strong>
              <p>{question.explanation}</p>
            </div>
          </div>
        )}

        <div className="quiz-card-actions">
          {feedback !== "correct" && question.hint && (
            <button
              className="button button-soft"
              type="button"
              onClick={onHint}
              disabled={hintUsed}
            >
              <Lightbulb size={16} /> {hintUsed ? "Hint open" : "Need a hint?"}
            </button>
          )}
          {feedback === "correct" && (
            <button className="button button-primary quiz-next" type="button" onClick={onNext}>
              {index + 1 >= total ? "See my results" : "Next question"} <ArrowRight size={17} />
            </button>
          )}
        </div>
      </article>
    </div>
  );
}
