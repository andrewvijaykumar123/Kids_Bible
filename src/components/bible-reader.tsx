"use client";

import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Library,
  Pause,
  Play,
  Search,
  Settings2,
  Sparkles,
  StickyNote,
  Users,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion, useDragControls } from "motion/react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ChapterGlossary, GlossaryPanel } from "@/components/bible-glossary";
import { BibleAiStudy } from "@/components/ai/bible-ai-study";
import { useAiEnabled } from "@/components/ai/use-ai-enabled";
import { VerseText } from "@/components/bible-verse-text";
import { useMotionSettings, ReadingProgress } from "@/components/motion";
import { BrandMark } from "@/components/brand";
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
  convertPsalm,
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
import { narrator } from "@/lib/narrator";
import { isTvDevice } from "@/lib/tier";
import {
  markChapterRead,
  setHighlight,
  toggleVerseBookmark,
  updateSettings,
  useReaderData,
  verseKey,
} from "@/lib/reader-store";
import { NarratorBar, SelectionToolbar, SpokenVerse } from "@/components/reader-tools";
import { emitMascot } from "@/lib/mascot-bus";
import { playSfx } from "@/lib/sfx";

const SettingsPanel = dynamic(() => import("@/components/reader-panels").then((m) => m.SettingsPanel));
const NotePanel = dynamic(() => import("@/components/reader-panels").then((m) => m.NotePanel));
const WordPanel = dynamic(() => import("@/components/reader-panels").then((m) => m.WordPanel));
const MemoryPanel = dynamic(() => import("@/components/reader-panels").then((m) => m.MemoryPanel));
const SearchPanel = dynamic(() => import("@/components/reader-panels").then((m) => m.SearchPanel));

type Panel = "settings" | "note" | "word" | "memory" | "search" | null;

function subscribeToNothing(): () => void {
  return () => {};
}

const AUTO_LISTEN = "kids-bible:auto-listen";
let autoListen = false;

/** Remembers, across the change of chapter, that reading aloud should carry on. */
function setAutoListen(on: boolean): void {
  autoListen = on;
  try {
    if (on) window.sessionStorage.setItem(AUTO_LISTEN, "1");
    else window.sessionStorage.removeItem(AUTO_LISTEN);
  } catch {
    // Storage is blocked; the value above still works within this visit.
  }
}

function takeAutoListen(): boolean {
  let on = autoListen;
  try {
    on ||= window.sessionStorage.getItem(AUTO_LISTEN) !== null;
  } catch {
    // Storage is blocked.
  }
  if (on) setAutoListen(false);
  return on;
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
  const urlTarget = searchParams.toString();
  const [seenTarget, setSeenTarget] = useState(urlTarget);
  const [bookData, setBookData] = useState<BibleChapter | null>(null);
  const [loadError, setLoadError] = useState<{ slug: string; chapter: number; message: string } | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [glossaryEntry, setGlossaryEntry] = useState<GlossaryEntry | null>(null);
  const [glossaryVerse, setGlossaryVerse] = useState(1);
  const [selected, setSelected] = useState<number[]>([]);
  const [panel, setPanel] = useState<Panel>(null);
  const [repeating, setRepeating] = useState(false);
  const [wordLookup, setWordLookup] = useState("");
  const [compareChapter, setCompareChapter] = useState<{ key: string; data: BibleChapter } | null>(null);
  const reader = useReaderData();
  const settings = reader.settings;
  const narration = useSyncExternalStore(narrator.subscribe, narrator.getState, narrator.getServerState);
  const speaking = narration.status !== "idle";
  const activeVerse = narration.verse;
  const [simpleChapter, setSimpleChapter] = useState<{
    bookSlug: string;
    chapter: number;
    data: BibleChapter;
  } | null>(null);
  const [simpleError, setSimpleError] = useState<{
    bookSlug: string;
    chapter: number;
  } | null>(null);
  const [turn, setTurn] = useState<"next" | "prev" | null>(null);
  const dragControls = useDragControls();
  const voiceReady = useSyncExternalStore(
    subscribeToNothing,
    getVoiceReady,
    () => false,
  );
  const aiEnabled = useAiEnabled("helpers", AI_HELPERS_ENABLED);

  // A link such as a search result can point at another chapter of the book that is already open.
  if (urlTarget !== seenTarget) {
    setSeenTarget(urlTarget);
    const linked = pickChapter(chapterNumbers, searchParams.get("chapter"));
    if (linked !== chapter) {
      setChapter(linked);
      setSelected([]);
      setGlossaryEntry(null);
    }
  }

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
      // Going back to another page is not a change of chapter.
      if (window.location.pathname !== pathname) return;
      const value = new URLSearchParams(window.location.search).get("chapter");
      setChapter(pickChapter(chapterNumbers, value));
      narrator.stop();
      setSelected([]);
      setGlossaryEntry(null);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [chapterNumbers, pathname]);

  // Leaving a chapter by any route stops it being read aloud.
  useEffect(() => {
    return () => narrator.stop();
  }, [chapter]);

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
  const simplePending = simpleReading && !simpleMatch && !simpleFailed;
  // Nothing is read aloud or scrolled to until the text the child will see has arrived.
  const displayChapter = !chapterData || simplePending ? undefined : simpleReading && simpleMatch ? simpleMatch : chapterData;
  const shownId = simpleReading && simpleMatch ? simpleId : standardId;
  const inNumbering = (target: "hebrew" | "greek", from: TranslationId = shownId) =>
    book.slug === "psalms" ? convertPsalm(chapter, TRANSLATIONS[from].numbering, target) : chapter;
  const error =
    loadError?.slug === book.slug && loadError.chapter === chapter
      ? loadError.message
      : null;
  const loading =
    !error &&
    (!chapterData || simplePending);

  const savedPlace = useRef("");
  useEffect(() => {
    if (!chapterData || !ready || !profile) return;
    const place = `${profile.onboardedAt}:${book.slug}:${chapter}`;
    if (savedPlace.current === place) return;
    savedPlace.current = place;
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
    narrator.stop();
    setRepeating(false);
  };

  const speakFrom = (startVerse: number, repeat = false, rate = settings.rate) => {
    if (!voiceReady || !displayChapter) return;
    setRepeating(repeat);
    const autoNext = settings.autoNext && !repeat;
    narrator.play(displayChapter.verses, startVerse, {
      rate,
      voiceUri: settings.voiceUri,
      repeat,
      onFinish: () => {
        emitMascot("cheer");
        if (!autoNext) return;
        const target = getAdjacentChapterFor(tradition, book, chapter, 1, bible);
        if (!target) return;
        setAutoListen(true);
        if (target.book.slug === book.slug) goToChapter(target.chapter);
        else router.push(chapterHref(target.book, target.chapter));
      },
    });
    emitMascot("read", 4000);
  };

  const toggleListening = () => {
    if (!speaking) {
      speakFrom(selected[0] ?? activeVerse ?? 1);
      return;
    }
    if (narration.status === "paused") narrator.resume();
    else narrator.pause();
  };

  const verseText = (number: number) => displayChapter?.verses.find((v) => v.number === number)?.text ?? "";
  const selectedSorted = [...selected].sort((a, b) => a - b);
  const firstSelected = selectedSorted[0];
  const firstKey = firstSelected ? verseKey(book.slug, chapter, firstSelected) : "";
  const selectionRef = (() => {
    if (!firstSelected) return "";
    const last = selectedSorted[selectedSorted.length - 1];
    return last === firstSelected ? `${book.name} ${chapter}:${firstSelected}` : `${book.name} ${chapter}:${firstSelected}-${last}`;
  })();
  const selectionText = selectedSorted.map(verseText).join(" ");
  const versionLabel = TRANSLATIONS[standardId].abbreviation;

  const toggleSelect = (number: number) =>
    setSelected((current) => (current.includes(number) ? current.filter((n) => n !== number) : [...current, number]));

  const applyColor = (color: Parameters<typeof setHighlight>[1]) => {
    for (const number of selected) setHighlight(verseKey(book.slug, chapter, number), color);
    if (color) emitMascot("point", 1200);
  };

  const copySelection = async () => {
    try {
      await navigator.clipboard.writeText(`${selectionText} (${selectionRef}, ${versionLabel})`);
    } catch {
      // Clipboard can be blocked; nothing else to do.
    }
  };

  const shareCard = async () => {
    const { shareVerseCard } = await import("@/components/reader-panels");
    await shareVerseCard(selectionRef, selectionText, versionLabel);
  };

  const defineSelection = () => {
    const picked = window.getSelection()?.toString().trim().split(/\s+/)[0] ?? "";
    setWordLookup(picked.replace(/[^\p{L}'-]/gu, ""));
    setPanel("word");
  };

  const openVerse = (verse: number) => {
    window.setTimeout(() => {
      const el = document.getElementById(`verse-${verse}`);
      if (!el) return;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      el.classList.add("is-found");
      window.setTimeout(() => el.classList.remove("is-found"), 2200);
    }, 60);
  };

  const goToChapter = (value: number, verse?: number) => {
    const target = pickChapter(chapterNumbers, value);
    if (target === chapter) {
      if (verse) openVerse(verse);
      return;
    }
    stopSpeech();
    setChapter(target);
    setTurn(target > chapter ? "next" : "prev");
    setGlossaryEntry(null);
    setSelected([]);
    const url = `${pathname}?chapter=${target}${verse ? `&verse=${verse}` : ""}`;
    window.history.pushState({ chapter: target }, "", url);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // A linked verse is scrolled to once its chapter has loaded.
    if (!verse) window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    if (!reduceMotion) playSfx("page");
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

  const compareId = settings.compare && settings.compare in TRANSLATIONS && settings.compare !== standardId
    ? (settings.compare as TranslationId)
    : null;
  const compareKey = compareId ? `${compareId}:${book.slug}:${chapter}:${shownId}` : null;

  const comparedChapter = compareId ? inNumbering(TRANSLATIONS[compareId].numbering) : chapter;

  useEffect(() => {
    if (!compareId || !compareKey) return;
    let active = true;
    loadBibleChapter(book.slug, comparedChapter, compareId)
      .then((data) => { if (active) setCompareChapter({ key: compareKey, data }); })
      .catch(() => { if (active) setCompareChapter(null); });
    return () => { active = false; };
  }, [compareId, compareKey, book.slug, comparedChapter]);

  const compareData = compareChapter?.key === compareKey ? compareChapter?.data : null;

  const deepVerse = useRef(Number.parseInt(searchParams.get("verse") ?? "", 10) || 0);
  const footerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const verse = Number.parseInt(new URLSearchParams(urlTarget).get("verse") ?? "", 10) || 0;
    if (!verse) return;
    if (displayChapter?.number === chapter) openVerse(verse);
    else deepVerse.current = verse;
    // Only a new link should scroll the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlTarget]);

  useEffect(() => {
    if (!displayChapter) return;
    if (deepVerse.current) {
      openVerse(deepVerse.current);
      deepVerse.current = 0;
    }
    if (takeAutoListen()) {
      window.setTimeout(() => speakFrom(1), 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayChapter]);

  useEffect(() => {
    const el = footerRef.current;
    if (!el || !displayChapter || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      markChapterRead(book.slug, chapter);
      observer.disconnect();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [displayChapter, book.slug, chapter]);

  useEffect(() => {
    if (!speaking || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({ title: reference, artist: "Kids Bible", album: book.name });
    session.setActionHandler("play", () => narrator.resume());
    session.setActionHandler("pause", () => narrator.pause());
    session.setActionHandler("nexttrack", () => narrator.skip(1));
    session.setActionHandler("previoustrack", () => narrator.skip(-1));
    session.setActionHandler("stop", () => narrator.stop());
    return () => {
      for (const action of ["play", "pause", "nexttrack", "previoustrack", "stop"] as const) session.setActionHandler(action, null);
    };
  }, [speaking, reference, book.name]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.defaultPrevented || document.querySelector('[aria-modal="true"]')) return;
      if (panel || event.ctrlKey || event.metaKey || event.altKey) return;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (event.key === "Escape") { setSelected([]); return; }
      if (event.key === " " && target?.tagName !== "BUTTON" && target?.tagName !== "A") {
        event.preventDefault();
        toggleListening();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        // On a TV the arrows move between buttons.
        if (!isTvDevice()) goToAdjacent(event.key === "ArrowLeft" ? previous : next);
      }
      else if (selected.length) {
        if (event.key === "h") applyColor("gold");
        else if (event.key === "n") setPanel("note");
        else if (event.key === "b") toggleVerseBookmark(firstKey);
        else if (event.key === "d") defineSelection();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div
      className="bible-reader"
      data-tier={age.readingTier}
      data-rfont={settings.font}
      data-rsize={settings.size}
      data-rline={settings.line}
      data-rwidth={settings.width}
      data-rtheme={settings.theme}
      data-rlayout={settings.layout}
      data-focus={settings.focus || undefined}
      data-numbers={settings.numbers ? undefined : "off"}
    >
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
              className="icon-button reader-ai-jump"
              type="button"
              aria-label="Jump to AI study help"
              title="AI study help"
              onClick={openAiStudy}
            >
              <Sparkles size={18} />
            </button>
          )}
          <button
            className="icon-button"
            type="button"
            aria-label="Search this book"
            title="Search this book"
            onClick={() => setPanel("search")}
          >
            <Search size={18} />
          </button>
          <button
            className="icon-button"
            type="button"
            aria-label="Dictionary"
            title="Bible dictionary"
            onClick={() => { setWordLookup(""); setPanel("word"); }}
          >
            <BookOpenText size={18} />
          </button>
          <Link className="icon-button" href="/my-bible" aria-label="My Bible: notes, highlights and plans" title="My Bible">
            <Library size={18} />
          </Link>
          <button
            className="icon-button"
            type="button"
            aria-label="Reading settings"
            title="Reading settings"
            onClick={() => setPanel("settings")}
          >
            <Settings2 size={18} />
          </button>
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
                {speaking ? narration.status === "paused" ? <Play size={17} /> : <Pause size={17} /> : <Headphones size={17} />}
                {speaking ? (narration.status === "paused" ? "Resume" : "Pause") : "Listen"}
              </button>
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
          <select aria-label="Chapter" value={chapter} onChange={(event) => goToChapter(Number(event.target.value))}>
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
              ? `${TRANSLATIONS[simpleId].name}, Simple`
              : TRANSLATIONS[standardId].name}
          </span>
        </header>

        {loading ? (
          <div className="bible-text-skeleton" role="status">
            <BrandMark className="brand-loader" />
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
              {displayChapter.verses.map((verse) => {
                const key = verseKey(book.slug, chapter, verse.number);
                const mark = reader.highlights[key];
                const note = reader.notes[key];
                const compareVerse = compareData?.verses.find((v) => v.number === verse.number);
                const isActive = activeVerse === verse.number;
                return (
                <motion.p
                  className={cn(
                    "bible-verse",
                    isActive && "is-speaking",
                    mark && `hl hl-${mark.c}`,
                    selected.includes(verse.number) && "is-selected",
                  )}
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
                  <button
                    className="sr-only verse-select"
                    type="button"
                    aria-pressed={selected.includes(verse.number)}
                    onClick={() => toggleSelect(verse.number)}
                  >
                    Select verse {verse.number}
                  </button>
                  <span
                    className="verse-body"
                    onClick={(event) => {
                      if ((event.target as HTMLElement).closest("button")) return;
                      if (window.getSelection()?.toString()) return;
                      toggleSelect(verse.number);
                    }}
                  >
                    {isActive && narration.status !== "idle" ? (
                      <SpokenVerse text={verse.text} start={narration.wordStart} end={narration.wordEnd} />
                    ) : (
                      <VerseText text={verse.text} onSelect={(entry) => openGlossary(entry, verse.number)} />
                    )}
                    {reader.bookmarks[key] && <Bookmark className="verse-flag" size={13} fill="currentColor" aria-label="Bookmarked verse" />}
                    {note && (
                      <button
                        className="verse-note-icon"
                        type="button"
                        aria-label={`Open note on verse ${verse.number}`}
                        onClick={() => { setSelected([verse.number]); setPanel("note"); }}
                      >
                        <StickyNote size={14} />
                      </button>
                    )}
                    {compareVerse && <span className="verse-compare" lang="en">{compareVerse.text}</span>}
                  </span>
                </motion.p>
                );
              })}
            </div>

            <footer className="bible-paper-footer" ref={footerRef}>              <div className="bible-talk">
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
          chapter={inNumbering("hebrew")}
          verseCount={chapterData.verses.length}
          ageId={profileAgeId}
          readingTier={age.readingTier}
        />
      )}

      {glossaryEntry && (
        <GlossaryPanel
          key={`${glossaryEntry.id}:${glossaryVerse}`}
          entry={glossaryEntry}
          tier={age.readingTier}
          ageId={profileAgeId}
          aiContext={{ bookSlug: book.slug, chapter: inNumbering("hebrew"), verse: glossaryVerse }}
          onClose={() => setGlossaryEntry(null)}
        />
      )}

      <SelectionToolbar
        count={selected.length}
        color={reader.highlights[firstKey]?.c ?? null}
        bookmarked={Boolean(reader.bookmarks[firstKey])}
        hasNote={Boolean(reader.notes[firstKey])}
        onColor={applyColor}
        onNote={() => setPanel("note")}
        onBookmark={() => toggleVerseBookmark(firstKey)}
        onCopy={copySelection}
        onShare={shareCard}
        onListen={() => speakFrom(firstSelected)}
        onDefine={defineSelection}
        onMemorize={() => setPanel("memory")}
        onClose={() => setSelected([])}
      />

      <NarratorBar
        state={narration}
        rate={settings.rate}
        repeating={repeating}
        label={reference}
        onToggle={toggleListening}
        onSkip={(direction) => narrator.skip(direction)}
        onStop={stopSpeech}
        onRate={(rate) => {
          updateSettings({ rate });
          if (activeVerse) speakFrom(activeVerse, repeating, rate);
        }}
        onRepeat={() => activeVerse && speakFrom(activeVerse, !repeating)}
      />

      {panel === "settings" && <SettingsPanel settings={settings} onClose={() => setPanel(null)} />}
      {panel === "note" && firstKey && (
        <NotePanel key={firstKey} keyId={firstKey} reference={selectionRef} initial={reader.notes[firstKey]?.text ?? ""} onClose={() => setPanel(null)} />
      )}
      {panel === "word" && <WordPanel initialWord={wordLookup} little={isLittle} onClose={() => setPanel(null)} />}
      {panel === "memory" && firstKey && <MemoryPanel reference={selectionRef} text={selectionText} onClose={() => setPanel(null)} />}
      {panel === "search" && (
        <SearchPanel
          slug={book.slug}
          chapters={chapterNumbers}
          translation={standardId}
          bookName={book.name}
          onOpen={(c, v) => goToChapter(c, v)}
          onClose={() => setPanel(null)}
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
