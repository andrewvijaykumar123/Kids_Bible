"use client";

import Link from "next/link";

export default function JourneyError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="bible-load-error" role="alert">
      <h1>This page did not open.</h1>
      <p>Your progress is safe on this device.</p>
      <button className="button button-primary" type="button" onClick={reset}>
        Try again
      </button>{" "}
      <Link className="button button-soft" href="/home">
        Back to Today
      </Link>
    </section>
  );
}
