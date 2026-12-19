"use client";

import { Check, Lock, Trash2 } from "lucide-react";
import { useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { BrandMark } from "@/components/brand";
import { JOURNAL_KINDS, addEntry, newEntry, removeEntry, toggleAnswered } from "@/lib/journal";
import { MAX_JOURNAL_TEXT } from "@/lib/profile-extras";
import type { JournalKind } from "@/content/types";

const KIND_LABEL = Object.fromEntries(JOURNAL_KINDS.map((kind) => [kind.id, kind])) as Record<JournalKind, (typeof JOURNAL_KINDS)[number]>;

export function JournalView() {
  const { profile, ready, mutate } = useProfile();
  const [kind, setKind] = useState<JournalKind>("prayer");
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<"all" | "open" | "answered">("all");

  if (!ready || !profile) {
    return (
      <div className="content-loading" role="status">
        <BrandMark className="brand-loader" /> Opening your journal…
      </div>
    );
  }

  const entries = profile.journal.filter((entry) =>
    filter === "all" ? true : filter === "answered" ? entry.answered : !entry.answered,
  );
  const prompt = KIND_LABEL[kind].prompt;

  const save = () => {
    const entry = newEntry(kind, text);
    if (!entry) return;
    mutate((current) => ({ ...current, journal: addEntry(current.journal, entry) }), true);
    setText("");
  };

  return (
    <div className="jy-page journal-page">
      <header className="jy-head">
        <span className="eyebrow"><Lock size={14} /> Just for you</span>
        <h1>Prayer journal</h1>
        <p>Write a prayer, say thank you, or ask the big questions. Notes stay on this device and are never uploaded.</p>
      </header>

      <section className="jy-card" aria-label="New note">
        <div className="journal-kinds" role="group" aria-label="Kind of note">
          {JOURNAL_KINDS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="chip"
              aria-pressed={kind === item.id}
              onClick={() => setKind(item.id)}
            >
              <span aria-hidden="true">{item.emoji}</span> {item.label}
            </button>
          ))}
        </div>
        <label className="sr-only" htmlFor="journal-text">Your note</label>
        <textarea
          id="journal-text"
          className="memory-recall"
          rows={4}
          maxLength={MAX_JOURNAL_TEXT}
          value={text}
          placeholder={prompt}
          onChange={(event) => setText(event.target.value)}
        />
        <div className="journal-foot">
          <small>{text.length} / {MAX_JOURNAL_TEXT}</small>
          <button type="button" className="button button-primary" disabled={!text.trim()} onClick={save}>
            Save note
          </button>
        </div>
      </section>

      <div className="journal-kinds" role="group" aria-label="Show">
        {(["all", "open", "answered"] as const).map((item) => (
          <button key={item} type="button" className="chip" aria-pressed={filter === item} onClick={() => setFilter(item)}>
            {item === "all" ? "All notes" : item === "open" ? "Still praying" : "Answered"}
          </button>
        ))}
      </div>

      {entries.length === 0 ? (
        <p className="journal-empty">
          {profile.journal.length === 0 ? "Your first note will appear here." : "Nothing in this list yet."}
        </p>
      ) : (
        <ul className="journal-list">
          {entries.map((entry) => (
            <li key={entry.id} className="journal-entry" data-answered={entry.answered ? "true" : "false"}>
              <div className="journal-entry-head">
                <span><span aria-hidden="true">{KIND_LABEL[entry.kind].emoji}</span> {KIND_LABEL[entry.kind].label}</span>
                <time dateTime={entry.at}>
                  {new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(entry.at))}
                </time>
              </div>
              <p>{entry.text}</p>
              <div className="journal-entry-actions">
                <button
                  type="button"
                  className="button button-ghost"
                  aria-pressed={entry.answered}
                  onClick={() => mutate((current) => ({ ...current, journal: toggleAnswered(current.journal, entry.id) }))}
                >
                  <Check size={15} aria-hidden="true" /> {entry.answered ? "Answered" : "Mark answered"}
                </button>
                <button
                  type="button"
                  className="button button-ghost"
                  aria-label="Delete note"
                  onClick={() => mutate((current) => ({ ...current, journal: removeEntry(current.journal, entry.id) }))}
                >
                  <Trash2 size={15} aria-hidden="true" /> Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
