"use client";

import { Download, Search, Upload, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { GlossaryEntry } from "@/content/bible/glossary";
import { getGlossaryEntry } from "@/content/bible/glossary";
import { loadBibleChapter } from "@/lib/bible";
import { lookupEaston, type EastonEntry } from "@/lib/dictionary";
import { celebrate } from "@/lib/celebrate";
import { rankVoices } from "@/lib/narrator";
import {
  getReaderData,
  mergeReaderData,
  parseImport,
  serializeExport,
  setNote,
  updateReaderData,
  updateSettings,
  LIMITS,
  READER_FONTS,
  READER_LAYOUTS,
  READER_THEMES,
  type ReaderSettings,
} from "@/lib/reader-store";
import { TRANSLATIONS, type TranslationId } from "@/content/bible/translations";
import { cn } from "@/lib/utils";

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !ref.current) return;
      const items = ref.current.querySelectorAll<HTMLElement>("button,input,select,textarea,a[href]");
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="reader-sheet-backdrop" onClick={onClose}>
      <aside className="reader-sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref} onClick={(event) => event.stopPropagation()}>
        <header>
          <h2>{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label={`Close ${title}`}><X size={18} /></button>
        </header>
        {children}
      </aside>
    </div>
  );
}

function Segmented<T extends string | number>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="seg-row">
      <span>{label}</span>
      <div role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button key={String(option.value)} type="button" role="radio" aria-checked={value === option.value} className={cn(value === option.value && "is-active")} onClick={() => onChange(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const cap = (value: string) => value[0].toUpperCase() + value.slice(1);

export function SettingsPanel({ settings, onClose }: { settings: ReaderSettings; onClose: () => void }) {
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const update = () => setVoices(rankVoices(window.speechSynthesis.getVoices()));
    update();
    window.speechSynthesis.addEventListener("voiceschanged", update);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", update);
  }, []);

  const preview = (uri: string | null) => {
    updateSettings({ voiceUri: uri });
    const synth = window.speechSynthesis;
    synth.cancel();
    const sample = new SpeechSynthesisUtterance("The Lord is my shepherd; I shall not want.");
    const voice = voices.find((v) => v.voiceURI === uri);
    if (voice) { sample.voice = voice; sample.lang = voice.lang; }
    sample.rate = settings.rate;
    synth.speak(sample);
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([serializeExport(getReaderData())], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `kids-bible-my-bible-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Saved to your downloads.");
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    const incoming = parseImport(await file.text());
    if (!incoming) { setMessage("That file is not a Kids Bible backup."); return; }
    updateReaderData((data) => mergeReaderData(data, incoming));
    setMessage("Imported. Your notes and highlights were merged.");
  };

  return (
    <Sheet title="Reading settings" onClose={onClose}>
      <div className="sheet-body">
        <Segmented label="Theme" value={settings.theme} options={READER_THEMES.map((v) => ({ value: v, label: cap(v) }))} onChange={(theme) => updateSettings({ theme })} />
        <Segmented label="Font" value={settings.font} options={READER_FONTS.map((v) => ({ value: v, label: v === "dyslexic" ? "Easy read" : cap(v) }))} onChange={(font) => updateSettings({ font })} />
        <Segmented label="Text size" value={settings.size} options={[1, 2, 3, 4, 5].map((v) => ({ value: v as ReaderSettings["size"], label: String(v) }))} onChange={(size) => updateSettings({ size })} />
        <Segmented label="Line spacing" value={settings.line} options={[{ value: 1, label: "Tight" }, { value: 2, label: "Normal" }, { value: 3, label: "Airy" }] as const} onChange={(line) => updateSettings({ line })} />
        <Segmented label="Column width" value={settings.width} options={[{ value: 1, label: "Narrow" }, { value: 2, label: "Medium" }, { value: 3, label: "Wide" }] as const} onChange={(width) => updateSettings({ width })} />
        <Segmented label="Layout" value={settings.layout} options={READER_LAYOUTS.map((v) => ({ value: v, label: v === "verse" ? "Verse by verse" : "Paragraph" }))} onChange={(layout) => updateSettings({ layout })} />
        <label className="check-row"><input type="checkbox" checked={settings.numbers} onChange={(e) => updateSettings({ numbers: e.target.checked })} /> Show verse numbers</label>
        <label className="check-row"><input type="checkbox" checked={settings.focus} onChange={(e) => updateSettings({ focus: e.target.checked })} /> Focus mode (hide everything but the text)</label>
        <label className="select-row">
          <span>Compare with</span>
          <select value={settings.compare ?? ""} onChange={(e) => updateSettings({ compare: e.target.value || null })}>
            <option value="">Off</option>
            {Object.values(TRANSLATIONS).map((t) => (
              <option key={t.id} value={t.id}>{t.name} ({t.abbreviation})</option>
            ))}
          </select>
        </label>

        <h3>Narrator</h3>
        <label className="select-row">
          <span>Voice</span>
          <select value={settings.voiceUri ?? ""} onChange={(e) => preview(e.target.value || null)}>
            <option value="">Best available</option>
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>
            ))}
          </select>
        </label>
        <label className="select-row">
          <span>Speed {settings.rate}×</span>
          <input type="range" min={0.6} max={1.5} step={0.05} value={settings.rate} onChange={(e) => updateSettings({ rate: Number(e.target.value) })} />
        </label>
        <label className="check-row"><input type="checkbox" checked={settings.autoNext} onChange={(e) => updateSettings({ autoNext: e.target.checked })} /> Keep reading into the next chapter</label>

        <h3>My Bible backup</h3>
        <p className="sheet-hint">Notes and highlights stay on this device. Save a file to move them elsewhere.</p>
        <div className="sheet-actions">
          <button type="button" className="button button-soft" onClick={download}><Download size={16} /> Export</button>
          <button type="button" className="button button-soft" onClick={() => fileRef.current?.click()}><Upload size={16} /> Import</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
        <p className="sheet-hint" role="status">{message}</p>
      </div>
    </Sheet>
  );
}

export function NotePanel({ keyId, reference, initial, onClose }: { keyId: string; reference: string; initial: string; onClose: () => void }) {
  const [text, setText] = useState(initial);
  const save = () => { setNote(keyId, text); onClose(); };
  return (
    <Sheet title={`Note on ${reference}`} onClose={onClose}>
      <div className="sheet-body">
        <textarea className="note-input" value={text} maxLength={LIMITS.noteText} rows={7} placeholder="What do you notice, wonder or want to remember?" onChange={(e) => setText(e.target.value)} aria-label="Note text" />
        <p className="sheet-hint">{text.length}/{LIMITS.noteText}</p>
        <div className="sheet-actions">
          <button type="button" className="button button-primary" onClick={save}>Save note</button>
          {initial && <button type="button" className="button button-soft" onClick={() => { setNote(keyId, ""); onClose(); }}>Delete</button>}
        </div>
      </div>
    </Sheet>
  );
}

export function WordPanel({ initialWord, little, onClose }: { initialWord: string; little: boolean; onClose: () => void }) {
  const [input, setInput] = useState(initialWord);
  const [word, setWord] = useState(initialWord);
  const [easton, setEaston] = useState<EastonEntry | null | undefined>(undefined);
  const glossary: GlossaryEntry | undefined = useMemo(() => getGlossaryEntry(word), [word]);

  useEffect(() => {
    let active = true;
    if (!word.trim()) return;
    lookupEaston(word).then((entry) => { if (active) setEaston(entry); });
    return () => { active = false; };
  }, [word]);

  const hear = () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(word));
  };

  return (
    <Sheet title="Bible dictionary" onClose={onClose}>
      <form className="sheet-body" onSubmit={(e) => { e.preventDefault(); setEaston(undefined); setWord(input.trim()); }}>
        <div className="word-search">
          <Search size={16} aria-hidden />
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Look up a word" aria-label="Word to look up" maxLength={40} />
          <button type="submit" className="button button-soft">Look up</button>
        </div>
        {word && (
          <>
            <h3 className="word-title">{glossary?.term ?? word} <button type="button" className="icon-button" onClick={hear} aria-label={`Hear ${word}`}>🔊</button></h3>
            {glossary && <p>{little ? glossary.little : glossary.definition}</p>}
            {easton === undefined && !glossary && <p className="sheet-hint" role="status">Looking…</p>}
            {easton && !little && (
              <blockquote className="easton">
                <p>{easton.d}</p>
                <cite>Easton’s Bible Dictionary, 1897. Public domain.</cite>
              </blockquote>
            )}
            {easton === null && !glossary && <p className="sheet-hint">No entry found. Try the singular form of the word.</p>}
          </>
        )}
      </form>
    </Sheet>
  );
}

export function MemoryPanel({ reference, text, onClose }: { reference: string; text: string; onClose: () => void }) {
  const words = useMemo(() => text.split(/\s+/).filter(Boolean), [text]);
  const [level, setLevel] = useState(0);
  const [shown, setShown] = useState<number[]>([]);
  const hidden = (index: number) => (index * 37) % 100 < level * 25 && !shown.includes(index);
  const done = level === 4 && words.every((_, i) => !hidden(i));

  useEffect(() => { if (done) celebrate(); }, [done]);

  return (
    <Sheet title={`Learn ${reference}`} onClose={onClose}>
      <div className="sheet-body">
        <p className="memory-text" aria-live="polite">
          {words.map((word, index) =>
            hidden(index) ? (
              <button key={index} type="button" className="memory-blank" onClick={() => setShown((s) => [...s, index])} aria-label="Hidden word. Tap to reveal">{"_".repeat(Math.min(word.length, 8))}</button>
            ) : (
              <span key={index}>{word} </span>
            ),
          )}
        </p>
        <div className="sheet-actions">
          <button type="button" className="button button-soft" disabled={level === 0} onClick={() => { setLevel(level - 1); setShown([]); }}>Easier</button>
          <button type="button" className="button button-primary" disabled={level === 4} onClick={() => { setLevel(level + 1); setShown([]); }}>Hide more words</button>
        </div>
        <p className="sheet-hint">{done ? "You know it by heart!" : `Step ${level + 1} of 5. Say it aloud, then tap blanks to check.`}</p>
      </div>
    </Sheet>
  );
}

export function SearchPanel({ slug, chapters, translation, bookName, onOpen, onClose }: {
  slug: string;
  chapters: readonly number[];
  translation: TranslationId;
  bookName: string;
  onOpen: (chapter: number, verse: number) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ chapter: number; verse: number; text: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const run = useRef(0);

  const search = async (event: React.FormEvent) => {
    event.preventDefault();
    const needle = query.trim().toLowerCase();
    if (needle.length < 2) return;
    const id = ++run.current;
    setBusy(true);
    setResults([]);
    const found: typeof results = [];
    for (let i = 0; i < chapters.length && found.length < 100; i += 6) {
      const batch = await Promise.all(chapters.slice(i, i + 6).map((n) => loadBibleChapter(slug, n, translation).catch(() => null)));
      if (id !== run.current) return;
      batch.forEach((chapter, offset) => {
        for (const verse of chapter?.verses ?? []) {
          if (verse.text.toLowerCase().includes(needle)) found.push({ chapter: chapters[i + offset], verse: verse.number, text: verse.text });
        }
      });
      setResults([...found].slice(0, 100));
    }
    setBusy(false);
  };

  const split = (text: string) => {
    const at = text.toLowerCase().indexOf(query.trim().toLowerCase());
    if (at < 0) return <>{text}</>;
    return <>{text.slice(0, at)}<mark>{text.slice(at, at + query.trim().length)}</mark>{text.slice(at + query.trim().length)}</>;
  };

  return (
    <Sheet title={`Search ${bookName}`} onClose={onClose}>
      <form className="sheet-body" onSubmit={search}>
        <div className="word-search">
          <Search size={16} aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Word or phrase" aria-label="Search text" maxLength={60} />
          <button type="submit" className="button button-soft">Search</button>
        </div>
        <p className="sheet-hint" role="status">{busy ? "Searching…" : results.length ? `${results.length} verse${results.length > 1 ? "s" : ""}` : ""}</p>
        <ul className="search-results">
          {results.map((r) => (
            <li key={`${r.chapter}:${r.verse}`}>
              <button type="button" onClick={() => { onOpen(r.chapter, r.verse); onClose(); }}>
                <strong>{bookName} {r.chapter}:{r.verse}</strong>
                <span>{split(r.text)}</span>
              </button>
            </li>
          ))}
        </ul>
      </form>
    </Sheet>
  );
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > width && line) { lines.push(line); line = word; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws a shareable verse card and saves it (or opens the share sheet where available). */
export async function shareVerseCard(reference: string, text: string, version: string): Promise<void> {
  const size = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, "#1b2a5e");
  grad.addColorStop(1, "#7b4b94");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "rgba(255,255,255,.08)";
  ctx.beginPath(); ctx.arc(900, 160, 260, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  let fontSize = text.length > 220 ? 40 : text.length > 120 ? 50 : 62;
  let lines: string[] = [];
  for (; fontSize > 28; fontSize -= 4) {
    ctx.font = `${fontSize}px Georgia, serif`;
    lines = wrap(ctx, text, 840);
    if (lines.length * fontSize * 1.4 < 640) break;
  }
  const top = (size - lines.length * fontSize * 1.4) / 2 - 20;
  lines.forEach((line, i) => ctx.fillText(line, size / 2, top + i * fontSize * 1.4));
  ctx.font = "bold 40px Georgia, serif";
  ctx.fillStyle = "#f6d37a";
  ctx.fillText(reference, size / 2, size - 150);
  ctx.font = "26px sans-serif";
  ctx.fillStyle = "rgba(255,255,255,.7)";
  ctx.fillText(`${version} · Kids Bible`, size / 2, size - 100);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return;
  const file = new File([blob], `${reference.replace(/\W+/g, "-")}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: reference }); return; } catch { /* fall through to download */ }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
