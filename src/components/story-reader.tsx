"use client";

import { ArrowLeft, ArrowRight, Bookmark, Clock3, Pause, Play, Rotate3d, Sparkles } from "lucide-react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState, useSyncExternalStore, ViewTransition } from "react";
import { useMotionSettings, ReadingProgress } from "@/components/motion";
import { AnimatedTitle } from "@/components/titles";
import { storyVoice } from "@/lib/narration";
import { narrator } from "@/lib/narrator";
import { useReaderData } from "@/lib/reader-store";
import { emitMascot } from "@/lib/mascot-bus";
import { duckSfx, feedback } from "@/lib/sfx";
import { useProfile } from "@/components/profile-provider";
import { Scene } from "@/components/scene/scene";
import { SceneDiscover } from "@/components/scene-discover";
import type { SceneSpec } from "@/components/scene/spec";
import { StoryJourney } from "@/components/story-journey";
import { StoryAudio } from "@/components/story-audio";
import { StoryPoster } from "@/components/story-poster";
import { FilmPlayer, type NextFilm } from "@/components/film-player";
import { SceneExplorer } from "@/components/scene-explorer";
import type { Move } from "@/cinema/film";
import { setFeature, useStageLive } from "@/cinema/store";
import { getAgeBand } from "@/content/ages";
import type { Story } from "@/content/types";
import { EASE_OUT, pageTurnOffset, storyTransitionName } from "@/lib/motion";
import { cn } from "@/lib/utils";

function subscribeToNothing(): () => void {
  return () => {};
}

function getVoiceReady(): boolean {
  // Stories are recorded, so they can be heard even where the device has no voice of its own.
  return typeof window !== "undefined" && "Audio" in window;
}

/** Each page of the reader looks at the 3D set from a new angle. */
const PAGE_MOVES: Move[] = ["track", "two", "low", "crane", "aerial"];

function SpokenText({ text, at, end }: { text: string; at: number; end: number }) {
  return (
    <>
      <span className="said-text">{text.slice(0, at)}</span>
      <mark className="saying-word">{text.slice(at, end)}</mark>
      {text.slice(end)}
    </>
  );
}

function leaveFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen();
}

export function StoryReader({ story, scene, next }: { story: Story; scene: SceneSpec; next: NextFilm | null }) {
  const { profile, toggleSavedStory, setLastStory } = useProfile();
  const { reduce } = useMotionSettings();
  const activeAgeId = profile?.ageId ?? "9-12";
  const pageCount = story.variants[activeAgeId].pages.length;
  const lastPage = profile?.lastStory?.slug === story.slug ? Math.max(0, Math.min(profile.lastStory.page, pageCount - 1)) : 0;
  // A finished story opens from the beginning again.
  const savedPage = lastPage === pageCount - 1 && profile?.completedStories.includes(story.slug) ? 0 : lastPage;
  const [pageOverride, setPageOverride] = useState<number | null>(null);
  const page = Math.min(pageOverride ?? savedPage, pageCount - 1);
  const setPage = (next: number | ((current: number) => number)) => {
    setPageOverride((current) =>
      typeof next === "function" ? next(current ?? savedPage) : next,
    );
  };
  const [phase, setPhase] = useState<"read" | "journey">("read");
  const narration = useSyncExternalStore(narrator.subscribe, narrator.getState, narrator.getServerState);
  const { settings } = useReaderData();
  const speaking = narration.status !== "idle";
  const voiceReady = useSyncExternalStore(subscribeToNothing, getVoiceReady, () => false);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [filming, setFilming] = useState(false);
  const stageLive = useStageLive();
  const [exploring, setExploring] = useState(false);
  const [closer, setCloser] = useState<number | undefined>();
  const closeScene = useCallback(() => setExploring(false), []);
  const closeFilm = useCallback(() => {
    leaveFullscreen();
    setFilming(false);
  }, []);
  const finishFilm = useCallback(() => {
    leaveFullscreen();
    setFilming(false);
    setPhase("journey");
  }, []);

  useEffect(() => {
    if (filming || exploring) return;
    setFeature({ spec: scene, key: story.slug, shot: closer === undefined ? { move: PAGE_MOVES[page % PAGE_MOVES.length] } : { move: "orbit", prop: closer }, film: false });
  }, [scene, filming, exploring, closer, page, story.slug]);
  useEffect(() => () => setFeature(null), []);

  // "Watch in 3D" links open the film as soon as the stage is ready.
  useEffect(() => {
    if (!stageLive) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("film") !== "1") return;
    url.searchParams.delete("film");
    window.history.replaceState(window.history.state, "", url);
    const start = window.setTimeout(() => setFilming(true), 0);
    return () => window.clearTimeout(start);
  }, [stageLive, scene]);

  useEffect(() => {
    // Nudge mobile browsers to populate their voice list before the first tap.
    if (!voiceReady) return;
    window.speechSynthesis?.getVoices();
    return () => narrator.stop();
  }, [voiceReady]);

  useEffect(() => {
    if (!speaking) return;
    duckSfx(true);
    emitMascot("read");
    return () => {
      duckSfx(false);
      emitMascot("idle");
    };
  }, [speaking]);

  useEffect(() => {
    if (!profile) return;
    if (profile.lastStory?.slug === story.slug && profile.lastStory.page === page) return;
    setLastStory(story.slug, page);
  }, [page, profile, setLastStory, story.slug]);

  const age = getAgeBand(activeAgeId);
  const variant = story.variants[activeAgeId];
  const saved = profile?.savedStories.includes(story.slug) ?? false;
  const completed = profile?.completedStories.includes(story.slug) ?? false;
  const progress = Math.round(((page + 1) / (variant.pages.length + 1)) * 100);
  const nextLabel = page < variant.pages.length - 1 ? "Next part" : "Pause and wonder";

  const narrate = () => {
    if (!voiceReady) return;
    if (narration.status === "playing") {
      narrator.pause();
      return;
    }
    if (narration.status === "paused") {
      narrator.resume();
      return;
    }
    narrator.play([{ number: 1, text: variant.pages[page] }], 1, {
      rate: Math.min(settings.rate, age.speechRate + 0.15),
      voiceUri: settings.voiceUri,
      story: storyVoice,
    });
  };

  const advance = () => {
    narrator.stop();
    setDirection(1);
    feedback("page");
    if (page < variant.pages.length - 1) setPage((current) => current + 1);
    else setPhase("journey");
  };

  const goBack = () => {
    narrator.stop();
    setDirection(-1);
    feedback("page");
    setPage((current) => Math.max(0, current - 1));
  };

  return (
    <div className="reader-page">
      <ReadingProgress />
      <header className="reader-topbar">
        <Link className="back-link" href="/stories" transitionTypes={["story-return"]}>
          <ArrowLeft size={17} /> Stories
        </Link>
        <div className="reader-top-meta">
          <span className="age-chip">{age.years}, {age.stage}</span>
          <button
            className={cn("icon-button bookmark-button", saved && "is-saved")}
            type="button"
            aria-pressed={saved}
            aria-label={saved ? "Remove from saved stories" : "Save story"}
            disabled={!profile}
            title={!profile ? "Choose a path to save this story" : undefined}
            onClick={() => {
              if (profile) toggleSavedStory(story.slug);
            }}
          >
            <Bookmark size={19} fill={saved ? "currentColor" : "none"} />
          </button>
        </div>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={phase}
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: reduce ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
      {phase === "read" ? (
        <>
          <ViewTransition
            name={storyTransitionName(story.slug)}
            share="morph"
            default="none"
          >
            <StoryPoster
              slug={story.slug}
              title={variant.title}
              className="reader-art"
              priority
              fallback={<Scene spec={scene} title={variant.title} className="reader-art scene-live" beat={page} />}
            />
          </ViewTransition>
          {stageLive && (
            <div className="film-invite">
              <button type="button" onClick={() => { narrator.stop(); narrator.prime(); setFilming(true); }}>
                <span><Play size={22} fill="currentColor" aria-hidden="true" /></span>
                <em style={{ fontStyle: "normal", textAlign: "left" }}>Watch the film<small>3D, narrated, with captions</small></em>
              </button>
              <button type="button" className="film-inside" onClick={() => { narrator.stop(); setExploring(true); }}>
                <Rotate3d size={22} aria-hidden="true" /> Step inside
              </button>
            </div>
          )}
          <SceneDiscover spec={scene} onPick={setCloser} />
          <article className="reader-card">
            <div className="reader-progress">
              <div className="reader-progress-track">
                <motion.span animate={{ width: `${progress}%` }} initial={false} />
              </div>
              <span>Part {page + 1} of {variant.pages.length}</span>
            </div>

            <div className="reader-title-row">
              <div>
                <span className="eyebrow">
                  <Sparkles size={14} /> {story.theme}, {completed ? "Visited before" : "A story to enter"}
                </span>
                <AnimatedTitle text={variant.title} />
                <p className="reader-scripture">{story.scripture}, WEB</p>
              </div>
              <span className="reader-time"><Clock3 size={15} /> {variant.minutes ?? story.minutes} min</span>
            </div>

            <motion.div
              className="reader-text reader-text-motion"
              key={page}
              initial={
                reduce
                  ? false
                  : {
                      opacity: 0,
                      x: pageTurnOffset(direction),
                      rotateY: direction * 2,
                      transformOrigin: direction > 0 ? "0% 50%" : "100% 50%",
                    }
              }
              animate={{ opacity: 1, x: 0, rotateY: 0 }}
              transition={{ duration: reduce ? 0 : 0.36, ease: EASE_OUT }}
              style={{ transformPerspective: 1000, touchAction: "pan-y" }}
              onPanEnd={(_, info) => {
                if (Math.abs(info.offset.x) < 70 || Math.abs(info.offset.x) < Math.abs(info.offset.y) * 1.5) return;
                if (info.offset.x < 0) advance();
                else if (page > 0) goBack();
              }}
            >
              <p>
                {speaking ? (
                  <SpokenText text={variant.pages[page]} at={narration.wordStart} end={narration.wordEnd} />
                ) : (
                  variant.pages[page]
                )}
              </p>
            </motion.div>

            {voiceReady && (
              <StoryAudio
                title={variant.title}
                pages={variant.pages}
                page={page}
                rate={Math.min(settings.rate, age.speechRate + 0.15)}
                voiceUri={settings.voiceUri}
                onPage={(next) => {
                  setDirection(1);
                  setPage(next);
                }}
                onDone={() => setPhase("journey")}
              />
            )}

            <div className="reader-actions">
              {voiceReady && (
                <button className="button button-soft" type="button" onClick={narrate}>
                  {narration.status === "playing" ? <Pause size={17} /> : <Play size={17} />}
                  {narration.status === "playing" ? "Pause reading" : narration.status === "paused" ? "Resume" : "Listen"}
                </button>
              )}
              {page > 0 && (
                <button className="button button-ghost" type="button" onClick={goBack}>
                  <ArrowLeft size={17} /> Back
                </button>
              )}
              <button className="button button-primary" type="button" onClick={advance}>
                {nextLabel} <ArrowRight size={17} />
              </button>
            </div>
          </article>
        </>
      ) : (
        <StoryJourney story={story} variant={variant} next={next} />
      )}
        </motion.div>
      </AnimatePresence>
      {filming && (
        <FilmPlayer
          slug={story.slug}
          title={variant.title}
          scripture={story.scripture}
          spec={scene}
          pages={variant.pages}
          rate={Math.min(settings.rate, age.speechRate + 0.15)}
          voiceUri={settings.voiceUri}
          next={next}
          onClose={closeFilm}
          onFinish={finishFilm}
        />
      )}
      {exploring && stageLive && <SceneExplorer slug={story.slug} title={variant.title} spec={scene} onClose={closeScene} />}
    </div>
  );
}
