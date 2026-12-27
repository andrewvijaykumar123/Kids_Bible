import { Clapperboard, Play } from "lucide-react";
import Link from "next/link";
import { StoryPoster } from "@/components/story-poster";
import { SAGAS } from "@/content/sagas";

/** One tap plays the next unexplored story of a series. */
export function SagaShelf({ completed }: { completed: readonly string[] }) {
  return (
    <section className="sagas" aria-labelledby="sagas-title">
      <h2 id="sagas-title"><Clapperboard size={20} aria-hidden="true" /> Film collections</h2>
      <ul>
        {SAGAS.map((saga) => {
          const seen = saga.slugs.filter((slug) => completed.includes(slug)).length;
          const next = saga.slugs.find((slug) => !completed.includes(slug)) ?? saga.slugs[0];
          return (
            <li key={saga.id}>
              <Link href={`/stories/${next}?film=1`}>
                <StoryPoster slug={next} title={saga.title} />
                <Play className="saga-play" size={20} fill="currentColor" aria-hidden="true" />
                <strong>{saga.title}</strong>
                <span>{saga.line}</span>
                <small>{seen ? `${seen} of ${saga.slugs.length} explored` : `${saga.slugs.length} stories`}</small>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
