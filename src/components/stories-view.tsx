"use client";

import { Bookmark, ChevronLeft, ChevronRight, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { StoryCard } from "@/components/story-card";
import { useProfile } from "@/components/profile-provider";
import { getAgeBand } from "@/content/ages";
import { CORE_STORY_CATALOG, CORE_STORY_DAYS, catalogTestament, catalogTitleForAge } from "@/content/stories/catalog";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 24;
const TESTAMENTS = ["All", "Old Testament", "New Testament"] as const;


export function StoriesView() {
  const { profile, ready } = useProfile();
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState("All");
  const [testament, setTestament] = useState<(typeof TESTAMENTS)[number]>("All");
  const [savedOnly, setSavedOnly] = useState(false);
  const [page, setPage] = useState(0);

  const themes = useMemo(
    () => ["All", ...Array.from(new Set(CORE_STORY_CATALOG.map((story) => story.theme)))],
    [],
  );
  const filtered = useMemo(() => {
    if (!profile) return [];
    const normalized = query.trim().toLowerCase();
    return CORE_STORY_CATALOG.filter((story) => {
      const title = catalogTitleForAge(story, profile.ageId);
      const matchesQuery =
        !normalized ||
        `${story.title} ${title} ${story.summary} ${story.theme} ${story.scripture}`
          .toLowerCase()
          .includes(normalized);
      const matchesTheme = theme === "All" || story.theme === theme;
      const matchesTestament =
        testament === "All" || catalogTestament(story) === testament;
      const matchesSaved = !savedOnly || profile.savedStories.includes(story.slug);
      return matchesQuery && matchesTheme && matchesTestament && matchesSaved;
    });
  }, [profile, query, savedOnly, testament, theme]);

  if (!ready || !profile) {
    return <div className="content-loading" role="status"><span className="loading-orbit" /> Gathering stories…</div>;
  }

  const age = getAgeBand(profile.ageId);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visibleStories = filtered.slice(
    currentPage * PAGE_SIZE,
    currentPage * PAGE_SIZE + PAGE_SIZE,
  );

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
          <span>of {CORE_STORY_DAYS} stories explored</span>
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
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(0);
            }}
          />
        </label>
        <div className="filter-chips" role="group" aria-label="Story theme">
          {themes.map((item) => (
            <button
              key={item}
              type="button"
              className={cn("filter-chip", theme === item && "is-active")}
              aria-pressed={theme === item}
              onClick={() => {
                setTheme(item);
                setPage(0);
              }}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="filter-chips testament-filter" role="group" aria-label="Testament">
          {TESTAMENTS.map((item) => (
            <button
              key={item}
              type="button"
              className={cn("filter-chip", testament === item && "is-active")}
              aria-pressed={testament === item}
              onClick={() => {
                setTestament(item);
                setPage(0);
              }}
            >
              {item}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={cn("save-filter", savedOnly && "is-active")}
          aria-pressed={savedOnly}
          onClick={() => {
            setSavedOnly((value) => !value);
            setPage(0);
          }}
        >
          <Bookmark size={16} fill={savedOnly ? "currentColor" : "none"} /> Saved
        </button>
      </section>

      {visibleStories.length > 0 ? (
        <>
          <div className="story-grid">
            {visibleStories.map((story) => (
              <StoryCard
                key={story.slug}
                story={story}
                ageId={profile.ageId}
                completed={profile.completedStories.includes(story.slug)}
              />
            ))}
          </div>
          {pageCount > 1 && (
            <nav className="story-pagination" aria-label="Story pages">
              <button
                type="button"
                className="button button-soft"
                disabled={currentPage === 0}
                onClick={() => setPage((value) => Math.max(0, value - 1))}
              >
                <ChevronLeft size={17} /> Previous
              </button>
              <span>
                Page {currentPage + 1} of {pageCount} · {filtered.length} stories
              </span>
              <button
                type="button"
                className="button button-soft"
                disabled={currentPage >= pageCount - 1}
                onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}
              >
                Next <ChevronRight size={17} />
              </button>
            </nav>
          )}
        </>
      ) : (
        <div className="empty-state">
          <Bookmark size={28} />
          <h2>No stories here yet</h2>
          <p>Try another word, theme, or Testament—or clear your filters to see every story.</p>
          <button
            type="button"
            className="button button-soft"
            onClick={() => {
              setQuery("");
              setTheme("All");
              setTestament("All");
              setSavedOnly(false);
              setPage(0);
            }}
          >
            Clear filters
          </button>
        </div>
      )}

      <div className="library-note">
        <span><Sparkles size={17} /></span>
        <p>
          A complete 365-day calendar, with every story shaped for all five age paths. The
          scheduled story is fixed for the day and is not changed by completion history. New and
          revised stories still require named theological, child-development, and safeguarding
          review before public launch.
        </p>
      </div>
    </div>
  );
}
