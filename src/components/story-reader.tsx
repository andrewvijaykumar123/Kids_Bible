"use client";

import { ArrowLeft, ArrowRight, Bookmark, Clock3, Pause, Play, Sparkles } from "lucide-react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, useSyncExternalStore, ViewTransition } from "react";
import { useMotionSettings, ReadingProgress } from "@/components/motion";
import { AnimatedTitle } from "@/components/titles";
import { pickVoice } from "@/lib/speech";
import { emitMascot } from "@/lib/mascot-bus";
import { duckSfx, feedback } from "@/lib/sfx";
import { useProfile } from "@/components/profile-provider";
import { StoryArtwork } from "@/components/story-artwork";
import { Scene } from "@/components/scene/scene";
import type { SceneSpec } from "@/components/scene/spec";
import { StoryJourney } from "@/components/story-journey";
import { getAgeBand } from "@/content/ages";
import type { Story } from "@/content/types";
import { EASE_OUT, pageTurnOffset, storyTransitionName } from "@/lib/motion";
import { cn } from "@/lib/utils";

function subscribeToNothing(): () => void {
  return () => {};
}

function getVoiceReady(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function SpokenText({ text, at }: { text: string; at: number }) {
  const rest = text.slice(at);
  const word = rest.match(/^\S+/)?.[0] ?? "";
  return (
    <>
      <span className="said-text">{text.slice(0, at)}</span>
      <mark className="saying-word">{word}</mark>
      {rest.slice(word.length)}
    </>
  );
}

export function StoryReader({ story, scene }: { story: Story; scene?: SceneSpec }) {
  const { profile, toggleSavedStory, setLastStory } = useProfile();
  const { reduce } = useMotionSettings();
  const activeAgeId = profile?.ageId ?? "9-12";
  const pageCount = story.variants[activeAgeId].pages.length;
  const savedPage =
    profile?.lastStory?.slug === story.slug
      ? Math.max(0, Math.min(profile.lastStory.page, pageCount - 1))
      : 0;
  const [pageOverride, setPageOverride] = useState<number | null>(null);
  const page = Math.min(pageOverride ?? savedPage, pageCount - 1);
  const setPage = (next: number | ((current: number) => number)) => {
    setPageOverride((current) =>
      typeof next === "function" ? next(current ?? savedPage) : next,
    );
  };
  const [phase, setPhase] = useState<"read" | "journey">("read");
  const [speaking, setSpeaking] = useState(false);
  const [spoken, setSpoken] = useState(0);
  const voiceReady = useSyncExternalStore(subscribeToNothing, getVoiceReady, () => false);
  const [direction, setDirection] = useState<1 | -1>(1);

  useEffect(() => {
    // Nudge mobile browsers to populate their voice list before the first tap.
    if (!voiceReady) return;
    window.speechSynthesis.getVoices();
    return () => {
      window.speechSynthesis.cancel();
    };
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
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const synth = window.speechSynthesis;
    const wasBusy = synth.speaking || synth.pending;
    if (wasBusy) synth.cancel();
    const utterance = new SpeechSynthesisUtterance(variant.pages[page]);
    utterance.lang = "en-US";
    const voice = pickVoice();
    if (voice) utterance.voice = voice;
    utterance.rate = age.speechRate;
    utterance.pitch = 1;
    // Keep every page at the API's maximum; iOS still follows the device volume.
    utterance.volume = 1;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    utterance.onboundary = (event) => setSpoken(event.charIndex);
    setSpoken(0);
    setSpeaking(true);
    // Chrome drops an utterance queued in the same tick as cancel().
    if (wasBusy) window.setTimeout(() => synth.speak(utterance), 60);
    else synth.speak(utterance);
  };

  const advance = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
    setDirection(1);
    feedback("page");
    if (page < variant.pages.length - 1) setPage((current) => current + 1);
    else setPhase("journey");
  };

  const goBack = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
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
            {scene ? (
              <Scene spec={scene} title={variant.title} className="reader-art scene-live" beat={page} />
            ) : (
              <StoryArtwork art={story.art} title={variant.title} className="reader-art" priority beat={page} />
            )}
          </ViewTransition>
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
                  <SpokenText text={variant.pages[page]} at={spoken} />
                ) : (
                  variant.pages[page]
                )}
              </p>
            </motion.div>

            <div className="reader-actions">
              {voiceReady && (
                <button className="button button-soft" type="button" onClick={narrate}>
                  {speaking ? <Pause size={17} /> : <Play size={17} />}
                  {speaking ? "Pause reading" : "Listen"}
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
        <StoryJourney story={story} variant={variant} />
      )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
