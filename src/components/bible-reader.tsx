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
  Sparkles,
  Square,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion, useDragControls } from "motion/react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ChapterGlossary, GlossaryPanel } from "@/components/bible-glossary";
import { BibleAiStudy } from "@/components/ai/bible-ai-study";
import { useAiEnabled } from "@/components/ai/use-ai-enabled";
import { VerseText } from "@/components/bible-verse-text";
import { useMotionSettings, ReadingProgress } from "@/components/motion";
import { useProfile } from "@/components/profile-provider";
import { AnimatedTitle } from "@/components/titles";
import { ChapterScrubber } from "@/components/chapter-scrubber";
import { getAgeBand } from "@/content/ages";
import { AI_HELPERS_ENABLED } from "@/lib/ai/flags";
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
  TRANSLATIONS,
  bookChapterNumbers,
  resolveSources,
  type TraditionId,
  type TranslationId,
} from "@/content/bible/translations";
import { ReadingChoices, useReadingPrefs } from "@/components/reading-prefs";
import {
  bookmarkKey,
  chapterHref,
  formatBibleReference,
  getAdjacentChapterFor,
  loadBibleChapter,
  pickChapter,
  prefetchBibleChapter,
  type BibleChapter,
} from "@/lib/bible";
import { cn } from "@/lib/utils";
import { pickVoice } from "@/lib/speech";

function subscribeToNothing(): () => void {
  return () => {};
}

function getVoiceReady(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function BibleReader({ book }: { book: BibleBook }) {
  const { tradition, bible } = useReadingPrefs();
  return <BibleReaderBody book={book} tradition={tradition} bible={bible} key={`${tradition}:${bible ?? "default"}`} />;
}

function BibleReaderBody({
  book,
  tradition,
  bible,
}: {
  book: BibleBook;
  tradition: TraditionId;
  bible: TranslationId | null;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { profile, ready, setLastBibleReading, toggleBibleBookmark } = useProfile();
  const { reduce } = useMotionSettings();

  const sources = useMemo(() => resolveSources(tradition, book.slug, bible), [tradition, book.slug, bible]);
  const standardId = sources?.standard ?? "web";
  const simpleId = sources?.simple ?? standardId;
  const chapterNumbers = useMemo(
    () =>
      sources
        ? bookChapterNumbers(sources.book)
        : Array.from({ length: book.chapters }, (_, index) => index + 1),
    [sources, book.chapters],
  );

  const [chapter, setChapter] = useState(() =>
    pickChapter(chapterNumbers, searchParams.get("chapter")),
  );
  const [bookData, setBookData] = useState<BibleChapter | null>(null);
  const [loadError, setLoadError] = useState<{ slug: string; chapter: number; message: string } | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [glossaryEntry, setGlossaryEntry] = useState<GlossaryEntry | null>(null);
  const [glossaryVerse, setGlossaryVerse] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [activeVerse, setActiveVerse] = useState<number | null>(null);
  const [simpleChapter, setSimpleChapter] = useState<{
    bookSlug: string;
    chapter: number;
    data: BibleChapter;
  } | null>(null);
  const [simpleError, setSimpleError] = useState<{
    bookSlug: string;
    chapter: number;
  } | null>(null);
  const speechRun = useRef(0);
  const [turn, setTurn] = useState<"next" | "prev" | null>(null);
  const dragControls = useDragControls();
  const voiceReady = useSyncExternalStore(
    subscribeToNothing,
    getVoiceReady,
    () => false,
  );
  const aiEnabled = useAiEnabled("helpers", AI_HELPERS_ENABLED);

  useEffect(() => {
    let active = true;

    loadBibleChapter(book.slug, chapter, standardId)
      .then((data) => {
        if (!active) return;
        setBookData(data);
        setLoadError(null);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setLoadError({
          slug: book.slug,
          chapter,
          message:
            reason instanceof Error
              ? reason.message
              : "The Bible text could not be loaded.",
        });
      });

    return () => {
      active = false;
    };
  }, [book.slug, chapter, standardId, reloadToken]);

  useEffect(() => {
    const onPopState = () => {
      const value = new URLSearchParams(window.location.search).get("chapter");
      setChapter(pickChapter(chapterNumbers, value));
      speechRun.current += 1;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setSpeaking(false);
      setPaused(false);
      setActiveVerse(null);
      setGlossaryEntry(null);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [chapterNumbers]);

  useEffect(() => {
    return () => {
      speechRun.current += 1;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    // Nudge mobile browsers to populate their voice list before the first tap.
    if (voiceReady) window.speechSynthesis.getVoices();
  }, [voiceReady]);

  const profileAgeId = profile?.ageId ?? "9-12";
  const simpleReading =
    getAgeBand(profileAgeId).readingTier !== "older" && simpleId !== standardId;

  useEffect(() => {
    if (!simpleReading) return;

    let active = true;

    loadBibleChapter(book.slug, chapter, simpleId)
      .then((data) => {
        if (!active) return;
        setSimpleChapter({ bookSlug: book.slug, chapter, data });
      })
      .catch(() => {
        if (!active) return;
        setSimpleError({ bookSlug: book.slug, chapter });
      });

    return () => {
      active = false;
    };
  }, [book.slug, chapter, simpleReading, simpleId, reloadToken]);

  const chapterData: BibleChapter | undefined = bookData?.number === chapter ? bookData : undefined;
  const simpleMatch =
    simpleChapter?.bookSlug === book.slug && simpleChapter.chapter === chapter
      ? simpleChapter.data
      : null;
  const simpleFailed =
    simpleError?.bookSlug === book.slug && simpleError.chapter === chapter;
  const displayChapter = simpleReading && simpleMatch ? simpleMatch : chapterData;
  const error =
    loadError?.slug === book.slug && loadError.chapter === chapter
      ? loadError.message
      : null;
  const loading =
    !error &&
    (!chapterData || (simpleReading && !simpleMatch && !simpleFailed));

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
    document.title = `${formatBibleReference(book, chapter)}, Kids Bible`;
  }, [book, chapter]);

  useEffect(() => {
    const adjacent = getAdjacentChapterFor(tradition, book, chapter, 1, bible);
    if (adjacent) prefetchBibleChapter(adjacent.book.slug, adjacent.chapter, standardId);
  }, [book, chapter, tradition, bible, standardId]);

  const glossaryEntries = useMemo(() => {
    if (!displayChapter) return [];
    const found = new Map<string, GlossaryEntry>();
    const pattern = new RegExp(GLOSSARY_PATTERN.source, "giu");
    for (const verse of displayChapter.verses) {
      for (const match of verse.text.matchAll(pattern)) {
        const entry = getGlossaryEntry(match[0]);
        if (entry) found.set(entry.id, entry);
      }
    }
    return [...found.values()].sort((a, b) => a.term.localeCompare(b.term));
  }, [displayChapter]);

  const age = getAgeBand(profile?.ageId ?? "9-12");
  const isLittle = age.readingTier === "little";
  const intro = isLittle ? book.intro : book.context;
  const guide = SECTION_GUIDES[book.section][age.readingTier];
  const reference = formatBibleReference(book, chapter);
  const saved = profile?.bibleBookmarks.includes(bookmarkKey(book, chapter)) ?? false;
  const previous = getAdjacentChapterFor(tradition, book, chapter, -1, bible);
  const next = getAdjacentChapterFor(tradition, book, chapter, 1, bible);

  const openGlossary = (entry: GlossaryEntry, verse?: number) => {
    if (verse) {
      setGlossaryVerse(verse);
    } else {
      const first = displayChapter?.verses.find((item) =>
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
    if (!voiceReady || !displayChapter) return;
    const synth = window.speechSynthesis;
    const wasBusy = synth.speaking || synth.pending;
    speechRun.current += 1;
    if (wasBusy) synth.cancel();
    setActiveVerse(null);
    setPaused(false);
    const run = speechRun.current;
    const verses = displayChapter.verses.filter((verse) => verse.number >= startVerse);
    const last = verses[verses.length - 1];
    if (!last) return;
    const voice = pickVoice();

    setSpeaking(true);

    // Queue the whole chapter in this one tap. iOS Safari blocks utterances
    // started from another utterance's `end` callback, so per-verse chaining
    // stopped after verse one on phones. Queuing everything up front keeps
    // read-aloud working across the full chapter.
    const queue = () => {
      if (run !== speechRun.current) return;
      synth.resume();
      for (const verse of verses) {
        const utterance = new SpeechSynthesisUtterance(verse.text);
        utterance.lang = "en-US";
        if (voice) utterance.voice = voice;
        utterance.rate = age.speechRate;
        utterance.pitch = 1;
        // The Web Speech API caps output at 1. Keeping every verse at 1 avoids
        // quieter utterances on browsers that use a different default.
        utterance.volume = 1;
        utterance.onstart = () => {
          if (run === speechRun.current) setActiveVerse(verse.number);
        };
        utterance.onend = () => {
          if (run !== speechRun.current || verse !== last) return;
          setSpeaking(false);
          setPaused(false);
          setActiveVerse(null);
        };
        utterance.onerror = (event) => {
          if (run !== speechRun.current || event.error === "canceled" || event.error === "interrupted") return;
          speechRun.current += 1;
          synth.cancel();
          setSpeaking(false);
          setPaused(false);
          setActiveVerse(null);
        };
        synth.speak(utterance);
      }
    };

    // Chrome drops utterances queued in the same tick as cancel().
    if (wasBusy) window.setTimeout(queue, 60);
    else queue();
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
    const target = pickChapter(chapterNumbers, value);
    if (target === chapter) return;
    stopSpeech();
    setChapter(target);
    setTurn(target > chapter ? "next" : "prev");
    setGlossaryEntry(null);
    const url = `${pathname}?chapter=${target}`;
    window.history.pushState({ chapter: target }, "", url);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  const goToAdjacent = (target: ReturnType<typeof getAdjacentChapterFor>) => {
    if (!target) return;
    if (target.book.slug === book.slug) {
      goToChapter(target.chapter);
      return;
    }
    stopSpeech();
    router.push(chapterHref(target.book, target.chapter));
  };

  const openAiStudy = () => {
    const target = document.getElementById("ai-study-title");
    if (!target) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className="bible-reader" data-tier={age.readingTier}>
      <ReadingChoices />
      <ReadingProgress />
      <ChapterScrubber
        numbers={chapterNumbers}
        current={chapter}
        label={book.shortName}
        onSelect={goToChapter}
      />
      <header className="reader-topbar">
        <Link className="back-link" href="/bible">
          <ArrowLeft size={17} /> All books
        </Link>
        <div className="reader-top-meta">
          <span className="age-chip">
            {age.years}, {isLittle ? "Grownup & me" : age.stage}
          </span>
          {aiEnabled && chapterData && (
            <button
              className="icon-button"
              type="button"
              aria-label="Jump to AI study help"
              title="AI study help"
              onClick={openAiStudy}
            >
              <Sparkles size={18} />
            </button>
          )}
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
            {book.section}, {TESTAMENT_LABELS[book.testament]}
          </span>
          <AnimatedTitle text={book.name} key={book.slug} />
          <p className="bible-reader-ref">
            {reference}, {chapterData?.verses.length ?? "…"} verses
            {isLittle ? ", Read with a grownup" : ""}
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
            {chapterNumbers.map((number) => (
              <option value={number} key={number}>
                {number} of {chapterNumbers[chapterNumbers.length - 1]}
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
              <Users size={14} /> Grownup & me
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
            <span>Grownup note</span>
            <p>{book.contentNote}</p>
          </aside>
        )}
      </div>

      <motion.article
        className="bible-paper"
        aria-busy={loading}
        key={chapter}
        data-turn={turn ?? undefined}
        drag="x"
        dragControls={dragControls}
        dragListener={false}
        dragDirectionLock
        dragSnapToOrigin
        dragElastic={0.2}
        style={{ touchAction: "pan-y" }}
        onPointerDown={(event) => {
          if (event.pointerType === "touch") dragControls.start(event);
        }}
        onDragEnd={(_, info) => {
          if (info.offset.x < -90 || info.velocity.x < -600) goToAdjacent(next);
          else if (info.offset.x > 90 || info.velocity.x > 600) goToAdjacent(previous);
        }}
      >
        <header className="bible-paper-heading">
          <div>
            <span>{book.name}</span>
            <strong>{chapter}</strong>
          </div>
          <span className="bible-paper-translation">
            {simpleReading && simpleMatch
              ? `${TRANSLATIONS[simpleId].abbreviation}, Simple`
              : TRANSLATIONS[standardId].abbreviation}
          </span>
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
        ) : displayChapter ? (
          <>
            <div className="bible-text" aria-label={reference}>
              {displayChapter.verses.map((verse) => (
                <motion.p
                  className={cn("bible-verse", activeVerse === verse.number && "is-speaking")}
                  id={`verse-${verse.number}`}
                  key={`${chapter}:${verse.number}`}
                  initial={reduce ? false : { opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduce ? 0 : 0.2, delay: reduce ? 0 : Math.min(verse.number - 1, 8) * 0.012 }}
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
                </motion.p>
              ))}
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
                {simpleReading && simpleMatch ? (
                  <>
                    {TRANSLATIONS[simpleId].name} ({TRANSLATIONS[simpleId].abbreviation}). Public
                    domain.{" "}
                    <a href={`https://ebible.org/${TRANSLATIONS[simpleId].ebibleId}/`} target="_blank" rel="noreferrer">
                      eBible.org
                    </a>
                    . Saved on this device after you open it once.
                  </>
                ) : (
                  <>
                    {TRANSLATIONS[standardId].name} ({TRANSLATIONS[standardId].abbreviation}). Public
                    domain.{" "}
                    <a href={`https://ebible.org/${TRANSLATIONS[standardId].ebibleId}/`} target="_blank" rel="noreferrer">
                      eBible.org
                    </a>
                    . Available offline after you open it once.
                    {simpleReading && simpleFailed
                      ? " Simple reading is unavailable right now, so the standard text is shown."
                      : ""}
                  </>
                )}
              </p>
            </footer>
          </>
        ) : (
          <div className="bible-load-error" role="alert">
            <h2>Chapter not found</h2>
            <p>Choose another chapter from the list above.</p>
          </div>
        )}
      </motion.article>

      {chapterData && profile && (
        <BibleAiStudy
          key={`${book.slug}:${chapter}`}
          book={book}
          chapter={chapter}
          verseCount={chapterData.verses.length}
          ageId={profileAgeId}
          readingTier={age.readingTier}
        />
      )}

      {glossaryEntry && (
        <GlossaryPanel
          entry={glossaryEntry}
          tier={age.readingTier}
          ageId={profileAgeId}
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
