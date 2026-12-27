import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sceneSpecFor } from "@/components/scene/spec";
import { StoryReader } from "@/components/story-reader";
import { nextInSaga } from "@/content/sagas";
import { getStory } from "@/content/stories";
import { LIBRARY_CATALOG, getCatalogStory } from "@/content/stories/catalog";
import { getBrief, withBrief } from "@/content/stories/briefs";

export const dynamicParams = false;

export function generateStaticParams() {
  return LIBRARY_CATALOG.map((story) => ({ slug: story.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const story = getCatalogStory(slug);
  if (!story) return {};
  return {
    title: story.title,
    description: getBrief(story.slug) ?? story.summary,
  };
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = getStory(slug);
  const entry = getCatalogStory(slug);
  if (!story || !entry) notFound();
  const follow = nextInSaga(slug);
  const next = follow && { slug: follow.slug, title: getCatalogStory(follow.slug)?.title ?? follow.slug, saga: follow.saga.title };
  return <StoryReader story={withBrief(story)} scene={sceneSpecFor(entry)} next={next} />;
}
