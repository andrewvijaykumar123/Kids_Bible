"use client";

import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { useState, type ReactNode } from "react";

// A new two-digit sum each time, so it cannot be memorised.
function newQuestion() {
  const pick = () => 6 + Math.floor(Math.random() * 8);
  return { a: pick() + 6, b: pick() };
}

export function ParentGate({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(false);
  const [question, setQuestion] = useState(newQuestion);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState(false);

  if (unlocked) return <>{children}</>;

  const submit = () => {
    if (Number(answer) === question.a * question.b) {
      setUnlocked(true);
      setError(false);
    } else {
      setError(true);
      setAnswer("");
      setQuestion(newQuestion());
    }
  };

  return (
    <div className="parent-gate panel">
      <span className="parent-gate-icon"><LockKeyhole /></span>
      <span className="eyebrow">A grown-up check</span>
      <h1>This space is for the people who care for them.</h1>
      <p>
        Answer this simple question to open family controls. This is a courtesy gate, not
        account security.
      </p>
      {question && (
        <div className="gate-form">
          <label htmlFor="gate-answer" suppressHydrationWarning>What is {question.a} × {question.b}?</label>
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
      {error && <p className="form-error" role="alert">That answer isn’t quite right. Try again.</p>}
      <div className="gate-assurance">
        <ShieldCheck size={17} />
        <span>No child conversations or personal profiles are visible here.</span>
      </div>
      <a className="quiet-link" href="/home"><ArrowLeft size={15} /> Back to the app</a>
    </div>
  );
}
