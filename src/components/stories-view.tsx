"use client";

import { Bookmark, ChevronLeft, ChevronRight, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { StoryCard } from "@/components/story-card";
import { useProfile } from "@/components/profile-provider";
import { AGE_IDS, getAgeBand } from "@/content/ages";
import type { StoryListItem } from "@/content/stories";
import { cn } from "@/lib/utils";

export function StoriesView({ stories }: { stories: readonly StoryListItem[] }) {
  const { profile } = useProfile();
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState("All");
  const [savedOnly, setSavedOnly] = useState(false);
  const [railEdges, setRailEdges] = useState({ start: false, end: false });
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    let frame = 0;
    const update = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        setRailEdges({
          start: rail.scrollLeft > 4,
          end: rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 4,
        });
      });
    };
    update();
    rail.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(rail);
    return () => {
      window.cancelAnimationFrame(frame);
      rail.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  const scrollRail = (direction: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: direction * Math.max(240, rail.clientWidth * 0.7), behavior: "smooth" });
  };

  const themes = useMemo(() => ["All", ...Array.from(new Set(stories.map((story) => story.theme)))], [stories]);
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const saved = profile?.savedStories ?? [];
    return stories.filter((story) => {
      const matchesQuery =
        !normalized ||
        `${story.title} ${story.subtitle} ${Object.values(story.variantTitles).join(" ")} ${story.theme} ${story.scripture}`
          .toLowerCase()
          .includes(normalized);
      const matchesTheme = theme === "All" || story.theme === theme;
      const matchesSaved = !savedOnly || saved.includes(story.slug);
      return matchesQuery && matchesTheme && matchesSaved;
    });
  }, [profile, query, savedOnly, stories, theme]);

  return (
    <div className="library-page">
      <section className="library-heading">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} aria-hidden="true" />
            {AGE_IDS.map((ageId) => {
              const band = getAgeBand(ageId);
              return (
                <span key={ageId} className="age-variant" data-age-variant={ageId}>
                  {band.name} · {band.years}
                </span>
              );
            })}
          </span>
          <h1>Stories that grow<br /><em>with you.</em></h1>
          <p>
            Every story is shaped for your age path. Read, listen, wonder, and choose one small
            way to live it out.
          </p>
        </div>
        <div className="library-stat">
          <strong>{profile?.completedStories.length ?? 0}</strong>
          <span>of {stories.length} stories explored</span>
          <Link href="/welcome">Change age path</Link>
        </div>
      </section>

      <section className="library-controls" aria-label="Filter stories">
        <div className="library-search-row">
          <div className="search-box">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search stories"
              placeholder="Search a story or feeling…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="button"
            className={cn("save-filter", savedOnly && "is-active")}
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly((value) => !value)}
          >
            <Bookmark size={16} fill={savedOnly ? "currentColor" : "none"} /> Saved
          </button>
        </div>
        <div className="filter-row">
          <span className="filter-label">Themes</span>
          <div className="filter-rail">
            <div className="filter-chips" role="group" aria-label="Story theme" ref={railRef}>
              {themes.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={cn("filter-chip", theme === item && "is-active")}
                  aria-pressed={theme === item}
                  onClick={() => setTheme(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="filter-scroll-controls">
              <button
                type="button"
                aria-label="Show previous themes"
                disabled={!railEdges.start}
                onClick={() => scrollRail(-1)}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Show more themes"
                disabled={!railEdges.end}
                onClick={() => scrollRail(1)}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
          <span className="filter-count" aria-hidden="true">
            {filtered.length} {filtered.length === 1 ? "story" : "stories"}
          </span>
          <span className="sr-only" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? "story" : "stories"} found
          </span>
        </div>
      </section>

      {filtered.length > 0 ? (
        <div className="story-grid">
          {filtered.map((story) => (
            <StoryCard
              key={story.slug}
              story={story}
              completed={profile?.completedStories.includes(story.slug) ?? false}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Bookmark size={28} />
          <h2>No stories here yet</h2>
          <p>Try another word or theme, or clear your filters to see every story.</p>
          <button
            type="button"
            className="button button-soft"
            onClick={() => {
              setQuery("");
              setTheme("All");
              setSavedOnly(false);
            }}
          >
            Clear filters
          </button>
        </div>
      )}

      <div className="library-note">
        <span><Sparkles size={17} /></span>
        <p>
          A complete 365-day calendar plus a leap-day bonus, with every story shaped for all five
          age paths. The library also keeps previously published bonus stories available.
        </p>
      </div>
    </div>
  );
}
