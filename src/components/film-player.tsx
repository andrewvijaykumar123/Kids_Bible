"use client";

import { Captions, CaptionsOff, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { SceneSpec } from "@/components/scene/spec";
import { buildFilm, readSeconds } from "@/cinema/film";
import { setFeature } from "@/cinema/store";
import { narrator } from "@/lib/narrator";
import { cn } from "@/lib/utils";

interface Props {
  slug: string;
  title: string;
  scripture: string;
  spec: SceneSpec;
  pages: readonly string[];
  rate: number;
  voiceUri: string | null;
  onClose: () => void;
  onFinish: () => void;
}

/** Plays a story as a full-screen film: one camera shot, caption and spoken line at a time. */
export function FilmPlayer({ slug, title, scripture, spec, pages, rate, voiceUri, onClose, onFinish }: Props) {
  const film = useMemo(() => buildFilm(spec, pages, slug), [spec, pages, slug]);
  const speech = useSyncExternalStore(narrator.subscribe, narrator.getState, narrator.getServerState);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [voice, setVoice] = useState(true);
  const [captions, setCaptions] = useState(true);
  const [idle, setIdle] = useState(false);
  const [opening, setOpening] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const line = film[index];
  const speaking = voice && narrator.supported;

  useEffect(() => {
    setFeature({ spec, key: slug, shot: { move: line.move, prop: line.prop, figure: line.figure }, film: true });
  }, [spec, slug, line]);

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
      before?.focus?.();
    };
  }, []);

  const say = useCallback(
    (from: number) => narrator.play(film.map((item, i) => ({ number: i + 1, text: item.text })), from + 1, { rate, voiceUri }),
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
          onFinish();
        }
      }
    }, 140);
    return () => window.clearInterval(timer);
  }, [playing, opening, film, index, rate, speaking, onFinish]);

  useEffect(() => {
    if (opening) return;
    if (speaking) say(0);
    // Only once, after the title card; later changes restart speech themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opening]);

  const go = useCallback((next: number) => {
    const target = Math.max(0, Math.min(film.length - 1, next));
    setIndex(target);
    if (speaking && playing) say(target);
  }, [film.length, playing, say, speaking]);

  const toggle = useCallback(() => {
    if (playing) {
      narrator.stop();
      setPlaying(false);
    } else {
      shownAt.current = performance.now();
      if (speaking) say(index);
      setPlaying(true);
    }
  }, [index, playing, say, speaking]);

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
        const items = [...(root.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? [])];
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
      </header>
      {opening && (
        <div className="film-title">
          <small>{scripture}</small>
          <h2>{title}</h2>
        </div>
      )}
      <div className="film-bottom">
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
          <button type="button" className="film-button" aria-label="Next scene" onClick={() => (index + 1 < film.length ? go(index + 1) : onFinish())}><SkipForward size={20} /></button>
          <button type="button" className="film-button" aria-pressed={!captions} aria-label={captions ? "Hide captions" : "Show captions"} onClick={() => setCaptions(!captions)}>{captions ? <Captions size={20} /> : <CaptionsOff size={20} />}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
