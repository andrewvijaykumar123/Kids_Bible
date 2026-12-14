import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BibleReader } from "@/components/bible-reader";
import { EXTRA_BOOKS } from "@/content/bible/extra-books";
import { BIBLE_BOOKS, getBibleBook } from "@/content/bible/books";

export const dynamicParams = false;

export function generateStaticParams() {
  return [...BIBLE_BOOKS, ...EXTRA_BOOKS].map((book) => ({ book: book.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ book: string }>;
}): Promise<Metadata> {
  const { book: slug } = await params;
  const book = getBibleBook(slug);
  if (!book) return {};
  return {
    title: book.name,
    description: `Read ${book.name} with age appropriate Bible translations for your family's tradition, read aloud, and age appropriate helps.`,
    alternates: { canonical: `/bible/${book.slug}` },
  };
}

export default async function BibleBookPage({
  params,
}: {
  params: Promise<{ book: string }>;
}) {
  const { book: slug } = await params;
  const book = getBibleBook(slug);
  if (!book) notFound();

  return (
    <Suspense
      fallback={
        <div className="content-loading" role="status">
          <span className="loading-orbit" /> Opening {book.name}…
        </div>
      }
    >
      <BibleReader book={book} key={book.slug} />
    </Suspense>
  );
}
