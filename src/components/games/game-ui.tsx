"use client";

import { ArrowLeft, RotateCcw, Star, Volume2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { useProfile } from "@/components/profile-provider";
import { getAgeBand } from "@/content/ages";
import type { AgeId } from "@/content/types";
import { narrator } from "@/lib/narrator";
import { useReaderData } from "@/lib/reader-store";

export function Stars({ count, size = 30 }: { count: number; size?: number }) {
  return (
    <span className="quiz-stars" role="img" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((n) => (
        <Star key={n} size={size} fill={n <= count ? "currentColor" : "none"} data-on={n <= count} aria-hidden="true" />
      ))}
    </span>
  );
}

export function GamesLink() {
  return (
    <div>
      <Link className="quiet-link" href="/games">
        <ArrowLeft size={15} aria-hidden="true" /> All games
      </Link>
    </div>
  );
}

const noChange = () => () => {};

/** Reads a question aloud for children who cannot read it yet. */
export function SpeakButton({ text }: { text: string }) {
  const { profile } = useProfile();
  const { settings } = useReaderData();
  const supported = useSyncExternalStore(noChange, () => "speechSynthesis" in window, () => false);
  useEffect(() => () => narrator.stop(), [text]);
  if (!supported) return null;
  const rate = Math.min(settings.rate, getAgeBand(profile?.ageId ?? "9-12").speechRate);
  return (
    <button
      type="button"
      className="button button-soft"
      onClick={() => narrator.play([{ number: 1, text }], 1, { rate, voiceUri: settings.voiceUri })}
    >
      <Volume2 size={17} aria-hidden="true" /> Read it to me
    </button>
  );
}

/** Moves focus to the new question, so keyboard and screen reader users are never left behind. */
export function useRoundFocus<T extends HTMLElement>(round: number | string) {
  const ref = useRef<T>(null);
  const seen = useRef(round);
  useEffect(() => {
    if (seen.current === round) return;
    seen.current = round;
    ref.current?.focus();
  }, [round]);
  return ref;
}

export function GameDone({
  stars,
  children,
  againLabel = "Play again",
  onAgain,
}: {
  stars: number;
  children: ReactNode;
  againLabel?: string;
  onAgain: () => void;
}) {
  return (
    <div className="quiz-page quiz-done" role="status">
      <Stars count={stars} />
      <h1>{stars === 3 ? "Wonderful!" : stars === 2 ? "Well done!" : "Good try!"}</h1>
      <div className="quiz-lead">{children}</div>
      <div className="quiz-actions">
        <button type="button" className="button button-primary" onClick={onAgain}>
          <RotateCcw size={17} aria-hidden="true" /> {againLabel}
        </button>
        <Link className="button button-soft" href="/games">More games</Link>
      </div>
    </div>
  );
}

/** Waits for the reader's age path, then starts a fresh game for it. */
export function ForReader({ children }: { children: (ageId: AgeId) => ReactNode }) {
  const { profile, ready } = useProfile();
  if (!ready || !profile) return <div className="content-loading" role="status">Getting the game ready…</div>;
  return <>{children(profile.ageId)}</>;
}
