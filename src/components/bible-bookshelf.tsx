"use client";

import {
  ArrowRight,
  Bookmark,
  BookOpenText,
  ChevronRight,
  Search,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Stagger, StaggerItem, useMotionSettings } from "@/components/motion";
import { useProfile } from "@/components/profile-provider";
import { getAgeBand } from "@/content/ages";
import {
  BIBLE_SECTIONS,
  getBibleBook,
  type BibleBook,
  type BibleSection,
} from "@/content/bible/books";
import {
  TRANSLATIONS,
  booksForTradition,
  highestChapter,
  translationFor,
} from "@/content/bible/translations";
import { prefetchBibleChapter } from "@/lib/bible";
import { prayerFor } from "@/content/prayers";
import { ReadingChoices, useReadingPrefs } from "@/components/reading-prefs";
import { cn } from "@/lib/utils";

type TestamentFilter = "old" | "new";

const SHELF_SECTIONS: readonly BibleSection[] = [...BIBLE_SECTIONS, "Deuterocanon"];

function bookmarkFor(value: string): { book: BibleBook; chapter: number } | null {
  const [slug, chapterText] = value.split(":");
  const chapter = Number.parseInt(chapterText ?? "", 10);
  const book = slug ? getBibleBook(slug) : undefined;
  if (!book || !Number.isFinite(chapter) || chapter < 1 || chapter > highestChapter(book.slug)) {
    return null;
  }
  return { book, chapter };
}

export function BibleBookshelf() {
  const { profile } = useProfile();
  const { reduce } = useMotionSettings();
  const [testament, setTestament] = useState<TestamentFilter>("old");
  const [query, setQuery] = useState("");
  const [prayerDay, setPrayerDay] = useState(0);

  useEffect(() => {
    // Day-based rotation runs after hydration so server and client markup match.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrayerDay(Math.floor(Date.now() / 86_400_000));
  }, []);

  const { tradition, bible } = useReadingPrefs();
  const canon = useMemo(() => booksForTradition(tradition, "standard", bible), [tradition, bible]);
  const shelfBooks = useMemo(
    () => canon.map((item) => getBibleBook(item.slug)).filter((book): book is BibleBook => Boolean(book)),
    [canon],
  );
  const standardTr = TRANSLATIONS[translationFor(tradition, "new", "standard", bible)];
  const standardAbbr = standardTr.abbreviation;
  const simpleTr = TRANSLATIONS[translationFor(tradition, "new", "simple")];
  const canonChapters = canon.reduce((sum, item) => sum + item.chapters, 0);
  const prayer = prayerFor(tradition, prayerDay);

  const normalized = query.trim().toLowerCase();
  const matching = useMemo(
    () =>
      normalized
        ? shelfBooks.filter(
            (book) =>
              book.name.toLowerCase().includes(normalized) ||
              book.shortName.toLowerCase().includes(normalized) ||
              book.section.toLowerCase().includes(normalized),
          )
        : shelfBooks.filter((book) => book.testament === testament),
    [normalized, testament, shelfBooks],
  );

  const age = getAgeBand(profile?.ageId ?? "9-12");
  const lastReading = profile?.lastBibleReading
    ? bookmarkFor(
        `${profile.lastBibleReading.bookSlug}:${profile.lastBibleReading.chapter}`,
      )
    : null;
  const bookmarks = (profile?.bibleBookmarks ?? [])
    .map(bookmarkFor)
    .filter((item): item is { book: BibleBook; chapter: number } => item !== null)
    .slice(-6)
    .reverse();
  const grouped = SHELF_SECTIONS.map((section) => ({
    section,
    books: matching.filter((book) => book.section === section),
  })).filter((group) => group.books.length > 0);

  const guidance =
    age.readingTier === "little"
      ? {
          title: "Snuggle up and read together",
          body: "Little readers need a grownup nearby. Tap Listen, take one small section at a time, and use the wonder question when you pause.",
          action: "Caregiver mode is on",
          question: "What do you notice about God in this story?",
        }
      : age.readingTier === "young"
        ? {
            title: "A reader to grow with",
            body: "Tap any underlined word for a simple meaning. Every chapter ends with a question you can talk through with someone you trust.",
            action: "Word helps are on",
            question: "Which part of the Bible do you want to explore first?",
          }
        : {
            title: "Read widely. Read slowly.",
            body: "This is the complete text for your family's tradition, with a simpler reading for ages 3 to 12. Book notes give context, but they do not replace wise teachers or your own careful reading.",
            action: "Full text, Public domain",
            question: "What question are you bringing to Scripture today?",
          };

  return (
    <div className="bible-page">
      <motion.section
        className="bible-hero"
        initial={reduce ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduce ? 0 : 0.48, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="bible-hero-copy">
          <span className="eyebrow">
            <BookOpenText size={15} /> The whole library, {canon.length} books
          </span>
          <h1>
            The whole story.
            <br />
            <em>One chapter at a time.</em>
          </h1>
          <p>
            Every book, every chapter, from Genesis to Revelation, complete with read aloud,
            plain language helps, and room to wonder.
          </p>
          <div className="bible-hero-actions">
            {lastReading ? (
              <Link
                className="button button-primary"
                href={`/bible/${lastReading.book.slug}?chapter=${lastReading.chapter}`}
              >
                Continue in {lastReading.book.name} {lastReading.chapter}
                <ArrowRight size={17} />
              </Link>
            ) : (
              <Link className="button button-primary" href="/bible/genesis?chapter=1">
                Begin at Genesis 1 <ArrowRight size={17} />
              </Link>
            )}
            <Link className="button button-soft" href="/scripture">
              Promises to carry
            </Link>
          </div>
        </div>

        <aside className="bible-hero-card" aria-label="Bible translation and contents">
          <span className="bible-card-kicker">Complete Bible</span>
          <strong>{canon.length}</strong>
          <span>books</span>
          <div className="bible-card-stats">
            <div>
              <b>{canonChapters.toLocaleString("en-GB")}</b>
              <span>chapters</span>
            </div>
            <div>
              <b>{standardAbbr}</b>
              <span>public domain</span>
            </div>
          </div>
          <p>{standardTr.name} for 13 to 18, {simpleTr.name} for 3 to 12</p>
        </aside>
      </motion.section>

      <motion.section
        className="bible-guidance"
        data-tier={age.readingTier}
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduce ? 0 : 0.44, delay: reduce ? 0 : 0.08 }}
      >
        <span className="bible-guidance-icon">
          {age.readingTier === "little" ? <Sparkles size={20} /> : <BookOpenText size={20} />}
        </span>
        <div>
          <span className="eyebrow">{age.years}, {guidance.action}</span>
          <h2>{guidance.title}</h2>
          <p>{guidance.body}</p>
        </div>
        <span className="bible-guidance-question">
          “{guidance.question}”
        </span>
      </motion.section>

      <ReadingChoices />

      <section className="kb-prayer" aria-label={prayer.title}>
        <div>
          <span className="eyebrow">{prayer.note}</span>
          <h2>{prayer.title}</h2>
          <p>{prayer.text}</p>
        </div>
      </section>

      {bookmarks.length > 0 && (
        <section className="bible-bookmarks" aria-labelledby="bible-bookmarks-title">
          <div className="section-heading">
            <span className="eyebrow"><Bookmark size={14} /> Saved places</span>
            <h2 id="bible-bookmarks-title">Come back to</h2>
          </div>
          <div className="bookmark-row">
            {bookmarks.map(({ book, chapter }) => (
              <Link
                className="bookmark-chip"
                key={`${book.slug}:${chapter}`}
                href={`/bible/${book.slug}?chapter=${chapter}`}
              >
                <span>{book.shortName} {chapter}</span>
                <ChevronRight size={15} />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="bible-library" aria-labelledby="bible-library-title">
        <div className="bible-library-heading">
          <div>
            <span className="eyebrow">Find your place</span>
            <h2 id="bible-library-title">Choose a book</h2>
          </div>
          <div className="testament-toggle" role="group" aria-label="Testament">
            <button
              type="button"
              className={cn(testament === "old" && "is-active")}
              aria-pressed={testament === "old"}
              onClick={() => setTestament("old")}
            >
              Old Testament
            </button>
            <button
              type="button"
              className={cn(testament === "new" && "is-active")}
              aria-pressed={testament === "new"}
              onClick={() => setTestament("new")}
            >
              New Testament
            </button>
          </div>
        </div>

        <label className="bible-search search-box">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search Bible books</span>
          <input
            type="search"
            placeholder="Search a book, like Ruth or Romans…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        {matching.length === 0 ? (
          <div className="empty-state">
            <BookOpenText size={28} />
            <h2>No book found</h2>
            <p>Try another name, such as “John” or “Psalms”.</p>
            <button className="button button-soft" type="button" onClick={() => setQuery("")}>
              Show every book
            </button>
          </div>
        ) : normalized ? (
          <Stagger className="book-grid" stagger={0.012}>
            {matching.map((book) => (
              <StaggerItem className="book-motion" key={book.slug}>
                <BookTile book={book} />
              </StaggerItem>
            ))}
          </Stagger>
        ) : (
          grouped.map(({ section, books }) => (
            <div className="book-section" key={section}>
              <div className="book-section-heading">
                <h3>{section}</h3>
                <span>{books.length} books</span>
              </div>
              <Stagger className="book-grid" stagger={0.012}>
                {books.map((book) => (
                  <StaggerItem className="book-motion" key={book.slug}>
                    <BookTile book={book} />
                  </StaggerItem>
                ))}
              </Stagger>
            </div>
          ))
        )}
      </section>

      <section className="bible-grown-up-note">
        <span className="bible-grown-up-icon">Grownup note</span>
        <div>
          <h2>The Bible contains mature material.</h2>
          <p>
            It includes war, abuse, grief, judgement, and adult relationships. Book notes
            flag sensitive content, but they are not a substitute for a parent or carer
            reading alongside younger children. Some chapters are best skipped or saved
            for later.
          </p>
        </div>
      </section>
    </div>
  );
}

function BookTile({ book }: { book: BibleBook }) {
  return (
    <Link
      className="book-tile"
      href={`/bible/${book.slug}?chapter=1`}
      onPointerEnter={() => prefetchBibleChapter(book.slug, 1)}
      onFocus={() => prefetchBibleChapter(book.slug, 1)}
    >
      <span className="book-tile-number">{String(book.order).padStart(2, "0")}</span>
      <span className="book-tile-body">
        <strong>{book.name}</strong>
        <span>{book.chapters} {book.chapters === 1 ? "chapter" : "chapters"}</span>
      </span>
      <ChevronRight size={17} aria-hidden="true" />
    </Link>
  );
}
