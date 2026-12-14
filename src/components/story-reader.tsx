"use client";

import { ArrowLeft, ArrowRight, Bookmark, Clock3, Pause, Play, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { StoryArtwork } from "@/components/story-artwork";
import { StoryJourney } from "@/components/story-journey";
import { AGE_IDS, getAgeBand } from "@/content/ages";
import type { AgeId, Story } from "@/content/types";
import { cn } from "@/lib/utils";

export function StoryReader({ story }: { story: Story }) {
  const { profile, toggleSavedStory } = useProfile();
  const saved = profile?.savedStories.includes(story.slug) ?? false;

  return (
    <div className="reader-page">
      <header className="reader-topbar">
        <Link className="back-link" href="/stories">
          <ArrowLeft size={17} /> Stories
        </Link>
        <div className="reader-top-meta">
          <span className="age-chip">
            {AGE_IDS.map((ageId) => {
              const band = getAgeBand(ageId);
              return (
                <span key={ageId} className="age-variant" data-age-variant={ageId}>
                  {band.years} · {band.stage}
                </span>
              );
            })}
          </span>
          <button
            className={cn("icon-button bookmark-button", saved && "is-saved")}
            type="button"
            aria-pressed={saved}
            aria-label={saved ? "Remove from saved stories" : "Save story"}
            onClick={() => toggleSavedStory(story.slug)}
          >
            <Bookmark size={19} fill={saved ? "currentColor" : "none"} />
          </button>
        </div>
      </header>

      <StoryArtwork art={story.art} title={story.title} className="reader-art" priority />

      {/*
        Every age path is rendered once and CSS shows the stored one (see
        .age-variant in base.css). That keeps the full story in the static HTML,
        so it is readable before — and even without — hydration.
      */}
      {AGE_IDS.map((ageId) => (
        <StoryAgeVariant key={ageId} story={story} ageId={ageId} />
      ))}
    </div>
  );
}

function StoryAgeVariant({ story, ageId }: { story: Story; ageId: AgeId }) {
  const { profile, ready } = useProfile();
  const [page, setPage] = useState(0);
  const [phase, setPhase] = useState<"read" | "journey">("read");
  const [speaking, setSpeaking] = useState(false);

  // `ready` is false on the server and during hydration, so the listen button
  // stays out of the first paint and no hydration mismatch is possible.
  const voiceReady = ready && "speechSynthesis" in window;

  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  const age = getAgeBand(ageId);
  const variant = story.variants[ageId];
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
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(variant.pages[page]);
    utterance.rate = age.speechRate;
    utterance.pitch = 1;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const advance = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
    if (page < variant.pages.length - 1) setPage((current) => current + 1);
    else setPhase("journey");
  };

  return (
    <section className="age-variant reader-variant" data-age-variant={ageId}>
      {phase === "read" ? (
        <article className="reader-card">
          <div className="reader-progress">
            <div className="reader-progress-track">
              <span style={{ width: `${progress}%` }} />
            </div>
            <span>Part {page + 1} of {variant.pages.length}</span>
          </div>

          <div className="reader-title-row">
            <div>
              <span className="eyebrow">
                <Sparkles size={14} aria-hidden="true" /> {story.theme} ·{" "}
                {completed ? "Visited before" : "A story to enter"}
              </span>
              <h1>{variant.title}</h1>
              <p className="reader-scripture">{story.scripture} · WEB</p>
            </div>
            <span className="reader-time">
              <Clock3 size={15} aria-hidden="true" /> {variant.minutes ?? story.minutes} min
            </span>
          </div>

          <div className="reader-text" key={page}>
            <p>{variant.pages[page]}</p>
          </div>

          {(variant.contentNote || variant.keyTerms?.length) && (
            <div className="reader-notes">
              {variant.contentNote && <p className="reader-content-note">{variant.contentNote}</p>}
              {variant.keyTerms?.length ? (
                <dl className="reader-terms">
                  {variant.keyTerms.map((item) => (
                    <div key={item.term}>
                      <dt>{item.term}</dt>
                      <dd>{item.meaning}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
          )}

          <div className="reader-actions">
            {voiceReady && (
              <button className="button button-soft" type="button" onClick={narrate}>
                {speaking ? <Pause size={17} /> : <Play size={17} />}
                {speaking ? "Pause reading" : "Listen"}
              </button>
            )}
            <button className="button button-primary" type="button" onClick={advance}>
              {nextLabel} <ArrowRight size={17} />
            </button>
          </div>
        </article>
      ) : (
        <StoryJourney story={story} variant={variant} />
      )}
    </section>
  );
}
