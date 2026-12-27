"use client";

import { ArrowRight, Bookmark, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { Sheet } from "@/components/sheet";
import { BIBLE_BOOKS, BIBLE_SECTIONS, getBibleBook, searchBibleBooks, type BibleBook } from "@/content/bible/books";
import { prefetchBibleBook } from "@/lib/bible";
import { cn } from "@/lib/utils";

function BookLinks({ books }: { books: readonly BibleBook[] }) {
  return (
    <div className="book-grid">
      {books.map((book) => (
        <Link key={book.slug} className="book-tile" href={`/bible/${book.slug}`} onPointerEnter={() => prefetchBibleBook(book.slug)}>
          <strong>{book.name}</strong>
          <span>{book.chapters} ch</span>
        </Link>
      ))}
    </div>
  );
}

export function BibleBookshelf() {
  const { profile, ready } = useProfile();
  const [testament, setTestament] = useState<"old" | "new">("old");
  const [section, setSection] = useState<string | null>(null);
  const [panel, setPanel] = useState<"search" | "saved" | null>(null);
  const [query, setQuery] = useState("");

  if (!ready || !profile) {
    return <div className="content-loading" role="status"><span className="loading-orbit" /> Opening the Bible…</div>;
  }

  const sections = BIBLE_SECTIONS.filter((name) => BIBLE_BOOKS.some((book) => book.testament === testament && book.section === name));
  const active = sections.find((name) => name === section) ?? sections[0];
  const books = BIBLE_BOOKS.filter((book) => book.testament === testament && book.section === active);
  const last = profile.lastBibleReading;
  const lastBook = last ? getBibleBook(last.bookSlug) : undefined;
  const bookmarks = profile.bibleBookmarks.slice(-12).reverse().flatMap((value) => {
    const [slug, chapter] = value.split(":");
    const book = getBibleBook(slug);
    return book ? [{ value, book, chapter }] : [];
  });

  return (
    <div className="screen screen-centre">
      <div className="panel shelf-panel">
        <Link className="button button-primary button-big" href={lastBook && last ? `/bible/${lastBook.slug}?chapter=${last.chapter}` : "/bible/genesis"}>
          {lastBook && last ? `Continue ${lastBook.name} ${last.chapter}` : "Begin at Genesis 1"} <ArrowRight size={18} />
        </Link>
        <div className="tab-row" role="group" aria-label="Testament">
          {(["old", "new"] as const).map((value) => (
            <button key={value} type="button" className={cn("tab", testament === value && "is-active")} aria-pressed={testament === value} onClick={() => { setTestament(value); setSection(null); }}>
              {value === "old" ? "Old Testament" : "New Testament"}
            </button>
          ))}
          <button type="button" className="tab" aria-label="Find a book" onClick={() => setPanel("search")}><Search size={18} /></button>
          <button type="button" className="tab" aria-label="Saved chapters" onClick={() => setPanel("saved")}><Bookmark size={18} /></button>
        </div>
        <div className="tab-row is-small" role="group" aria-label="Section">
          {sections.map((name) => (
            <button key={name} type="button" className={cn("tab", active === name && "is-active")} aria-pressed={active === name} onClick={() => setSection(name)}>{name}</button>
          ))}
        </div>
        <BookLinks books={books} />
      </div>

      {panel === "search" && (
        <Sheet title="Find a book" onClose={() => setPanel(null)}>
          <input className="text-input" type="search" placeholder="e.g. Psalms" aria-label="Book name" value={query} onChange={(event) => setQuery(event.target.value)} />
          <BookLinks books={query.trim() ? searchBibleBooks(query) : []} />
        </Sheet>
      )}
      {panel === "saved" && (
        <Sheet title="Saved chapters" onClose={() => setPanel(null)}>
          <div className="choice-list">
            {bookmarks.map((item) => (
              <Link className="choice" key={item.value} href={`/bible/${item.book.slug}?chapter=${item.chapter}`}>
                <strong>{item.book.name} {item.chapter}</strong>
              </Link>
            ))}
            {bookmarks.length === 0 && <p>Tap the bookmark while reading to keep a chapter here.</p>}
          </div>
          <Link className="button button-soft" href="/scripture">Promises to carry</Link>
        </Sheet>
      )}
    </div>
  );
}
