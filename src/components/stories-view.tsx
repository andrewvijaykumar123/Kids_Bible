"use client";

import { Bookmark, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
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
          <label className="search-box">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">Search stories</span>
            <input
              type="search"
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
          </label>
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
          <div className="filter-chips" role="group" aria-label="Story theme">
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
          <span className="filter-count" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? "story" : "stories"}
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
