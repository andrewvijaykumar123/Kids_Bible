"use client";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="welcome-shell" id="main-content">
      <section className="welcome-panel" role="alert">
        <div className="welcome-step">
          <h1>Something went wrong</h1>
          <p className="welcome-sub">
            Your progress is safe on this device. Try again, or go back to the start.
          </p>
          <button className="button button-primary welcome-next" type="button" onClick={reset}>
            Try again
          </button>
        </div>
      </section>
    </main>
  );
}
