import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoryReader } from "@/components/story-reader";
import { getStory } from "@/content/stories";
import { STORY_CATALOG, getCatalogStory } from "@/content/stories/catalog";

export const dynamicParams = false;

export function generateStaticParams() {
  return STORY_CATALOG.map((story) => ({ slug: story.slug }));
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
    description: story.summary,
  };
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = getStory(slug);
  if (!story) notFound();
  return <StoryReader story={story} />;
}
