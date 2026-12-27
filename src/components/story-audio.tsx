"use client";

import { Moon, Pause, Play, SkipBack, SkipForward, Headphones } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { storyVoice } from "@/lib/narration";
import { narrator } from "@/lib/narrator";

const SLEEP_CHOICES = [0, 5, 10, 15] as const;

interface Props {
  title: string;
  pages: readonly string[];
  page: number;
  rate: number;
  voiceUri: string | null;
  onPage: (page: number) => void;
  onDone: () => void;
}

/** Plays the whole story page by page, with a sleep timer and lock-screen controls. */
export function StoryAudio({ title, pages, page, rate, voiceUri, onPage, onDone }: Props) {
  const state = useSyncExternalStore(narrator.subscribe, narrator.getState, narrator.getServerState);
  const [active, setActive] = useState(false);
  const [sleep, setSleep] = useState<(typeof SLEEP_CHOICES)[number]>(0);
  const [slept, setSlept] = useState(false);
  const activeRef = useRef(false);
  const running = active && state.status !== "idle";

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    if (active && state.verse !== null && state.verse - 1 !== page) onPage(state.verse - 1);
  }, [active, onPage, page, state.verse]);

  useEffect(() => {
    if (active && state.status === "idle") {
      const id = window.setTimeout(() => {
        if (activeRef.current && narrator.getState().status === "idle") setActive(false);
      }, 400);
      return () => window.clearTimeout(id);
    }
  }, [active, state.status]);

  useEffect(() => {
    if (!running || sleep === 0) return;
    const id = window.setTimeout(() => {
      narrator.stop();
      setActive(false);
      setSlept(true);
    }, sleep * 60_000);
    return () => window.clearTimeout(id);
  }, [running, sleep]);

  useEffect(() => {
    if (!running || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({
      title,
      artist: "Kids Bible",
      artwork: [{ src: "/icons/icon-512-v3.png", sizes: "512x512", type: "image/png" }],
    });
    session.setActionHandler("play", () => narrator.resume());
    session.setActionHandler("pause", () => narrator.pause());
    session.setActionHandler("nexttrack", () => narrator.skip(1));
    session.setActionHandler("previoustrack", () => narrator.skip(-1));
    return () => {
      for (const action of ["play", "pause", "nexttrack", "previoustrack"] as const) session.setActionHandler(action, null);
      session.metadata = null;
    };
  }, [running, title]);

  const start = () => {
    setSlept(false);
    setActive(true);
    narrator.play(
      pages.map((text, index) => ({ number: index + 1, text })),
      page + 1,
      {
        rate,
        voiceUri,
        story: storyVoice,
        onFinish: () => {
          setActive(false);
          onDone();
        },
      },
    );
  };

  const stop = () => {
    narrator.stop();
    setActive(false);
  };

  return (
    <div className="story-audio" role="group" aria-label="Listen to the whole story">
      {running ? (
        <>
          <button type="button" className="icon-button" aria-label="Previous page" onClick={() => narrator.skip(-1)}>
            <SkipBack size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="button button-primary"
            onClick={() => (state.status === "playing" ? narrator.pause() : narrator.resume())}
          >
            {state.status === "playing" ? <Pause size={17} /> : <Play size={17} />}
            {state.status === "playing" ? "Pause story" : "Resume story"}
          </button>
          <button type="button" className="icon-button" aria-label="Next page" onClick={() => narrator.skip(1)}>
            <SkipForward size={18} aria-hidden="true" />
          </button>
          <button type="button" className="button button-ghost" onClick={stop}>
            Stop
          </button>
        </>
      ) : (
        <button type="button" className="button button-soft" onClick={start}>
          <Headphones size={17} aria-hidden="true" /> Listen to the whole story
        </button>
      )}
      <label className="story-audio-sleep">
        <Moon size={15} aria-hidden="true" />
        <span className="sr-only">Sleep timer</span>
        <select value={sleep} onChange={(event) => setSleep(Number(event.target.value) as (typeof SLEEP_CHOICES)[number])}>
          {SLEEP_CHOICES.map((minutes) => (
            <option key={minutes} value={minutes}>
              {minutes === 0 ? "No sleep timer" : `Stop in ${minutes} min`}
            </option>
          ))}
        </select>
      </label>
      {slept && <p className="story-audio-note" role="status">Sleep timer finished. Sweet dreams. 🌙</p>}
    </div>
  );
}
