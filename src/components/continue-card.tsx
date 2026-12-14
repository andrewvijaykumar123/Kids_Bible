"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ProgressRing } from "@/components/progress-ring";
import { useProfile } from "@/components/profile-provider";
import { getBibleBook } from "@/content/bible/books";
import { getCatalogStory } from "@/content/stories/catalog";
import { chapterHref } from "@/lib/bible";

/** Resumes the most recent Bible chapter or story in one tap. */
export function ContinueCard() {
  const { profile } = useProfile();
  const bible = profile?.lastBibleReading;
  const story = profile?.lastStory;
  const useBible = bible && (!story || bible.at >= story.at);
  const book = useBible ? getBibleBook(bible.bookSlug) : undefined;
  const entry = !useBible && story ? getCatalogStory(story.slug) : undefined;

  if (book && bible) {
    return (
      <Link className="continue-card" href={chapterHref(book, bible.chapter)}>
        <ProgressRing value={Math.round((bible.chapter / book.chapters) * 100)} />
        <span>
          <small>Continue reading</small>
          <strong>
            {book.name} {bible.chapter}
          </strong>
        </span>
        <ArrowRight className="continue-go" aria-hidden="true" />
      </Link>
    );
  }
  if (entry && story) {
    return (
      <Link className="continue-card" href={`/stories/${story.slug}`}>
        <span>
          <small>Continue story</small>
          <strong>{entry.title}</strong>
        </span>
        <ArrowRight className="continue-go" aria-hidden="true" />
      </Link>
    );
  }
  return null;
}
