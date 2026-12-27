"use client";

import { Bookmark, Captions, CaptionsOff, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { StoryJourney } from "@/components/story-journey";
import { getAgeBand } from "@/content/ages";
import type { Story } from "@/content/types";
import { updateSettings, useSettings } from "@/lib/settings";
import { chime } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { cuedSteps, splitSentences } from "@/player/timeline";
import { useNarrator } from "@/player/use-narrator";
import { STORY_CUES } from "@/scenes/cues";
import { STORY_SHOTS } from "@/scenes/stories";
import { useScene } from "@/world/store";

export function StoryReader({ story }: { story: Story }) {
  const { profile, ready, toggleSavedStory } = useProfile();
  const settings = useSettings();
  const router = useRouter();
  const autoStart = useSearchParams().get("play") === "1";
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(autoStart);
  const [started, setStarted] = useState(autoStart);
  const [finished, setFinished] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [touched, setTouched] = useState<string[]>([]);
  const [idle, setIdle] = useState(false);

  const shots = STORY_SHOTS[story.slug];
  const lines = useMemo(() => (profile ? splitSentences(story.variants[profile.ageId].pages) : []), [profile, story]);
  const cue = profile ? STORY_CUES[story.slug]?.[profile.ageId] : undefined;
  const steps = useMemo(() => cuedSteps(lines.length, shots.length, cue), [lines, shots, cue]);
  const step = steps[index];
  const shot = shots[step?.shot ?? 0];
  const done = touched.includes(shot.key);
  const scene = useMemo(() => (done && shot.touch ? { ...shot, ...shot.touch.after } : shot), [shot, done]);
  useScene(scene);

  const age = profile ? getAgeBand(profile.ageId) : null;
  const line = step ? lines[step.line] : "";

  const next = useCallback(() => {
    if (index + 1 < steps.length) setIndex(index + 1);
    else {
      setFinished(true);
      setPlaying(false);
    }
  }, [index, steps.length]);

  useNarrator({
    text: line,
    stepKey: index,
    playing: playing && !finished && Boolean(profile),
    voice: settings.voice,
    rate: (age?.speechRate ?? 1) * (settings.bedtime ? 0.88 : 1),
    onDone: next,
  });

  // Controls fade while the story plays and return on any input.
  useEffect(() => {
    if (!playing) return;
    let timer = window.setTimeout(() => setIdle(true), 3500);
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), 3500);
    };
    const events = ["pointermove", "pointerdown", "keydown", "focusin"] as const;
    events.forEach((name) => window.addEventListener(name, wake));
    return () => {
      window.clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, wake));
      setIdle(false);
    };
  }, [playing]);

  // Keeps the screen awake while a story plays.
  useEffect(() => {
    if (!playing || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    void navigator.wakeLock.request("screen").then((value) => {
      if (cancelled) void value.release();
      else lock = value;
    }).catch(() => {});
    return () => {
      cancelled = true;
      void lock?.release();
    };
  }, [playing]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // webOS and Tizen media keys, plus Escape to leave.
      if (event.key === "Escape") router.push("/stories");
      else if (event.key === "MediaPlayPause" || event.keyCode === 415 || event.keyCode === 19 || event.keyCode === 10252) setPlaying((value) => !value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  if (!ready || !profile || !age) {
    return <div className="content-loading" role="status"><span className="loading-orbit" /> Opening the story…</div>;
  }

  const variant = story.variants[profile.ageId];
  const saved = profile.savedStories.includes(story.slug);
  const jump = (value: number) => {
    setFinished(false);
    setIndex(Math.max(0, Math.min(steps.length - 1, value)));
  };
  const start = () => {
    setStarted(true);
    setPlaying(true);
  };

  return (
    <div className={cn("player", idle && "is-idle")} data-focus-scope>
      <header className="player-top">
        <Link className="round-button" href="/stories" aria-label="Close story"><X /></Link>
        <h1>{variant.title}<span>{shot.ref}</span></h1>
        <button type="button" className={cn("round-button", saved && "is-on")} aria-pressed={saved} aria-label="Save story" onClick={() => toggleSavedStory(story.slug)}>
          <Bookmark fill={saved ? "currentColor" : "none"} />
        </button>
      </header>

      <p className="sr-only" aria-live="polite">{shot.description}</p>

      {finished ? (
        <div className="player-end panel">
          <StoryJourney story={story} variant={variant} />
          <button type="button" className="quiet-link" onClick={() => { jump(0); start(); }}>Watch again</button>
        </div>
      ) : !started ? (
        <button type="button" className="player-start" onClick={start} autoFocus>
          <Play size={38} fill="currentColor" />
          <span>Play story · {story.minutes} min</span>
        </button>
      ) : (
        <div className="player-bottom">
          {shot.touch && !done && (
            <button type="button" className="touch-moment" onClick={() => { chime(); setTouched((list) => [...list, shot.key]); }}>
              {shot.touch.label}
            </button>
          )}
          {(captions || !settings.voice) && <p className="caption">{line}</p>}
          {settings.together && <p className="together-prompt">Watch together: what do you notice in this scene?</p>}
          <div className="player-progress" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={index + 1}>
            <span style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
          </div>
          <div className="player-controls">
            <button type="button" className="round-button" aria-label={settings.voice ? "Turn voice off" : "Turn voice on"} onClick={() => updateSettings({ voice: !settings.voice })}>
              {settings.voice ? <Volume2 /> : <VolumeX />}
            </button>
            <button type="button" className="round-button" aria-label="Previous" onClick={() => jump(index - 1)} disabled={index === 0}><SkipBack /></button>
            <button type="button" className="round-button is-main" aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying((value) => !value)} autoFocus>
              {playing ? <Pause /> : <Play />}
            </button>
            <button type="button" className="round-button" aria-label="Next" onClick={next}><SkipForward /></button>
            <button type="button" className="round-button" aria-label={captions ? "Hide captions" : "Show captions"} onClick={() => setCaptions((value) => !value)}>
              {captions ? <Captions /> : <CaptionsOff />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
