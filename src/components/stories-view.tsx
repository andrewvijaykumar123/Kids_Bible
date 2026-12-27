"use client";

import { Bookmark, ChevronLeft, ChevronRight, Play, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { Sheet } from "@/components/sheet";
import { getAgeBand } from "@/content/ages";
import { STORIES } from "@/content/stories";
import { cn } from "@/lib/utils";
import { STORY_SHOTS } from "@/scenes/stories";
import { useScene } from "@/world/store";

export function StoriesView() {
  const { profile, ready } = useProfile();
  const [index, setIndex] = useState(0);
  const [finding, setFinding] = useState(false);
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const swipe = useRef<number | null>(null);
  const story = STORIES[index];
  // The backdrop becomes a living preview of the chosen story.
  const shots = STORY_SHOTS[story.slug];
  useScene(shots[shots.length > 2 ? 2 : 0]);

  const matches = useMemo(() => {
    const value = query.trim().toLowerCase();
    return STORIES.filter(
      (item) =>
        (!value || [item.title, item.theme, item.summary, item.scripture].some((text) => text.toLowerCase().includes(value))) &&
        (!savedOnly || profile?.savedStories.includes(item.slug)),
    );
  }, [query, savedOnly, profile]);

  if (!ready || !profile) {
    return <div className="content-loading" role="status"><span className="loading-orbit" /> Gathering stories…</div>;
  }

  const variant = story.variants[profile.ageId];
  const go = (step: number) => setIndex((value) => (value + step + STORIES.length) % STORIES.length);

  return (
    <div
      className="screen screen-bottom"
      onPointerDown={(event) => { swipe.current = event.clientX; }}
      onPointerUp={(event) => {
        const distance = event.clientX - (swipe.current ?? event.clientX);
        if (Math.abs(distance) > 60) go(distance < 0 ? 1 : -1);
        swipe.current = null;
      }}
    >
      <div className="carousel">
        <button type="button" className="round-button" aria-label="Previous story" onClick={() => go(-1)}><ChevronLeft /></button>
        <article className="panel story-slide" aria-live="polite">
          <span className="eyebrow">
            {story.theme} · {getAgeBand(profile.ageId).years}
            {profile.completedStories.includes(story.slug) && " · ✦ explored"}
          </span>
          <h1>{variant.title}</h1>
          <p>{story.subtitle}</p>
          <Link className="button button-primary button-big" href={`/stories/${story.slug}?play=1`} data-autofocus>
            <Play size={22} fill="currentColor" /> Play · {story.minutes} min
          </Link>
        </article>
        <button type="button" className="round-button" aria-label="Next story" onClick={() => go(1)}><ChevronRight /></button>
      </div>

      <div className="dots">
        {STORIES.map((item, i) => (
          <button key={item.slug} type="button" className={cn(i === index && "is-active")} aria-label={item.title} aria-current={i === index} onClick={() => setIndex(i)} />
        ))}
        <button type="button" className="button button-soft" onClick={() => setFinding(true)}><Search size={16} /> Find</button>
      </div>

      {finding && (
        <Sheet title="Find a story" onClose={() => setFinding(false)}>
          <input className="text-input" type="search" placeholder="Search a story or feeling…" aria-label="Search stories" value={query} onChange={(event) => setQuery(event.target.value)} />
          <button type="button" className={cn("button button-soft", savedOnly && "is-on")} aria-pressed={savedOnly} onClick={() => setSavedOnly((value) => !value)}>
            <Bookmark size={16} /> Saved only
          </button>
          <div className="choice-list">
            {matches.map((item) => (
              <button type="button" className="choice" key={item.slug} onClick={() => { setIndex(STORIES.indexOf(item)); setFinding(false); }}>
                <strong>{item.variants[profile.ageId].title}</strong><span>{item.theme}</span>
              </button>
            ))}
            {matches.length === 0 && <p>No stories here yet. Try another word.</p>}
          </div>
        </Sheet>
      )}
    </div>
  );
}
