"use client";

import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Pause,
  Play,
  Square,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ChapterGlossary, GlossaryPanel } from "@/components/bible-glossary";
import { BibleAiStudy } from "@/components/ai/bible-ai-study";
import { VerseText } from "@/components/bible-verse-text";
import { useProfile } from "@/components/profile-provider";
import { getAgeBand } from "@/content/ages";
import {
  SECTION_GUIDES,
  TESTAMENT_LABELS,
  type BibleBook,
} from "@/content/bible/books";
import {
  GLOSSARY_PATTERN,
  getGlossaryEntry,
  type GlossaryEntry,
} from "@/content/bible/glossary";
import {
  BIBLE_TRANSLATION,
  bookmarkKey,
  chapterHref,
  clampChapter,
  formatBibleReference,
  getAdjacentChapter,
  getChapter,
  loadBibleBook,
  prefetchBibleBook,
  type BibleBookData,
  type BibleChapter,
} from "@/lib/bible";
import { cn } from "@/lib/utils";
import { paginate } from "@/player/timeline";

function subscribeToNothing(): () => void {
  return () => {};
}

function getVoiceReady(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function BibleReader({ book }: { book: BibleBook }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { profile, ready, setLastBibleReading, toggleBibleBookmark } = useProfile();

  const [chapter, setChapter] = useState(() =>
    clampChapter(book, searchParams.get("chapter")),
  );
  const [bookData, setBookData] = useState<BibleBookData | null>(null);
  const [loadError, setLoadError] = useState<{ slug: string; message: string } | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [glossaryEntry, setGlossaryEntry] = useState<GlossaryEntry | null>(null);
  const [glossaryVerse, setGlossaryVerse] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [activeVerse, setActiveVerse] = useState<number | null>(null);
  const [scrollMode, setScrollMode] = useState(false);
  const [page, setPage] = useState(0);
  const speechRun = useRef(0);
  const voiceReady = useSyncExternalStore(
    subscribeToNothing,
    getVoiceReady,
    () => false,
  );

  useEffect(() => {
    let active = true;

    loadBibleBook(book.slug)
      .then((data) => {
        if (!active) return;
        setBookData(data);
        setLoadError(null);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setLoadError({
          slug: book.slug,
          message:
            reason instanceof Error
              ? reason.message
              : "The Bible text could not be loaded.",
        });
      });

    return () => {
      active = false;
    };
  }, [book.slug, reloadToken]);

  useEffect(() => {
    const onPopState = () => {
      const value = new URLSearchParams(window.location.search).get("chapter");
      setChapter(clampChapter(book, value));
      speechRun.current += 1;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setSpeaking(false);
      setPaused(false);
      setActiveVerse(null);
      setGlossaryEntry(null);
      setPage(0);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [book]);

  useEffect(() => {
    return () => {
      speechRun.current += 1;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const chapterData: BibleChapter | undefined = bookData
    ? getChapter(bookData, chapter)
    : undefined;
  const error = loadError?.slug === book.slug ? loadError.message : null;
  const loading = !error && bookData?.slug !== book.slug;

  useEffect(() => {
    if (!chapterData || !ready || !profile) return;
    const current = profile.lastBibleReading;
    if (current?.bookSlug === book.slug && current.chapter === chapter) return;
    setLastBibleReading(book.slug, chapter);
  }, [
    chapter,
    chapterData,
    book.slug,
    profile,
    ready,
    setLastBibleReading,
  ]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.title = `${formatBibleReference(book, chapter)} · Kids Bible`;
  }, [book, chapter]);

  useEffect(() => {
    const adjacent = getAdjacentChapter(book, chapter, 1);
    if (adjacent && adjacent.book.slug !== book.slug) {
      prefetchBibleBook(adjacent.book.slug);
    }
  }, [book, chapter]);

  const glossaryEntries = useMemo(() => {
    if (!chapterData) return [];
    const found = new Map<string, GlossaryEntry>();
    const pattern = new RegExp(GLOSSARY_PATTERN.source, "giu");
    for (const verse of chapterData.verses) {
      for (const match of verse.text.matchAll(pattern)) {
        const entry = getGlossaryEntry(match[0]);
        if (entry) found.set(entry.id, entry);
      }
    }
    return [...found.values()].sort((a, b) => a.term.localeCompare(b.term));
  }, [chapterData]);

  if (!ready || !profile) {
    return (
      <div className="content-loading" role="status">
        <span className="loading-orbit" /> Opening your Bible…
      </div>
    );
  }

  const age = getAgeBand(profile.ageId);
  const isLittle = age.readingTier === "little";
  const intro = isLittle ? book.intro : book.context;
  const guide = SECTION_GUIDES[book.section][age.readingTier];
  const reference = formatBibleReference(book, chapter);
  const saved = profile.bibleBookmarks.includes(bookmarkKey(book, chapter));
  const previous = getAdjacentChapter(book, chapter, -1);
  const next = getAdjacentChapter(book, chapter, 1);

  const versePages = paginate(chapterData?.verses ?? [], isLittle ? 320 : 620);
  const spokenPage = versePages.findIndex((items) => items.some((verse) => verse.number === activeVerse));
  const shownPage = spokenPage >= 0 ? spokenPage : Math.min(page, Math.max(0, versePages.length - 1));
  const shownVerses = scrollMode ? (chapterData?.verses ?? []) : (versePages[shownPage] ?? []);
  const turnPage = (step: number) => {
    if (speaking) stopSpeech();
    setPage(Math.max(0, Math.min(versePages.length - 1, shownPage + step)));
  };

  const openGlossary = (entry: GlossaryEntry, verse?: number) => {
    if (verse) {
      setGlossaryVerse(verse);
    } else {
      const first = chapterData?.verses.find((item) =>
        item.text.toLowerCase().includes(entry.term.toLowerCase()),
      );
      setGlossaryVerse(first?.number ?? 1);
    }
    setGlossaryEntry(entry);
  };

  const stopSpeech = () => {
    speechRun.current += 1;
    if (voiceReady) window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
    setActiveVerse(null);
  };

  const speakFrom = (startVerse: number) => {
    if (!voiceReady || !chapterData) return;
    stopSpeech();
    const run = speechRun.current;
    const verses = chapterData.verses.filter((verse) => verse.number >= startVerse);
    let index = 0;

    const speakNext = () => {
      if (run !== speechRun.current) return;
      const verse = verses[index];
      index += 1;
      if (!verse) {
        setSpeaking(false);
        setPaused(false);
        setActiveVerse(null);
        return;
      }

      setActiveVerse(verse.number);
      const utterance = new SpeechSynthesisUtterance(verse.text);
      utterance.lang = "en-US";
      utterance.rate = age.speechRate;
      utterance.pitch = 1;
      utterance.onend = () => {
        if (run === speechRun.current) speakNext();
      };
      utterance.onerror = () => {
        if (run !== speechRun.current) return;
        setSpeaking(false);
        setPaused(false);
        setActiveVerse(null);
      };
      window.speechSynthesis.speak(utterance);
    };

    setSpeaking(true);
    setPaused(false);
    speakNext();
  };

  const toggleListening = () => {
    if (!speaking) {
      speakFrom(activeVerse ?? 1);
      return;
    }
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    } else {
      window.speechSynthesis.pause();
      setPaused(true);
    }
  };

  const goToChapter = (value: number) => {
    const target = clampChapter(book, value);
    if (target === chapter) return;
    stopSpeech();
    setChapter(target);
    setGlossaryEntry(null);
    setPage(0);
    const url = `${pathname}?chapter=${target}`;
    window.history.pushState({ chapter: target }, "", url);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  const goToAdjacent = (target: ReturnType<typeof getAdjacentChapter>) => {
    if (!target) return;
    if (target.book.slug === book.slug) {
      goToChapter(target.chapter);
      return;
    }
    stopSpeech();
    router.push(chapterHref(target.book, target.chapter));
  };

  return (
    <div className="bible-reader" data-tier={age.readingTier}>
      <header className="reader-topbar">
        <Link className="back-link" href="/bible">
          <ArrowLeft size={17} /> All books
        </Link>
        <div className="reader-top-meta">
          <span className="age-chip">
            {age.years} · {isLittle ? "Grown-up & me" : age.stage}
          </span>
          <button
            className={cn("icon-button bookmark-button", saved && "is-saved")}
            type="button"
            aria-pressed={saved}
            aria-label={saved ? `Remove ${reference} bookmark` : `Bookmark ${reference}`}
            onClick={() => toggleBibleBookmark(bookmarkKey(book, chapter))}
          >
            <Bookmark size={19} fill={saved ? "currentColor" : "none"} />
          </button>
        </div>
      </header>

      <section className="bible-reader-hero">
        <div>
          <span className="eyebrow">
            {book.section} · {TESTAMENT_LABELS[book.testament]}
          </span>
          <h1>{book.name}</h1>
          <p className="bible-reader-ref">
            {reference} · {chapterData?.verses.length ?? "…"} verses
            {isLittle ? " · Read with a grown-up" : ""}
          </p>
        </div>
        <div className="bible-reader-tools">
          {voiceReady ? (
            <>
              <button className="button button-primary" type="button" onClick={toggleListening}>
                {speaking ? paused ? <Play size={17} /> : <Pause size={17} /> : <Headphones size={17} />}
                {speaking ? (paused ? "Resume" : "Pause") : "Listen"}
              </button>
              {speaking && (
                <button
                  className="icon-button bible-stop-button"
                  type="button"
                  onClick={stopSpeech}
                  aria-label="Stop listening"
                >
                  <Square size={16} />
                </button>
              )}
            </>
          ) : (
            <span className="bible-voice-note">Listening is not available in this browser.</span>
          )}
        </div>
      </section>

      <div className="bible-chapter-strip" aria-label="Chapter navigation">
        <button
          className="chapter-step"
          type="button"
          disabled={!previous}
          onClick={() => goToAdjacent(previous)}
          aria-label={previous ? `Read ${formatBibleReference(previous.book, previous.chapter)}` : "First chapter"}
        >
          <ChevronLeft size={17} />
          <span>{previous ? (previous.book.slug === book.slug ? `Chapter ${previous.chapter}` : previous.book.shortName) : "Start"}</span>
        </button>

        <label className="bible-chapter-select">
          <span>Chapter</span>
          <select value={chapter} onChange={(event) => goToChapter(Number(event.target.value))}>
            {Array.from({ length: book.chapters }, (_, index) => index + 1).map((number) => (
              <option value={number} key={number}>
                {number} of {book.chapters}
              </option>
            ))}
          </select>
        </label>

        <button
          className="chapter-step"
          type="button"
          disabled={!next}
          onClick={() => goToAdjacent(next)}
          aria-label={next ? `Read ${formatBibleReference(next.book, next.chapter)}` : "Last chapter"}
        >
          <span>{next ? (next.book.slug === book.slug ? `Chapter ${next.chapter}` : next.book.shortName) : "End"}</span>
          <ChevronRight size={17} />
        </button>
      </div>

      <div className="bible-context">
        <aside className="bible-before">
          {isLittle && (
            <span className="together-badge">
              <Users size={14} /> Grown-up & me
            </span>
          )}
          <span className="eyebrow">Before you read</span>
          <p>{intro}</p>
          <ChapterGlossary
            entries={glossaryEntries}
            tier={age.readingTier}
            onSelect={(entry) => openGlossary(entry)}
          />
        </aside>

        {book.contentNote && (
          <aside className="bible-content-note" role="note">
            <span>Grown-up note</span>
            <p>{book.contentNote}</p>
          </aside>
        )}
      </div>

      <article className="bible-paper" aria-busy={loading}>
        <header className="bible-paper-heading">
          <div>
            <span>{book.name}</span>
            <strong>{chapter}</strong>
          </div>
          <span className="bible-paper-translation">{BIBLE_TRANSLATION.abbreviation}</span>
        </header>

        {loading ? (
          <div className="bible-text-skeleton" role="status">
            <span className="loading-orbit" />
            <p>Opening {reference}…</p>
            {Array.from({ length: 7 }, (_, index) => (
              <span className="skeleton-line" key={index} />
            ))}
          </div>
        ) : error ? (
          <div className="bible-load-error" role="alert">
            <h2>This chapter did not open.</h2>
            <p>{error}</p>
            <button
              className="button button-soft"
              type="button"
              onClick={() => {
                setLoadError(null);
                setReloadToken((value) => value + 1);
              }}
            >
              Try again
            </button>
          </div>
        ) : chapterData ? (
          <>
            <div className="bible-text" aria-label={reference}>
              {shownVerses.map((verse) => (
                <p
                  className={cn("bible-verse", activeVerse === verse.number && "is-speaking")}
                  id={`verse-${verse.number}`}
                  key={verse.number}
                >
                  <button
                    className="verse-number"
                    type="button"
                    onClick={() => speakFrom(verse.number)}
                    aria-label={`Listen from ${reference}:${verse.number}`}
                  >
                    {verse.number}
                  </button>
                  <span className="verse-body">
                    <VerseText text={verse.text} onSelect={(entry) => openGlossary(entry, verse.number)} />
                  </span>
                </p>
              ))}
            </div>

            <div className="page-turn">
              {!scrollMode && (
                <>
                  <button type="button" className="button button-soft" disabled={shownPage === 0} onClick={() => turnPage(-1)}><ChevronLeft size={18} /> Back</button>
                  <span>Page {shownPage + 1} of {versePages.length}</span>
                  <button type="button" className="button button-primary" disabled={shownPage >= versePages.length - 1} onClick={() => turnPage(1)}>Turn <ChevronRight size={18} /></button>
                </>
              )}
              <button type="button" className="quiet-link" onClick={() => setScrollMode((value) => !value)}>
                {scrollMode ? "Page view" : "Scroll view"}
              </button>
            </div>

            <footer className="bible-paper-footer">
              <div className="bible-talk">
                <span className="eyebrow">
                  {isLittle ? "Wonder together" : age.readingTier === "young" ? "Talk about it" : "Reflect"}
                </span>
                <p>{guide}</p>
                {isLittle && (
                  <p className="bible-caregiver-pause">
                    Pause here. Ask: “What did you notice?” You do not need to explain every
                    detail. Let the story be enough for today.
                  </p>
                )}
              </div>

              <div className="bible-pager">
                <button
                  className="bible-pager-button"
                  type="button"
                  disabled={!previous}
                  onClick={() => goToAdjacent(previous)}
                >
                  <ChevronLeft size={18} />
                  <span>
                    <small>Previous</small>
                    <strong>{previous ? formatBibleReference(previous.book, previous.chapter) : "Start of the Bible"}</strong>
                  </span>
                </button>
                <button
                  className="bible-pager-button is-next"
                  type="button"
                  disabled={!next}
                  onClick={() => goToAdjacent(next)}
                >
                  <span>
                    <small>Next</small>
                    <strong>{next ? formatBibleReference(next.book, next.chapter) : "The end"}</strong>
                  </span>
                  <ArrowRight size={18} />
                </button>
              </div>

              <p className="bible-translation">
                {BIBLE_TRANSLATION.name} ({BIBLE_TRANSLATION.abbreviation}),{" "}
                {BIBLE_TRANSLATION.edition}. Public domain.{" "}
                <a href={BIBLE_TRANSLATION.source} target="_blank" rel="noreferrer">
                  eBible.org
                </a>
                . Save it for offline reading in the grown-up space.
              </p>
            </footer>
          </>
        ) : (
          <div className="bible-load-error" role="alert">
            <h2>Chapter not found</h2>
            <p>Choose another chapter from the list above.</p>
          </div>
        )}
      </article>

      {chapterData && (
        <BibleAiStudy
          key={`${book.slug}:${chapter}`}
          book={book}
          chapter={chapter}
          verseCount={chapterData.verses.length}
          ageId={profile.ageId}
          readingTier={age.readingTier}
        />
      )}

      {glossaryEntry && (
        <GlossaryPanel
          entry={glossaryEntry}
          tier={age.readingTier}
          ageId={profile.ageId}
          aiContext={{ bookSlug: book.slug, chapter, verse: glossaryVerse }}
          onClose={() => setGlossaryEntry(null)}
        />
      )}

      <span className="sr-only" aria-live="polite">
        {speaking
          ? `Reading ${reference}${activeVerse ? `, verse ${activeVerse}` : ""}`
          : "Reading stopped"}
      </span>
    </div>
  );
}
