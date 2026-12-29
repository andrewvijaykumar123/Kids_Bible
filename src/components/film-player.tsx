"use client";

import { ArrowRight, Captions, CaptionsOff, Maximize, Music, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { SceneSpec } from "@/components/scene/spec";
import { buildFilm, readSeconds } from "@/cinema/film";
import { setFeature } from "@/cinema/store";
import { StoryPoster } from "@/components/story-poster";
import { storyVoice } from "@/lib/narration";
import { REST_EVENT, resting } from "@/lib/limits";
import { narrator } from "@/lib/narrator";
import { isSoundOn } from "@/lib/sfx";
import { cn } from "@/lib/utils";

/** The story that follows in the same film collection. */
export interface NextFilm {
  slug: string;
  title: string;
  saga: string;
}

/** Fills the whole screen; phones also turn sideways where the browser allows it. */
function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen();
  else
    void document.documentElement
      .requestFullscreen()
      .then(() => (screen.orientation as ScreenOrientation & { lock?: (to: string) => Promise<void> }).lock?.("landscape"))
      .catch(() => {});
}

interface Props {
  slug: string;
  title: string;
  scripture: string;
  spec: SceneSpec;
  pages: readonly string[];
  rate: number;
  voiceUri: string | null;
  next: NextFilm | null;
  onClose: () => void;
  onFinish: () => void;
}

/** Plays a story as a full-screen film: one camera shot, caption and spoken line at a time. */
export function FilmPlayer({ slug, title, scripture, spec, pages, rate, voiceUri, next, onClose, onFinish }: Props) {
  const film = useMemo(() => buildFilm(spec, pages, slug), [spec, pages, slug]);
  const speech = useSyncExternalStore(narrator.subscribe, narrator.getState, narrator.getServerState);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [voice, setVoice] = useState(true);
  const [captions, setCaptions] = useState(true);
  const [music, setMusic] = useState(isSoundOn);
  const [ended, setEnded] = useState(false);
  const [idle, setIdle] = useState(false);
  const [opening, setOpening] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const line = film[index];
  const speaking = voice;

  const talking = speech.status === "playing";
  useEffect(() => {
    // Music sits under the narrator and rises in the pauses.
    const sound = !music || !(playing || ended) ? "off" : talking ? "low" : "full";
    setFeature({ spec, key: slug, shot: { move: line.move, prop: line.prop, figure: line.figure }, film: true, sound, calm: line.calm });
  }, [spec, slug, line, music, playing, ended, talking]);

  useEffect(() => {
    const html = document.documentElement;
    const before = document.activeElement as HTMLElement | null;
    html.dataset.film = "on";
    root.current?.querySelector<HTMLElement>(".film-play")?.focus();
    const start = window.setTimeout(() => setOpening(false), 3400);
    return () => {
      window.clearTimeout(start);
      delete html.dataset.film;
      narrator.stop();
      if (!resting()) before?.focus?.();
    };
  }, []);

  useEffect(() => {
    // A film link can finish loading after the rest screen has appeared.
    if (resting()) onClose();
    window.addEventListener(REST_EVENT, onClose);
    return () => window.removeEventListener(REST_EVENT, onClose);
  }, [onClose]);

  const finish = useCallback(() => {
    if (!next) {
      onFinish();
      return;
    }
    narrator.stop();
    setPlaying(false);
    setEnded(true);
  }, [next, onFinish]);
  useEffect(() => {
    if (ended) root.current?.querySelector<HTMLElement>(".film-end a")?.focus();
  }, [ended]);

  const say = useCallback(
    (from: number) => narrator.play(film.map((item, i) => ({ number: i + 1, text: item.text })), from + 1, { rate, voiceUri, story: storyVoice }),
    [film, rate, voiceUri],
  );

  // The narrator reads ahead on its own; captions follow it but never faster than they can be read.
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
  }, [index]);
  useEffect(() => {
    if (!playing || opening) return;
    const timer = window.setInterval(() => {
      const shown = (performance.now() - shownAt.current) / 1000;
      const reading = readSeconds(film[index].text, rate);
      const state = narrator.getState();
      const ahead = state.status !== "idle" && state.verse !== null && state.verse > index + 1;
      const silent = !speaking || state.status === "idle";
      if ((ahead && shown > reading * 0.45) || (silent && shown > reading)) {
        if (index + 1 < film.length) setIndex(index + 1);
        else {
          setPlaying(false);
          finish();
        }
      }
    }, 140);
    return () => window.clearInterval(timer);
  }, [playing, opening, film, index, rate, speaking, finish]);

  useEffect(() => {
    if (opening) return;
    // The child may have paused or skipped ahead while the title was showing.
    if (speaking && playing) say(index);
    // Only once, after the title card; later changes restart speech themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opening]);

  const go = useCallback((next: number) => {
    const target = Math.max(0, Math.min(film.length - 1, next));
    setIndex(target);
    if (speaking && playing && !opening) say(target);
  }, [film.length, opening, playing, say, speaking]);

  const toggle = useCallback(() => {
    if (ended) return;
    if (playing) {
      narrator.stop();
      setPlaying(false);
    } else {
      shownAt.current = performance.now();
      if (speaking && !opening) say(index);
      setPlaying(true);
    }
  }, [ended, index, opening, playing, say, speaking]);

  useEffect(() => {
    let timer = window.setTimeout(() => setIdle(true), 4200);
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), 4200);
    };
    const key = (event: KeyboardEvent) => {
      wake();
      if (event.key === "Escape" || event.key === "BrowserBack" || event.keyCode === 10009 || event.keyCode === 461) {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      } else if (event.key === "MediaPlayPause" || event.key.toLowerCase() === "k") toggle();
      else if (event.key === "Tab") {
        const items = [...(root.current?.querySelectorAll<HTMLElement>("button:not(:disabled), a") ?? [])].filter((item) => item.offsetParent);
        const edge = event.shiftKey ? items[0] : items.at(-1);
        if (document.activeElement === edge) {
          event.preventDefault();
          (event.shiftKey ? items.at(-1) : items[0])?.focus();
        }
      }
    };
    window.addEventListener("pointermove", wake);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", key, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", key, true);
    };
  }, [onClose, toggle]);

  useEffect(() => {
    if (!playing || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let over = false;
    navigator.wakeLock.request("screen").then((value) => {
      if (over) void value.release();
      else lock = value;
    }).catch(() => {});
    return () => {
      over = true;
      void lock?.release();
    };
  }, [playing]);

  const active = speech.verse === index + 1 && speech.status !== "idle";
  return createPortal(
    <div ref={root} className={cn("film", idle && playing && "is-idle")} role="dialog" aria-modal="true" aria-label={`${title}, film`}>
      <div className="film-bars" aria-hidden="true" />
      <header className="film-top">
        <button type="button" className="film-button" onClick={onClose} aria-label="Close film"><X size={22} /></button>
        <p>{title}<small>{scripture}</small></p>
        {document.fullscreenEnabled && <button type="button" className="film-button film-full" onClick={toggleFullscreen} aria-label="Full screen"><Maximize size={20} /></button>}
      </header>
      {opening && (
        <div className="film-title">
          <small>{scripture}</small>
          <h2>{title}</h2>
        </div>
      )}
      {ended && next && (
        <div className="film-end">
          <small>Next in {next.saga}</small>
          <Link href={`/stories/${next.slug}?film=1`}>
            <StoryPoster slug={next.slug} title={next.title} priority />
            <strong>{next.title} <ArrowRight size={22} aria-hidden="true" /></strong>
          </Link>
          <button type="button" className="button" onClick={onFinish}>Pause and wonder first</button>
        </div>
      )}
      <div className="film-bottom" hidden={ended}>
        {captions && !opening && (
          <p className="film-caption" key={index}>
            {active ? (
              <>
                {line.text.slice(0, speech.wordStart)}
                <mark>{line.text.slice(speech.wordStart, speech.wordEnd)}</mark>
                {line.text.slice(speech.wordEnd)}
              </>
            ) : line.text}
          </p>
        )}
        <div className="film-progress" role="progressbar" aria-label="Film progress" aria-valuemin={0} aria-valuemax={film.length} aria-valuenow={index + 1}>
          <span style={{ width: `${((index + 1) / film.length) * 100}%` }} />
        </div>
        <div className="film-controls">
          <button type="button" className="film-button" aria-pressed={!voice} aria-label={voice ? "Turn voice off" : "Turn voice on"} onClick={() => {
            narrator.stop();
            shownAt.current = performance.now();
            if (!voice && playing) say(index);
            setVoice(!voice);
          }}>{voice ? <Volume2 size={20} /> : <VolumeX size={20} />}</button>
          <button type="button" className="film-button" aria-label="Previous scene" disabled={index === 0} onClick={() => go(index - 1)}><SkipBack size={20} /></button>
          <button type="button" className="film-button film-play" aria-label={playing ? "Pause film" : "Play film"} onClick={toggle}>{playing ? <Pause size={26} /> : <Play size={26} />}</button>
          <button type="button" className="film-button" aria-label="Next scene" onClick={() => (index + 1 < film.length ? go(index + 1) : finish())}><SkipForward size={20} /></button>
          <button type="button" className="film-button" aria-pressed={!captions} aria-label={captions ? "Hide captions" : "Show captions"} onClick={() => setCaptions(!captions)}>{captions ? <Captions size={20} /> : <CaptionsOff size={20} />}</button>
          <button type="button" className="film-button" aria-pressed={!music} aria-label={music ? "Turn music off" : "Turn music on"} onClick={() => setMusic(!music)}><Music size={20} opacity={music ? 1 : 0.4} /></button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
