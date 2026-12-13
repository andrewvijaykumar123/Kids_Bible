import { NextResponse } from "next/server";
import { clampChapter, getBookBySlug } from "@/lib/bible";
import { normalizeBbeVerses, SIMPLE_BIBLE_TRANSLATION } from "@/lib/bible-simple";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ book: string; chapter: string }> },
) {
  const { book: slug, chapter: rawChapter } = await context.params;
  const book = getBookBySlug(slug);
  if (!book) {
    return NextResponse.json({ error: "That Bible book is not available." }, { status: 404 });
  }

  const chapter = clampChapter(book, rawChapter);
  try {
    const response = await fetch(
      `https://bible-api.com/${encodeURIComponent(`${book.name} ${chapter}`)}?translation=bbe`,
      {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(12000),
        next: { revalidate: 2_592_000 },
      },
    );
    if (!response.ok) throw new Error(`Upstream returned ${response.status}.`);

    const verses = normalizeBbeVerses(await response.json());
    if (verses.length === 0) throw new Error("No verses returned.");

    return NextResponse.json(
      {
        number: chapter,
        verses,
        translation: SIMPLE_BIBLE_TRANSLATION,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=2592000, s-maxage=2592000, stale-while-revalidate=604800",
        },
      },
    );
  } catch {
    return NextResponse.json(
      { error: "Simple reading is unavailable right now." },
      { status: 502 },
    );
  }
}
