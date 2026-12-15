"use client";

import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function ParentGate({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(false);
  const [question, setQuestion] = useState({ a: 8, b: 6 });

  // Picked after mount so server and client markup match.
  useEffect(() => {
    const id = window.setTimeout(
      () => setQuestion({ a: 6 + Math.floor(Math.random() * 4), b: 6 + Math.floor(Math.random() * 4) }),
      0,
    );
    return () => window.clearTimeout(id);
  }, []);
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
    }
  };

  return (
    <div className="parent-gate">
      <span className="parent-gate-icon"><LockKeyhole /></span>
      <span className="eyebrow">A grownup check</span>
      <h1>This space is for the people who care for them.</h1>
      <p>
        Answer this simple question to open family controls. This is a courtesy gate, not
        account security.
      </p>
      {question && (
        <div className="gate-form">
          <label htmlFor="gate-answer">What is {question.a} × {question.b}?</label>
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
          <div className="gate-keypad" role="group" aria-label="Number pad">
            {KEYS.map((key) => (
              <button key={key} type="button" onClick={() => setAnswer((current) => (current + key).slice(0, 3))}>
                {key}
              </button>
            ))}
            <button type="button" onClick={() => setAnswer("")} aria-label="Clear">C</button>
            <button type="button" onClick={() => setAnswer((current) => (current + "0").slice(0, 3))}>0</button>
            <button type="button" onClick={() => setAnswer((current) => current.slice(0, -1))} aria-label="Delete last digit">⌫</button>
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
