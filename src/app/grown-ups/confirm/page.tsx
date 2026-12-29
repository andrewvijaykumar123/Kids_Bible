"use client";

import Link from "next/link";
import { useState } from "react";

type State = "ready" | "working" | "done" | "failed";

function readToken(): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
}

export default function ConfirmSignInPage() {
  const [state, setState] = useState<State>("ready");
  const [message, setMessage] = useState("");

  const confirm = async () => {
    const token = readToken();
    if (!token) {
      setState("failed");
      setMessage("This link is missing its sign in code. Ask for a new link.");
      return;
    }
    setState("working");
    try {
      const response = await fetch("/api/v2/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      // Keep the code after a temporary fault so the same link can be tried again.
      if (response.ok || response.status === 400 || response.status === 410) window.history.replaceState(null, "", window.location.pathname);
      if (response.ok) {
        setState("done");
      } else {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        setState("failed");
        setMessage(body.error ?? "This link could not be used. Ask for a new one.");
      }
    } catch {
      setState("failed");
      setMessage("We could not reach Kids Bible. Check your connection and try again.");
    }
  };

  return (
    <main className="welcome-shell" id="main-content">
      <section className="welcome-panel" aria-labelledby="confirm-title">
        <div className="welcome-step">
          <h1 id="confirm-title">Grownup sign-in</h1>
          {state === "done" ? (
            <>
              <p className="welcome-sub">You are signed in. Open the grownup space to manage this family.</p>
              <Link className="button button-primary welcome-next" href="/parent">Open grownup space</Link>
            </>
          ) : (
            <>
              <p className="welcome-sub">
                Confirm that you are the grownup who asked for this link. By continuing you agree that a
                parent or guardian supervises how this account is used.
              </p>
              {state === "failed" && <p role="alert">{message}</p>}
              <button className="button button-primary welcome-next" type="button" onClick={confirm} disabled={state === "working"}>
                {state === "working" ? "Confirming…" : "Confirm sign-in"}
              </button>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
