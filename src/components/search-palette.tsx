"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMotionSettings } from "@/components/motion";
import { useReadingPrefs } from "@/components/reading-prefs";
import { searchAll } from "@/lib/search";
import { useDialogFocus } from "@/lib/use-dialog-focus";

export default function SearchPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { reduce } = useMotionSettings();
  const { tradition } = useReadingPrefs();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const hits = useMemo(() => searchAll(query, 8, tradition), [query, tradition]);
  const box = useRef<HTMLDivElement>(null);
  useDialogFocus(box);

  useEffect(() => input.current?.focus(), []);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") onClose();
    else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((value) => Math.min(value + 1, Math.max(hits.length - 1, 0)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((value) => Math.max(value - 1, 0));
    } else if (event.key === "Enter" && event.target === input.current && hits[active]) {
      event.preventDefault();
      go(hits[active].href);
    }
  };

  return (
    <div className="search-scrim" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <motion.div
        ref={box}
        className="palette-box"
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        onKeyDown={onKeyDown}
        initial={reduce ? false : { opacity: 0, y: -14, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
      >
        <input
          ref={input}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          placeholder="Try John 3:16, Moses, or Stories"
          aria-label="Search the Bible, stories and pages"
          role="combobox"
          aria-expanded={hits.length > 0}
          aria-controls="search-results"
        />
        {query.trim() && hits.length === 0 ? (
          <p className="search-empty">Nothing found. Try a book name like Psalms.</p>
        ) : (
          <ul id="search-results" role="listbox">
            {hits.map((hit, index) => (
              <li key={hit.id} role="presentation">
                <Link
                  href={hit.href}
                  role="option"
                  aria-selected={index === active}
                  onClick={(event) => {
                    event.preventDefault();
                    go(hit.href);
                  }}
                  onFocus={() => setActive(index)}
                  onMouseEnter={() => setActive(index)}
                >
                  <span>{hit.label}</span>
                  <small>{hit.hint}</small>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </motion.div>
    </div>
  );
}
