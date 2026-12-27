"use client";

import { BookHeart, Check, Eye, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useProfile } from "@/components/profile-provider";
import { getAgeBand } from "@/content/ages";
import { SCRIPTURES } from "@/content/scriptures";
import { celebrate } from "@/lib/celebrate";
import { dayKey } from "@/lib/gamify";
import {
  LEVELS,
  checkRecall,
  hiddenWords,
  isDue,
  levelForBox,
  normalizeWord,
  seedFrom,
  tokenize,
} from "@/lib/memory";
import { cn } from "@/lib/utils";

type Result = "idle" | "right" | "wrong";

export function MemoryTrainer() {
  const { profile, ready, reviewVerse } = useProfile();
  const today = dayKey(new Date());
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [recall, setRecall] = useState("");
  const [result, setResult] = useState<Result>("idle");
  const [peek, setPeek] = useState(false);

  const memory = profile?.memory;
  const due = useMemo(
    () => SCRIPTURES.filter((verse) => isDue(memory?.[verse.id], today)),
    [memory, today],
  );
  const current = SCRIPTURES.find((verse) => verse.id === pickedId) ?? due[0] ?? null;
  const card = current ? memory?.[current.id] : undefined;
  const level = levelForBox(card?.box ?? 0);
  const tokens = useMemo(() => (current ? tokenize(current.text) : []), [current]);
  const wordCount = tokens.filter((t) => t.word).length;
  const hidden = useMemo(
    () => (current && level < 3 ? hiddenWords(wordCount, level, seedFrom(current.id, card?.box ?? 0)) : new Set<number>()),
    [current, level, wordCount, card?.box],
  );

  if (!ready || !profile) {
    return <div className="content-loading" role="status">Preparing your verses…</div>;
  }

  const learned = Object.values(profile.memory).filter((c) => c.box >= 2).length;
  const age = getAgeBand(profile.ageId);

  const reset = () => {
    setAnswers({});
    setRecall("");
    setResult("idle");
    setPeek(false);
  };

  const pick = (id: string) => {
    setPickedId(id);
    reset();
  };

  const finish = (correct: boolean) => {
    if (!current) return;
    // Hold on to this verse: reviewing it takes it off the due list straight away.
    setPickedId(current.id);
    reviewVerse(current.id, correct);
    setResult(correct ? "right" : "wrong");
    if (correct) celebrate();
  };

  const check = () => {
    if (!current) return;
    if (level === 0) return finish(true);
    if (level === 3) return finish(checkRecall(current.text, recall));
    const ok = tokens
      .filter((t) => t.word && hidden.has(t.index))
      .every((t) => normalizeWord(answers[t.index] ?? "") === normalizeWord(t.text));
    finish(ok);
  };

  const next = () => {
    setPickedId(null);
    reset();
  };

  return (
    <div className="memory-page">
      <header className="memory-head">
        <span className="eyebrow"><BookHeart size={14} /> Hide it in your heart</span>
        <h1>Memory verses</h1>
        <p>
          {learned} of {SCRIPTURES.length} verses learned. Each verse comes back a little later so it
          stays with you. {due.length > 0 ? `${due.length} ready today.` : "You are all caught up. Come back tomorrow."}
        </p>
      </header>

      {current ? (
        <article className="memory-card" aria-live="polite">
          <div className="memory-meta">
            <strong>{current.reference}</strong>
            <span>Step: {LEVELS[level]}</span>
          </div>

          {result === "idle" ? (
            <>
              {level < 3 ? (
                <p className="memory-verse">
                  {tokens.map((t, i) =>
                    t.word && hidden.has(t.index) && !peek ? (
                      <input
                        key={i}
                        className="memory-blank"
                        aria-label={`Word ${t.index + 1}`}
                        autoComplete="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        size={Math.max(3, t.text.length)}
                        value={answers[t.index] ?? ""}
                        onChange={(e) => setAnswers((a) => ({ ...a, [t.index]: e.target.value }))}
                      />
                    ) : (
                      <span key={i}>{t.text}</span>
                    ),
                  )}
                </p>
              ) : (
                <textarea
                  className="memory-recall"
                  aria-label={`Type ${current.reference} from memory`}
                  rows={3}
                  value={recall}
                  onChange={(e) => setRecall(e.target.value)}
                  placeholder="Type the verse from memory"
                />
              )}
              {peek && level === 3 && <p className="memory-verse memory-peek">{current.text}</p>}
              <div className="memory-actions">
                <button type="button" className="button button-primary" onClick={check}>
                  <Check size={17} aria-hidden="true" /> {level === 0 ? "I read it" : "Check"}
                </button>
                {level > 0 && (
                  <button type="button" className="button button-soft" onClick={() => setPeek((v) => !v)}>
                    <Eye size={17} aria-hidden="true" /> {peek ? "Hide" : "Peek"}
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="memory-result" data-result={result} role="status">
              <p className="memory-verse">&ldquo;{current.text}&rdquo;</p>
              <p>
                {result === "right"
                  ? "Well done! This verse will come back later."
                  : "Not quite yet. That is how learning works. It will come back tomorrow."}
              </p>
              <p className="memory-meaning">{current.meaning[age.readingTier]}</p>
              <div className="memory-actions">
                <button type="button" className="button button-primary" onClick={next}>
                  {due.some((verse) => verse.id !== current.id) ? "Next verse" : "Done"}
                </button>
                <button type="button" className="button button-soft" onClick={reset}>
                  <RotateCcw size={16} aria-hidden="true" /> Try again
                </button>
                <Link className="button button-soft" href={`/cards?verse=${current.id}`}>Make a card</Link>
              </div>
            </div>
          )}
        </article>
      ) : (
        <p className="memory-card memory-empty">All verses are resting. Pick any verse below to practise again.</p>
      )}

      <section aria-labelledby="memory-all">
        <h2 id="memory-all" className="memory-subhead">All verses</h2>
        <ul className="memory-list">
          {SCRIPTURES.map((verse) => {
            const c = profile.memory[verse.id];
            return (
              <li key={verse.id}>
                <button
                  type="button"
                  className={cn("memory-item", current?.id === verse.id && "is-active")}
                  aria-pressed={current?.id === verse.id}
                  onClick={() => pick(verse.id)}
                >
                  <strong>{verse.reference}</strong>
                  <span>{c ? (c.box >= 2 ? "Learned" : "Learning") : "New"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
