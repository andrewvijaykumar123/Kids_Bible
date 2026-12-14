import { ArrowUpRight, Clock3 } from "lucide-react";
import Link from "next/link";
import type { AgeId } from "@/content/types";
import type { StoryListItem } from "@/content/stories";
import { AGE_IDS } from "@/content/ages";
import { StoryArtwork } from "@/components/story-artwork";

export function StoryCard({
  story,
  completed = false,
}: {
  story: StoryListItem;
  completed?: boolean;
}) {
  return (
    <Link href={`/stories/${story.slug}`} className="story-card">
      <div className="story-card-visual">
        <StoryArtwork art={story.art} title={story.title} className="story-card-art" />
        <h3 className="story-card-art-title">
          {AGE_IDS.map((ageId: AgeId) => (
            <span key={ageId} className="age-variant" data-age-variant={ageId}>
              {story.variantTitles[ageId]}
            </span>
          ))}
        </h3>
      </div>
      <div className="story-card-body">
        <div className="story-card-meta">
          <span>{story.theme}</span>
          <span>
            <Clock3 size={13} aria-hidden="true" />
            {AGE_IDS.map((ageId: AgeId) => (
              <span key={ageId} className="age-variant" data-age-variant={ageId}>
                {story.minutes[ageId]} min
              </span>
            ))}
          </span>
          {completed && <span className="story-done">Completed</span>}
        </div>
        <p>{story.subtitle}</p>
        <span className="story-card-link">
          Open story <ArrowUpRight size={16} aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
