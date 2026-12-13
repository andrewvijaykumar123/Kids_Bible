"use client";

import { BookOpenText, Check, Copy, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FadeSwap, Stagger, StaggerItem } from "@/components/motion";
import { useProfile } from "@/components/profile-provider";
import { getAgeBand } from "@/content/ages";
import { SCRIPTURES, SCRIPTURE_TRANSLATION } from "@/content/scriptures";
import { cn } from "@/lib/utils";

export function ScriptureView() {
  const { profile, ready } = useProfile();
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState("All");
  const [selectedId, setSelectedId] = useState(SCRIPTURES[0].id);
  const [copied, setCopied] = useState(false);

  const themes = useMemo(
    () => ["All", ...Array.from(new Set(SCRIPTURES.map((verse) => verse.theme)))],
    [],
  );
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return SCRIPTURES.filter(
      (verse) =>
        (theme === "All" || verse.theme === theme) &&
        (!normalized ||
          `${verse.reference} ${verse.text} ${verse.theme}`.toLowerCase().includes(normalized)),
    );
  }, [query, theme]);

  if (!ready || !profile) {
    return <div className="content-loading" role="status"><span className="loading-orbit" /> Opening Scripture…</div>;
  }

  const age = getAgeBand(profile.ageId);
  const selected =
    filtered.find((verse) => verse.id === selectedId) ?? filtered[0] ?? SCRIPTURES[0];

  const copyVerse = async () => {
    try {
      await navigator.clipboard.writeText(`“${selected.text}” — ${selected.reference} (${SCRIPTURE_TRANSLATION})`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="scripture-page">
      <section className="scripture-heading">
        <div>
          <span className="eyebrow"><BookOpenText size={14} /> Scripture for the ordinary</span>
          <h1>A word<br /><em>to carry.</em></h1>
          <p>
            Read slowly. Notice one word. Let the truth be near enough for today—not just
            inspiring for a moment.
          </p>
        </div>
        <div className="scripture-emblem" aria-hidden="true">
          <span>“</span>
          <small>{SCRIPTURE_TRANSLATION}</small>
        </div>
      </section>

      <section className="featured-verse" aria-live="polite">
        <div className="featured-verse-top">
          <span className="eyebrow eyebrow-light">{selected.theme} · {age.readingTier === "older" ? "Go deeper" : "Grow"}</span>
          <button className="icon-button icon-button-light" type="button" onClick={copyVerse} aria-label="Copy verse">
            {copied ? <Check size={18} /> : <Copy size={18} />}
          </button>
        </div>
        <FadeSwap swapKey={`${selected.id}:${age.readingTier}`}>
          <blockquote>“{selected.text}”</blockquote>
          <div className="featured-verse-ref">
            <strong>{selected.reference}</strong>
            <span>{SCRIPTURE_TRANSLATION}</span>
          </div>
          <div className="verse-meaning">
            <span>What it means for {age.years}</span>
            <p>{selected.meaning[age.readingTier]}</p>
          </div>
        </FadeSwap>
        {copied && <span className="copy-toast" role="status">Verse copied</span>}
      </section>

      <section className="scripture-controls" aria-label="Find a verse">
        <label className="search-box">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search Scripture</span>
          <input
            type="search"
            placeholder="Search a word or promise…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="filter-chips" role="group" aria-label="Verse theme">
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
      </section>

      {filtered.length > 0 ? (
        <Stagger className="scripture-grid">
          {filtered.map((verse, index) => (
            <StaggerItem className="verse-tile-shell" key={verse.id}>
              <button
                type="button"
                className={cn("verse-tile", selected.id === verse.id && "is-selected")}
                onClick={() => setSelectedId(verse.id)}
                aria-pressed={selected.id === verse.id}
              >
                <span className="verse-tile-number">{String(index + 1).padStart(2, "0")}</span>
                <span className="verse-tile-theme">{verse.theme}</span>
                <blockquote>“{verse.text}”</blockquote>
                <strong>{verse.reference}</strong>
                <span className="verse-tile-meaning">{verse.meaning[age.readingTier]}</span>
              </button>
            </StaggerItem>
          ))}
        </Stagger>
      ) : (
        <div className="empty-state">
          <BookOpenText size={28} />
          <h2>Nothing found in this collection</h2>
          <p>Try a different word or choose another theme.</p>
          <button className="button button-soft" type="button" onClick={() => { setQuery(""); setTheme("All"); }}>
            Show every verse
          </button>
        </div>
      )}

      <div className="translation-note">
        <Sparkles size={17} />
        <p>
          These {SCRIPTURES.length} promises use the public-domain World English Bible. Read
          every book and chapter in the <Link href="/bible">complete Bible reader</Link>.
          Younger readers should co-read with a grown-up.
        </p>
      </div>
    </div>
  );
}
