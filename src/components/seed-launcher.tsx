"use client";

import { BookOpenText, HeartHandshake, Home, LibraryBig, Map, Play, Search, ShieldCheck, Sprout } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMotionSettings } from "@/components/motion";
import { useProfile } from "@/components/profile-provider";
import { chapterHref } from "@/lib/bible";
import { getBibleBook } from "@/content/bible/books";

const SearchPalette = dynamic(() => import("@/components/search-palette"), { ssr: false });

export const OPEN_SEARCH_EVENT = "kb:open-search";

interface Petal {
  id: string;
  label: string;
  href?: string;
  icon: typeof Home;
  ring: 0 | 1;
}

function arc(index: number, count: number, radius: number) {
  const angle = (180 + (90 * (index + 0.5)) / count) * (Math.PI / 180);
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}

/** A one-gesture radial launcher: tap to fan out, or press, drag onto a petal and release. */
export function SeedLauncher() {
  const router = useRouter();
  const { profile } = useProfile();
  const { reduce } = useMotionSettings();
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [hot, setHot] = useState<string | null>(null);
  const gesture = useRef({ x: 0, y: 0, wasOpen: false });

  const last = profile?.lastBibleReading;
  const lastBook = last ? getBibleBook(last.bookSlug) : undefined;
  const lastStory = profile?.lastStory;
  const resume =
    lastBook && last && (!lastStory || last.at >= lastStory.at)
      ? chapterHref(lastBook, last.chapter)
      : lastStory
        ? `/stories/${lastStory.slug}`
        : "/bible";

  const petals: Petal[] = [
    { id: "search", label: "Search", icon: Search, ring: 0 },
    { id: "resume", label: "Continue", href: resume, icon: Play, ring: 0 },
    { id: "home", label: "Today", href: "/home", icon: Home, ring: 0 },
    { id: "stories", label: "Stories", href: "/stories", icon: LibraryBig, ring: 1 },
    { id: "talk", label: "Talk", href: "/companion", icon: HeartHandshake, ring: 1 },
    { id: "bible", label: "Bible", href: "/bible", icon: BookOpenText, ring: 1 },
    { id: "journey", label: "Journey", href: "/journey", icon: Map, ring: 1 },
    { id: "grownups", label: "Grownups", href: "/parent", icon: ShieldCheck, ring: 1 },
  ];

  const choose = (petal: Petal) => {
    setOpen(false);
    setHot(null);
    if (petal.id === "search") setSearching(true);
    else if (petal.href) router.push(petal.href);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((event.target as HTMLElement)?.tagName ?? "");
      if (event.key === "Escape") setOpen(false);
      if ((event.key === "k" && (event.ctrlKey || event.metaKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        setSearching(true);
      }
    };
    const onOpen = () => setSearching(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
    };
  }, []);

  const hitPetal = (event: React.PointerEvent): string | null => {
    const el = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-petal]");
    return el?.dataset.petal ?? null;
  };

  return (
    <>
      <div className="seed-root">
        <AnimatePresence>
          {open && (
            <motion.div
              className="seed-scrim"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0 }}
              onClick={() => setOpen(false)}
            />
          )}
          {open &&
            petals.map((petal, index) => {
              const ring = petal.ring === 0 ? { count: 3, radius: 96, offset: 0 } : { count: 5, radius: 178, offset: 3 };
              const pos = arc(index - ring.offset, ring.count, ring.radius);
              const Icon = petal.icon;
              return (
                <motion.button
                  key={petal.id}
                  type="button"
                  className={`seed-petal${hot === petal.id ? " is-hot" : ""}`}
                  data-petal={petal.id}
                  aria-label={petal.label}
                  initial={reduce ? { x: pos.x, y: pos.y } : { x: 0, y: 0, scale: 0.2, opacity: 0 }}
                  animate={{ x: pos.x, y: pos.y, scale: 1, opacity: 1 }}
                  exit={reduce ? undefined : { x: 0, y: 0, scale: 0.2, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 380, damping: 22, delay: reduce ? 0 : index * 0.025 }}
                  onClick={() => choose(petal)}
                >
                  <Icon size={21} aria-hidden="true" />
                  <small>{petal.label}</small>
                </motion.button>
              );
            })}
        </AnimatePresence>
        <button
          type="button"
          className="seed-button"
          aria-label="Quick launcher"
          aria-expanded={open}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            gesture.current = { x: event.clientX, y: event.clientY, wasOpen: open };
            setOpen(true);
          }}
          onPointerMove={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            const next = hitPetal(event);
            if (next !== hot) {
              setHot(next);
              if (next) navigator.vibrate?.(8);
            }
          }}
          onPointerUp={(event) => {
            const dragged = Math.hypot(event.clientX - gesture.current.x, event.clientY - gesture.current.y) > 12;
            const target = hitPetal(event);
            const petal = petals.find((item) => item.id === target);
            if (dragged && petal) choose(petal);
            else if (!dragged) setOpen(!gesture.current.wasOpen);
            else setOpen(false);
            setHot(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setOpen((value) => !value);
            }
          }}
        >
          <Sprout size={26} aria-hidden="true" />
        </button>
      </div>
      {searching && <SearchPalette onClose={() => setSearching(false)} />}
    </>
  );
}
