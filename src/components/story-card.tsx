import { ArrowUpRight, Clock3 } from "lucide-react";
import Link from "next/link";
import { ViewTransition } from "react";
import { Scene } from "@/components/scene/scene";
import { sceneSpecFor } from "@/components/scene/spec";
import { StoryPoster } from "@/components/story-poster";
import { catalogMinutes, catalogTitleForAge } from "@/content/stories/catalog";
import type { StoryCatalogEntry } from "@/content/stories/catalog-types";
import type { AgeId } from "@/content/types";
import { storyTransitionName } from "@/lib/motion";

const KIND_LABEL = { story: "", teaching: "Teaching", poem: "Poem", prophecy: "Prophecy" } as const;

export function StoryCard({
  story,
  ageId,
  completed = false,
}: {
  story: StoryCatalogEntry;
  ageId: AgeId;
  completed?: boolean;
}) {
  return (
    <Link
      href={`/stories/${story.slug}`}
      className="story-card"
      transitionTypes={["story-open"]}
    >
      <ViewTransition name={storyTransitionName(story.slug)} share="morph" default="none">
        <StoryPoster
          slug={story.slug}
          title={story.title}
          className="story-card-art"
          fallback={<Scene spec={sceneSpecFor(story)} title={story.title} className="story-card-art" glimpse />}
        />
      </ViewTransition>
      <div className="story-card-body">
        <div className="story-card-meta">
          <span>{story.day ? `Day ${story.day}${story.leapDay ? ", bonus" : ""}` : story.scripture}</span>
          <span>{story.theme}</span>
          {story.kind !== "story" && <span className="story-kind">{KIND_LABEL[story.kind]}</span>}
          <span>
            <Clock3 size={13} aria-hidden="true" /> {catalogMinutes(ageId)} min
          </span>
          {completed && <span className="story-done">Completed</span>}
        </div>
        <h3>{catalogTitleForAge(story, ageId)}</h3>
        <p>{story.summary}</p>
        <span className="story-card-link">
          Open story <ArrowUpRight size={16} aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
