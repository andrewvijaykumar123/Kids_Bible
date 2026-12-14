"use client";

import { ArrowRight, Check, Clock3, ShieldCheck, Sparkles, Volume2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { RankedResult, RankedSession } from "@/lib/quiz-api";
import { submitRankedSession } from "@/lib/quiz-api";
import type { RankedAnswerInput } from "../../../shared/ranked";

interface SavedRound {
  answers: RankedAnswerInput[];
  index: number;
  idempotencyKey: string;
}

function storageKey(sessionId: string): string {
  return `kids-bible:ranked:${sessionId}`;
}

function restore(sessionId: string): SavedRound | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey(sessionId));
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<SavedRound>;
    if (
      !Array.isArray(value.answers) ||
      typeof value.index !== "number" ||
      typeof value.idempotencyKey !== "string"
    ) {
      return null;
    }
    return {
      answers: value.answers
        .filter(
          (answer): answer is RankedAnswerInput =>
            Boolean(
              answer &&
                typeof answer.questionId === "string" &&
                typeof answer.selected === "number",
            ),
        )
        .slice(0, 20),
      index: Math.max(0, Math.min(19, Math.round(value.index))),
      idempotencyKey: value.idempotencyKey,
    };
  } catch {
    return null;
  }
}

export function RankedRound({
  session,
  alias,
  onExit,
  onSubmitted,
}: {
  session: RankedSession;
  alias: string;
  onExit: () => void;
  onSubmitted: (result: RankedResult) => void;
}) {
  const saved = useMemo(() => restore(session.id), [session.id]);
  const [answers, setAnswers] = useState<RankedAnswerInput[]>(saved?.answers ?? []);
  const [index, setIndex] = useState(saved?.index ?? 0);
  const [selected, setSelected] = useState<number | null>(null);
  const [idempotencyKey] = useState(saved?.idempotencyKey ?? crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const question = session.questions[index];
  const finished = index >= session.questions.length;

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(
        storageKey(session.id),
        JSON.stringify({ answers, index, idempotencyKey } satisfies SavedRound),
      );
    } catch {
      // The round remains playable in memory when storage is unavailable.
    }
  }, [answers, idempotencyKey, index, session.id]);

  const choose = (optionIndex: number) => {
    if (submitting || !question) return;
    setSelected(optionIndex);
  };

  const advance = () => {
    if (selected === null || !question) return;
    const byId = new Map(
      [...answers.filter((answer) => answer.questionId !== question.id), {
        questionId: question.id,
        selected,
      }].map((answer) => [answer.questionId, answer]),
    );
    const ordered = session.questions
      .map((item) => byId.get(item.id))
      .filter((answer): answer is RankedAnswerInput => Boolean(answer));
    setAnswers(ordered);
    setSelected(null);
    setIndex((value) => value + 1);
  };

  const submit = async () => {
    if (submitting) return;
    if (answers.length !== session.questions.length) {
      setError("Answer every question before sending your challenge.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const response = await submitRankedSession(session.id, answers, idempotencyKey);
      try {
        window.sessionStorage.removeItem(storageKey(session.id));
      } catch {
        // Ignore storage cleanup failures.
      }
      onSubmitted(response.result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The challenge could not be sent.");
    } finally {
      setSubmitting(false);
    }
  };

  const readAloud = (text: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = session.ageBand === "9-12" ? 0.95 : 1;
    window.speechSynthesis.speak(utterance);
  };


  if (finished) {
    return (
      <div className="quiz-shell quiz-round">
        <header className="quiz-round-header">
          <button className="quiz-quiet-button" type="button" onClick={onExit}>
            Back to group
          </button>
          <span className="quiz-verified-pill">
            <ShieldCheck size={15} /> Ready to verify
          </span>
        </header>
        <article className="quiz-card">
          <span className="quiz-step-label">Review before sending</span>
          <h1 className="quiz-question">Everything answered, {alias}?</h1>
          <p className="quiz-gate-copy">
            Your score is calculated by the group service after you send it. You can retry safely
            if the connection drops; this round will only be counted once.
          </p>
          <div className="quiz-round-summary">
            {session.questions.map((item, questionIndex) => {
              const answer = answers.find((entry) => entry.questionId === item.id);
              const option = answer ? item.options[answer.selected] : "Not answered";
              return (
                <div key={item.id}>
                  <span>{questionIndex + 1}</span>
                  <p>{item.prompt}</p>
                  <strong>{option}</strong>
                </div>
              );
            })}
          </div>
          {error && (
            <p className="quiz-inline-error" role="alert">
              {error}
            </p>
          )}
          <div className="quiz-card-actions">
            <button
              className="quiz-quiet-button"
              type="button"
              onClick={() => {
                const last = answers.find(
                  (entry) =>
                    entry.questionId ===
                    session.questions[session.questions.length - 1]?.id,
                );
                setSelected(last?.selected ?? null);
                setIndex(Math.max(0, session.questions.length - 1));
              }}
            >
              Change my last answer
            </button>
            <button className="quiz-quiet-button" type="button" onClick={onExit}>
              Leave without sending
            </button>
            <button
              className="button button-primary"
              type="button"
              onClick={submit}
              disabled={submitting || answers.length !== session.questions.length}
            >
              {submitting ? "Verifying…" : "Send my challenge"} <ArrowRight size={17} />
            </button>
          </div>
        </article>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="quiz-shell quiz-round">
        <p className="quiz-inline-error" role="alert">
          This round could not be loaded.
        </p>
        <button className="button button-primary" type="button" onClick={onExit}>
          Back to group
        </button>
      </div>
    );
  }

  return (
    <div className="quiz-shell quiz-round ranked-round">
      <header className="quiz-round-header">
        <button className="quiz-quiet-button" type="button" onClick={onExit}>
          Back to group
        </button>
        <div className="quiz-round-stats">
          <span className="quiz-verified-pill">
            <ShieldCheck size={14} /> Verified challenge
          </span>
          <span>
            <Clock3 size={14} /> Fresh questions
          </span>
        </div>
      </header>

      <div
        className="quiz-progress-wrap"
        aria-label={`Question ${index + 1} of ${session.questions.length}`}
      >
        <div className="quiz-progress-track">
          <span style={{ width: `${Math.round((index / session.questions.length) * 100)}%` }} />
        </div>
        <span>
          Question {index + 1} of {session.questions.length}
        </span>
      </div>

      <article className="quiz-card">
        <div className="quiz-card-top">
          <span className="quiz-kind">{question.kind}</span>
          <span className="quiz-topic">{question.topic}</span>
        </div>
        <div className="quiz-visual">
          <span aria-hidden="true">{question.emoji ?? "✦"}</span>
          <button
            className="quiz-read-button"
            type="button"
            onClick={() =>
              readAloud(
                `${question.prompt} ${question.options
                  .map(
                    (option, optionIndex) =>
                      `${String.fromCharCode(65 + optionIndex)}. ${option}`,
                  )
                  .join(" ")}`,
              )
            }
          >
            <Volume2 size={16} /> Read aloud
          </button>
        </div>
        <h1 className="quiz-question">{question.prompt}</h1>
        <p className="quiz-reference">{question.scripture} · WEB</p>

        <div className="quiz-options" role="group" aria-label="Answer choices">
          {question.options.map((option, optionIndex) => (
            <button
              key={option}
              type="button"
              className={`quiz-option ${selected === optionIndex ? "is-selected" : ""}`}
              aria-pressed={selected === optionIndex}
              onClick={() => choose(optionIndex)}
            >
              <span className="quiz-option-letter">
                {selected === optionIndex ? (
                  <Check size={16} />
                ) : (
                  String.fromCharCode(65 + optionIndex)
                )}
              </span>
              <span>{option}</span>
            </button>
          ))}
        </div>

        <div className="quiz-ranked-note">
          <Sparkles size={16} />
          <p>
            Choose your best answer. Correct answers and explanations are revealed together after
            the whole round is sent, so every player sees the same challenge.
          </p>
        </div>

        {error && (
          <p className="quiz-inline-error" role="alert">
            {error}
          </p>
        )}

        <div className="quiz-card-actions">
          <button
            className="button button-primary quiz-next"
            type="button"
            onClick={advance}
            disabled={selected === null}
          >
            {index + 1 === session.questions.length ? "Review answers" : "Lock answer"}{" "}
            <ArrowRight size={17} />
          </button>
        </div>
      </article>
    </div>
  );
}
