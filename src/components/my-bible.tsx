"use client";

import { Flame, Highlighter, Library, StickyNote, Bookmark as BookmarkIcon, Target } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getBibleBook } from "@/content/bible/books";
import { useProfile } from "@/components/profile-provider";
import { useReadingPrefs } from "@/components/reading-prefs";
import { getAgeBand } from "@/content/ages";
import { resolveSources } from "@/content/bible/translations";
import { loadBibleChapter } from "@/lib/bible";
import {
  chapterKey,
  computeStreak,
  dayKey,
  HIGHLIGHT_COLORS,
  parseVerseKey,
  setHighlight,
  setNote,
  toggleVerseBookmark,
  useReaderData,
  type HighlightColor,
} from "@/lib/reader-store";
import { cn } from "@/lib/utils";

const PLANS = [
  { id: "john", title: "Gospel of John", slug: "john", perDay: 1 },
  { id: "mark", title: "Gospel of Mark", slug: "mark", perDay: 1 },
  { id: "luke", title: "Gospel of Luke", slug: "luke", perDay: 1 },
  { id: "proverbs", title: "Proverbs in a month", slug: "proverbs", perDay: 1 },
  { id: "psalms", title: "Psalms in 30 days", slug: "psalms", perDay: 5 },
  { id: "genesis", title: "Genesis, the beginning", slug: "genesis", perDay: 2 },
] as const;

type Tab = "highlights" | "notes" | "bookmarks" | "plans";

function Snippet({ id }: { id: string }) {
  const parsed = parseVerseKey(id);
  const [text, setText] = useState("");
  const { profile } = useProfile();
  const { tradition, bible } = useReadingPrefs();
  // The verse is shown from the Bible this reader reads: psalm numbers differ between editions.
  const sources = parsed ? resolveSources(tradition, parsed.slug, bible) : null;
  const translation = getAgeBand(profile?.ageId ?? "9-12").readingTier === "older" ? sources?.standard : sources?.simple;
  useEffect(() => {
    if (!parsed) return;
    let active = true;
    loadBibleChapter(parsed.slug, parsed.chapter, translation)
      .then((chapter) => { if (active) setText(chapter.verses.find((v) => v.number === parsed.verse)?.text ?? ""); })
      .catch(() => {});
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, translation]);
  const book = parsed ? getBibleBook(parsed.slug) : undefined;
  if (!parsed || !book) return null;
  return (
    <>
      <Link className="mb-ref" href={`/bible/${book.slug}?chapter=${parsed.chapter}&verse=${parsed.verse}`}>
        {book.name} {parsed.chapter}:{parsed.verse}
      </Link>
      <span className="mb-text">{text || "…"}</span>
    </>
  );
}

export function MyBible() {
  const data = useReaderData();
  const [tab, setTab] = useState<Tab>("highlights");
  const [color, setColor] = useState<HighlightColor | "all">("all");
  const [query, setQuery] = useState("");

  const streak = computeStreak(data.days);
  const readCount = Object.keys(data.read).length;
  const today = Boolean(data.days[dayKey()]);

  const bySearch = (id: string, extra = "") => {
    const parsed = parseVerseKey(id);
    const book = parsed ? getBibleBook(parsed.slug) : undefined;
    const hay = `${book?.name ?? ""} ${parsed?.chapter ?? ""}:${parsed?.verse ?? ""} ${extra}`.toLowerCase();
    return hay.includes(query.trim().toLowerCase());
  };

  const highlights = useMemo(
    () => Object.entries(data.highlights).filter(([, v]) => color === "all" || v.c === color).sort((a, b) => b[1].t - a[1].t),
    [data.highlights, color],
  );
  const notes = Object.entries(data.notes).sort((a, b) => b[1].t - a[1].t);
  const bookmarks = Object.entries(data.bookmarks).sort((a, b) => b[1] - a[1]);

  const tabs: { id: Tab; label: string; icon: typeof Library; count?: number }[] = [
    { id: "highlights", label: "Highlights", icon: Highlighter, count: Object.keys(data.highlights).length },
    { id: "notes", label: "Notes", icon: StickyNote, count: notes.length },
    { id: "bookmarks", label: "Marks", icon: BookmarkIcon, count: bookmarks.length },
    { id: "plans", label: "Plans", icon: Target },
  ];

  return (
    <div className="my-bible">
      <header className="my-bible-head">
        <div>
          <span className="eyebrow">Your Bible</span>
          <h1>My Bible</h1>
          <p>Highlights, notes and plans, kept on this device.</p>
        </div>
        <div className="mb-stats" aria-label="Reading stats">
          <span className="mb-stat"><Flame size={18} aria-hidden /> <strong>{streak}</strong> day streak{today ? "" : " (read today!)"}</span>
          <span className="mb-stat"><Library size={18} aria-hidden /> <strong>{readCount}</strong> chapters read</span>
        </div>
      </header>

      <div className="mb-tabs" role="tablist">
        {tabs.map(({ id, label, icon: Icon, count }) => (
          <button key={id} role="tab" aria-selected={tab === id} className={cn(tab === id && "is-active")} type="button" onClick={() => setTab(id)}>
            <Icon size={16} aria-hidden /> {label}{count !== undefined && <span>{count}</span>}
          </button>
        ))}
      </div>

      {tab !== "plans" && (
        <div className="mb-filters">
          <input type="search" placeholder="Search by book or words" aria-label="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
          {tab === "highlights" && (
            <div className="swatches" role="group" aria-label="Filter by colour">
              <button type="button" className={cn("mb-all", color === "all" && "is-active")} onClick={() => setColor("all")}>All</button>
              {HIGHLIGHT_COLORS.map((c) => (
                <button key={c} type="button" className={cn("swatch", `swatch-${c}`, color === c && "is-active")} aria-label={`${c} highlights`} aria-pressed={color === c} onClick={() => setColor(c)} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "highlights" && (
        <ul className="mb-list">
          {highlights.filter(([id]) => bySearch(id)).map(([id, h]) => (
            <li key={id} className="mb-card"><span className={`mb-dot swatch-${h.c}`} aria-hidden /><div><Snippet id={id} /></div>
              <button type="button" className="mb-remove" onClick={() => setHighlight(id, null)}>Remove</button></li>
          ))}
          {highlights.length === 0 && <li className="mb-empty">Tap a verse while reading, then pick a colour.</li>}
        </ul>
      )}
      {tab === "notes" && (
        <ul className="mb-list">
          {notes.filter(([id, n]) => bySearch(id, n.text)).map(([id, n]) => (
            <li key={id} className="mb-card"><StickyNote size={16} aria-hidden /><div><Snippet id={id} /><p className="mb-note">{n.text}</p></div>
              <button type="button" className="mb-remove" onClick={() => setNote(id, "")}>Delete</button></li>
          ))}
          {notes.length === 0 && <li className="mb-empty">Select a verse and tap Note to write your first one.</li>}
        </ul>
      )}
      {tab === "bookmarks" && (
        <ul className="mb-list">
          {bookmarks.filter(([id]) => bySearch(id)).map(([id]) => (
            <li key={id} className="mb-card"><BookmarkIcon size={16} aria-hidden /><div><Snippet id={id} /></div>
              <button type="button" className="mb-remove" onClick={() => toggleVerseBookmark(id)}>Remove</button></li>
          ))}
          {bookmarks.length === 0 && <li className="mb-empty">Select a verse and tap Mark to save your place.</li>}
        </ul>
      )}
      {tab === "plans" && (
        <ul className="mb-list">
          {PLANS.map((plan) => {
            const book = getBibleBook(plan.slug);
            if (!book) return null;
            const chapters = Array.from({ length: book.chapters }, (_, i) => i + 1);
            const done = chapters.filter((c) => data.read[chapterKey(plan.slug, c)]).length;
            const nextIndex = chapters.findIndex((c) => !data.read[chapterKey(plan.slug, c)]);
            const next = nextIndex === -1 ? null : chapters[nextIndex];
            const pct = Math.round((done / chapters.length) * 100);
            const days = Math.ceil(chapters.length / plan.perDay);
            return (
              <li key={plan.id} className="mb-card mb-plan">
                <div>
                  <strong>{plan.title}</strong>
                  <small>{chapters.length} chapters · about {days} days at {plan.perDay} a day</small>
                  <div className="mb-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${plan.title} progress`}><i style={{ width: `${pct}%` }} /></div>
                  <small>{done} of {chapters.length} read</small>
                </div>
                <Link className="button button-soft" href={`/bible/${plan.slug}?chapter=${next ?? 1}`}>{done === 0 ? "Start" : next ? `Next: ${next}` : "Read again"}</Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
