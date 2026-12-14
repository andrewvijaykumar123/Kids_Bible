"use client";

import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

const GATE_QUESTIONS = [
  { prompt: "What is 8 × 6?", answer: 48 },
  { prompt: "What is 7 × 4?", answer: 28 },
  { prompt: "What is 9 + 7?", answer: 16 },
  { prompt: "What is 15 minus 6?", answer: 9 },
  { prompt: "What is 6 × 3?", answer: 18 },
  { prompt: "What is 20 ÷ 4?", answer: 5 },
  { prompt: "What is 12 + 9?", answer: 21 },
  { prompt: "What is 14 minus 8?", answer: 6 },
  { prompt: "What is 5 × 7?", answer: 35 },
  { prompt: "What is 36 ÷ 6?", answer: 6 },
  { prompt: "What is 11 + 8?", answer: 19 },
  { prompt: "What is 9 × 4?", answer: 36 },
] as const;

export function ParentGate({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuestionIndex(Math.floor(Math.random() * GATE_QUESTIONS.length));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const question = GATE_QUESTIONS[questionIndex];

  if (unlocked) return <>{children}</>;

  const nextQuestion = () => {
    setQuestionIndex((current) => {
      if (GATE_QUESTIONS.length <= 1) return current;
      let next = current;
      while (next === current) next = Math.floor(Math.random() * GATE_QUESTIONS.length);
      return next;
    });
  };

  const submit = () => {
    if (Number(answer) === question.answer) {
      setUnlocked(true);
      setError(false);
    } else {
      setError(true);
      setAnswer("");
      nextQuestion();
    }
  };

  return (
    <div className="parent-gate">
      <span className="parent-gate-icon"><LockKeyhole /></span>
      <span className="eyebrow">A grown-up check</span>
      <h1>This space is for the people who care for them.</h1>
      <p>
        Answer this simple question to open family controls. This is a courtesy gate, not
        account security.
      </p>
      {question && (
        <div className="gate-form">
          <label htmlFor="gate-answer">{question.prompt}</label>
          <div>
            <input
              id="gate-answer"
              className="text-input"
              inputMode="numeric"
              value={answer}
              onChange={(event) => setAnswer(event.target.value.replace(/\D/g, ""))}
              onKeyDown={(event) => {
                if (event.key === "Enter") submit();
              }}
              autoComplete="off"
            />
            <button className="button button-primary" type="button" onClick={submit}>
              Open controls
            </button>
          </div>
        </div>
      )}
      {error && <p className="form-error" role="alert">That answer isn’t quite right. Here is another one.</p>}
      <div className="gate-assurance">
        <ShieldCheck size={17} />
        <span>No child conversations or personal profiles are visible here.</span>
      </div>
      <a className="quiet-link" href="/home"><ArrowLeft size={15} /> Back to the app</a>
    </div>
  );
}
