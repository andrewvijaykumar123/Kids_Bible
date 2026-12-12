"use client";

import { Bookmark, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { StoryCard } from "@/components/story-card";
import { useProfile } from "@/components/profile-provider";
import { getAgeBand } from "@/content/ages";
import { STORIES } from "@/content/stories";
import { cn } from "@/lib/utils";

export function StoriesView() {
  const { profile, ready } = useProfile();
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState("All");
  const [savedOnly, setSavedOnly] = useState(false);

  const themes = useMemo(() => ["All", ...Array.from(new Set(STORIES.map((story) => story.theme)))], []);
  const filtered = useMemo(() => {
    if (!profile) return [];
    const normalized = query.trim().toLowerCase();
    return STORIES.filter((story) => {
      const variant = story.variants[profile.ageId];
      const matchesQuery =
        !normalized ||
        `${story.title} ${story.subtitle} ${variant.title} ${story.theme} ${story.scripture}`
          .toLowerCase()
          .includes(normalized);
      const matchesTheme = theme === "All" || story.theme === theme;
      const matchesSaved = !savedOnly || profile.savedStories.includes(story.slug);
      return matchesQuery && matchesTheme && matchesSaved;
    });
  }, [profile, query, savedOnly, theme]);

  if (!ready || !profile) {
    return <div className="content-loading" role="status"><span className="loading-orbit" /> Gathering stories…</div>;
  }

  const age = getAgeBand(profile.ageId);

  return (
    <div className="library-page">
      <section className="library-heading">
        <div>
          <span className="eyebrow"><Sparkles size={14} /> {age.name} · {age.years}</span>
          <h1>Stories that grow<br /><em>with you.</em></h1>
          <p>
            Every story is shaped for your age path. Read, listen, wonder, and choose one small
            way to live it out.
          </p>
        </div>
        <div className="library-stat">
          <strong>{profile.completedStories.length}</strong>
          <span>of {STORIES.length} stories explored</span>
          <Link href="/welcome">Change age path</Link>
        </div>
      </section>

      <section className="library-controls" aria-label="Filter stories">
        <label className="search-box">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search stories</span>
          <input
            type="search"
            placeholder="Search a story or feeling…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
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
        <button
          type="button"
          className={cn("save-filter", savedOnly && "is-active")}
          aria-pressed={savedOnly}
          onClick={() => setSavedOnly((value) => !value)}
        >
          <Bookmark size={16} fill={savedOnly ? "currentColor" : "none"} /> Saved
        </button>
      </section>

      {filtered.length > 0 ? (
        <div className="story-grid">
          {filtered.map((story) => (
            <StoryCard
              key={story.slug}
              story={story}
              ageId={profile.ageId}
              completed={profile.completedStories.includes(story.slug)}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Bookmark size={28} />
          <h2>No stories here yet</h2>
          <p>Try another word or theme—or clear your filters to see every story.</p>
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
          New stories must pass age-specific drafting and theological review before publication.
          This pilot collection uses the public-domain World English Bible.
        </p>
      </div>
    </div>
  );
}
