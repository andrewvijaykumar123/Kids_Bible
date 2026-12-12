import { ArrowUpRight, Clock3 } from "lucide-react";
import Link from "next/link";
import type { AgeId, Story } from "@/content/types";
import { StoryArtwork } from "@/components/story-artwork";

export function StoryCard({
  story,
  ageId,
  completed = false,
}: {
  story: Story;
  ageId: AgeId;
  completed?: boolean;
}) {
  const variant = story.variants[ageId];
  return (
    <Link href={`/stories/${story.slug}`} className="story-card">
      <StoryArtwork art={story.art} title={story.title} className="story-card-art" />
      <div className="story-card-body">
        <div className="story-card-meta">
          <span>{story.theme}</span>
          <span>
            <Clock3 size={13} aria-hidden="true" /> {story.minutes} min
          </span>
          {completed && <span className="story-done">Completed</span>}
        </div>
        <h3>{variant.title}</h3>
        <p>{story.subtitle}</p>
        <span className="story-card-link">
          Open story <ArrowUpRight size={16} aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
