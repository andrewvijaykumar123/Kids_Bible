"use client";

import { Bookmark, ChevronLeft, ChevronRight, Play, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Stagger, StaggerItem, useMotionSettings } from "@/components/motion";
import { SagaShelf } from "@/components/saga-shelf";
import { StoryCard } from "@/components/story-card";
import { useProfile } from "@/components/profile-provider";
import { getAgeBand } from "@/content/ages";
import { LIBRARY_CATALOG, bibleOrderKey, bookOf, catalogTestament, catalogTitleForAge } from "@/content/stories/catalog";
import { useReadingPrefs } from "@/components/reading-prefs";
import { sceneSpecFor } from "@/components/scene/spec";
import { Scene } from "@/components/scene/scene";
import { StoryPoster } from "@/components/story-poster";
import { StoryMap, eraOf } from "@/components/story-map";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 24;
const TESTAMENTS = ["All", "Old Testament", "New Testament"] as const;
const KINDS = [
  { id: "all", label: "Everything" },
  { id: "story", label: "Stories" },
  { id: "teaching", label: "Teaching" },
  { id: "poem", label: "Poems" },
  { id: "prophecy", label: "Prophecy" },
] as const;
const SHOWS_DEUTERO = new Set(["catholic", "orthodox"]);


export function StoriesView() {
  const { profile } = useProfile();
  const { tradition } = useReadingPrefs();
  const { reduce } = useMotionSettings();
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState("All");
  const [testament, setTestament] = useState<(typeof TESTAMENTS)[number]>("All");
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("all");
  const [book, setBook] = useState("All");
  const [era, setEra] = useState("all");
  const [order, setOrder] = useState<"bible" | "plan">("bible");
  const [savedOnly, setSavedOnly] = useState(false);
  const [page, setPage] = useState(0);

  const library = useMemo(
    () => LIBRARY_CATALOG.filter((story) => !story.deutero || SHOWS_DEUTERO.has(tradition)),
    [tradition],
  );
  const themes = useMemo(
    () => ["All", ...Array.from(new Set(library.map((story) => story.theme)))],
    [library],
  );
  const books = useMemo(
    () => ["All", ...Array.from(new Set(library.map((story) => bookOf(story.scripture))))],
    [library],
  );
  const ageId = profile?.ageId ?? "9-12";
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const list = library.filter((story) => {
      const title = catalogTitleForAge(story, ageId);
      const matchesQuery =
        !normalized ||
        `${story.title} ${title} ${story.summary} ${story.theme} ${story.scripture}`
          .toLowerCase()
          .includes(normalized);
      const matchesTheme = theme === "All" || story.theme === theme;
      const matchesTestament =
        testament === "All" || catalogTestament(story) === testament;
      const matchesKind = kind === "all" || story.kind === kind;
      const matchesBook = book === "All" || bookOf(story.scripture) === book;
      const matchesEra = era === "all" || eraOf(story) === era;
      const matchesSaved =
        !savedOnly || (profile?.savedStories.includes(story.slug) ?? false);
      return matchesQuery && matchesTheme && matchesTestament && matchesKind && matchesBook && matchesEra && matchesSaved;
    });
    if (order === "plan") {
      return [...list].sort((a, b) => (a.day || 999) - (b.day || 999) || bibleOrderKey(a.scripture) - bibleOrderKey(b.scripture));
    }
    return list;
  }, [ageId, book, era, kind, library, order, profile, query, savedOnly, testament, theme]);

  const age = getAgeBand(ageId);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visibleStories = filtered.slice(
    currentPage * PAGE_SIZE,
    currentPage * PAGE_SIZE + PAGE_SIZE,
  );
  const continueStory = profile?.lastStory
    ? library.find((story) => story.slug === profile?.lastStory?.slug) ?? null
    : null;
  const continuePage = continueStory
    ? Math.max(0, Math.min(profile?.lastStory?.page ?? 0, 20))
    : 0;
  const completedCount = profile?.completedStories.length ?? 0;

  return (
    <div className="library-page">
      <motion.section
        className="library-heading"
        initial={reduce ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduce ? 0 : 0.46, ease: [0.22, 1, 0.36, 1] }}
      >
        <div>
          <span className="eyebrow"><Sparkles size={14} /> {age.name}, {age.years}</span>
          <h1>Stories that grow<br /><em>with you.</em></h1>
          <p>
            Every story is shaped for your age path. Read, listen, wonder, and choose one small
            way to live it out.
          </p>
        </div>
        <div className="library-stat">
          <strong>{completedCount}</strong>
          <span>of {library.length} stories explored</span>
          <Link href="/welcome">Change age path</Link>
        </div>
      </motion.section>

      {continueStory && (
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0 : 0.42, delay: reduce ? 0 : 0.08 }}
        >
          <Link className="continue-reading-card" href={`/stories/${continueStory.slug}`}>
            <StoryPoster
              slug={continueStory.slug}
              title={continueStory.title}
              className="continue-reading-art"
              fallback={<Scene spec={sceneSpecFor(continueStory)} title={continueStory.title} className="continue-reading-art" />}
            />
            <span className="continue-reading-copy">
              <span className="eyebrow">
                <Play size={13} fill="currentColor" />{" "}
                {profile?.completedStories.includes(continueStory.slug) ? "Revisit a story" : "Continue your journey"}
              </span>
              <strong>{catalogTitleForAge(continueStory, ageId)}</strong>
              <span>
                {continuePage > 0
                  ? `Pick up at part ${continuePage + 1}`
                  : "Open where you left off"}
              </span>
            </span>
            <span className="continue-reading-arrow" aria-hidden="true">→</span>
          </Link>
        </motion.div>
      )}

      <SagaShelf completed={profile?.completedStories ?? []} />

      <StoryMap
        stories={library}
        active={era}
        onSelect={(id) => {
          setEra(id);
          setPage(0);
        }}
      />

      <section className="library-controls" aria-label="Filter stories">
        <div className="library-controls-top">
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
          <button
            type="button"
            className={cn("save-filter", savedOnly && "is-active")}
            aria-pressed={savedOnly}
            aria-label="Saved stories"
            disabled={!profile}
            title={!profile ? "Choose a path to save stories" : undefined}
            onClick={() => {
              setSavedOnly((value) => !value);
              setPage(0);
            }}
          >
            <Bookmark size={16} fill={savedOnly ? "currentColor" : "none"} aria-hidden="true" /> <span>Saved</span>
          </button>
          <div className="library-quick-filters">
            <label className="library-select">
              <span>Theme</span>
              <select
                aria-label="Theme"
                value={theme}
                onChange={(event) => {
                  setTheme(event.target.value);
                  setPage(0);
                }}
              >
                {themes.map((item) => (
                  <option value={item} key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="library-select">
              <span>Testament</span>
              <select
                aria-label="Testament"
                value={testament}
                onChange={(event) => {
                  setTestament(event.target.value as (typeof TESTAMENTS)[number]);
                  setPage(0);
                }}
              >
                {TESTAMENTS.map((item) => (
                  <option value={item} key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="library-select">
              <span>Type</span>
              <select
                aria-label="Type"
                value={kind}
                onChange={(event) => {
                  setKind(event.target.value as (typeof KINDS)[number]["id"]);
                  setPage(0);
                }}
              >
                {KINDS.map((item) => (
                  <option value={item.id} key={item.id}>{item.label}</option>
                ))}
              </select>
            </label>
            <label className="library-select">
              <span>Book</span>
              <select
                aria-label="Book"
                value={book}
                onChange={(event) => {
                  setBook(event.target.value);
                  setPage(0);
                }}
              >
                {books.map((item) => (
                  <option value={item} key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="library-select">
              <span>Order</span>
              <select
                aria-label="Order"
                value={order}
                onChange={(event) => {
                  setOrder(event.target.value as "bible" | "plan");
                  setPage(0);
                }}
              >
                <option value="bible">Bible order</option>
                <option value="plan">Daily plan</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      {visibleStories.length > 0 ? (
        <>
          <Stagger className="story-grid">
            {visibleStories.map((story) => (
              <StaggerItem className="story-motion-card" key={story.slug}>
                <StoryCard
                  story={story}
                  ageId={ageId}
                  completed={profile?.completedStories.includes(story.slug) ?? false}
                />
              </StaggerItem>
            ))}
          </Stagger>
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
                Page {currentPage + 1} of {pageCount}, {filtered.length} stories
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
          <p>Try another word, theme, or Testament. Or clear your filters to see every story.</p>
          <button
            type="button"
            className="button button-soft"
            onClick={() => {
              setQuery("");
              setTheme("All");
              setTestament("All");
              setKind("all");
              setBook("All");
              setEra("all");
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
