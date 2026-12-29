import { getBibleBook } from "@/content/bible/books";
import { bookChapterNumbers, booksForTradition, type TraditionId } from "@/content/bible/translations";
import { LIBRARY_CATALOG } from "@/content/stories/catalog";
import { chapterHref } from "@/lib/bible";

export interface SearchHit {
  id: string;
  label: string;
  hint: string;
  href: string;
}

const PAGES: readonly SearchHit[] = [
  { id: "p-home", label: "Today", hint: "Page", href: "/home" },
  { id: "p-stories", label: "Stories", hint: "Page", href: "/stories" },
  { id: "p-talk", label: "Talk", hint: "Page", href: "/companion" },
  { id: "p-bible", label: "Bible", hint: "Page", href: "/bible" },
  { id: "p-journey", label: "My journey", hint: "Page", href: "/journey" },
  { id: "p-plans", label: "Reading plans", hint: "Page", href: "/plans" },
  { id: "p-journal", label: "Prayer journal", hint: "Page", href: "/journal" },
  { id: "p-cards", label: "Verse cards", hint: "Page", href: "/cards" },
  { id: "p-games", label: "Bible games", hint: "Page", href: "/games" },
  { id: "p-quiz", label: "Bible quiz", hint: "Game", href: "/quiz" },
  { id: "p-match", label: "Matching pairs", hint: "Game", href: "/games/match" },
  { id: "p-who", label: "Who am I?", hint: "Game", href: "/games/who" },
  { id: "p-order", label: "Story order", hint: "Game", href: "/games/order" },
  { id: "p-missing", label: "Missing word", hint: "Game", href: "/games/missing" },
  { id: "p-scramble", label: "Verse scramble", hint: "Game", href: "/scramble" },
  { id: "p-bedtime", label: "Bedtime wind-down", hint: "Page", href: "/bedtime" },
  { id: "p-memory", label: "Memory verses", hint: "Page", href: "/memory" },
  { id: "p-grownups", label: "Grownups", hint: "Page", href: "/parent" },
];

const REFERENCE = /^(.+?)\s+(\d{1,3})(?::(\d{1,3}))?$/u;

/** One box for "John 3:16", book names, story titles and pages. */
export function searchAll(query: string, limit = 8, tradition: TraditionId = "protestant"): SearchHit[] {
  const q = query.trim();
  if (!q) return [];
  const lower = q.toLowerCase();
  const hits: SearchHit[] = [];

  // Exactly the books and chapters this family's Bible has.
  const shelf = booksForTradition(tradition, "standard").flatMap((item) => {
    const book = getBibleBook(item.slug);
    return book ? [{ ...book, numbers: bookChapterNumbers(item) }] : [];
  });
  const named = (name: string, test: "startsWith" | "includes") =>
    shelf.filter((item) => item.name.toLowerCase()[test](name) || item.shortName.toLowerCase()[test](name));

  const ref = REFERENCE.exec(q);
  if (ref) {
    const name = ref[1].toLowerCase();
    const book =
      shelf.find((item) => item.name.toLowerCase() === name || item.shortName.toLowerCase() === name) ??
      named(name, "startsWith")[0] ??
      named(name, "includes")[0];
    const chapter = Number(ref[2]);
    if (book && book.numbers.includes(chapter)) {
      hits.push({
        id: `r-${book.slug}-${chapter}`,
        label: `${book.name} ${chapter}${ref[3] ? `:${ref[3]}` : ""}`,
        hint: "Go to passage",
        href: `${chapterHref(book, chapter)}${ref[3] ? `&verse=${ref[3]}` : ""}`,
      });
    }
  }

  for (const page of PAGES) if (page.label.toLowerCase().includes(lower)) hits.push(page);

  for (const book of named(lower, "includes").slice(0, 4)) {
    hits.push({ id: `b-${book.slug}`, label: book.name, hint: "Bible book", href: `/bible/${book.slug}` });
  }

  for (const story of LIBRARY_CATALOG) {
    if (hits.length >= limit * 2) break;
    if (story.title.toLowerCase().includes(lower) || story.theme.toLowerCase().includes(lower)) {
      hits.push({ id: `s-${story.slug}`, label: story.title, hint: "Story", href: `/stories/${story.slug}` });
    }
  }

  return hits.slice(0, limit);
}
