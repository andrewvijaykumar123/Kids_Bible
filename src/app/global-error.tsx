"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "2rem", textAlign: "center" }}>
        <h1>Kids Bible is having a moment</h1>
        <p>Your progress is safe on this device.</p>
        <button type="button" onClick={reset}>Try again</button>
      </body>
    </html>
  );
}
