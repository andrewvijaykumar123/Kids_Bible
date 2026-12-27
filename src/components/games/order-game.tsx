"use client";

import Link from "next/link";
import { useState } from "react";
import { ForReader, GameDone, GamesLink, SpeakButton } from "@/components/games/game-ui";
import { useProfile } from "@/components/profile-provider";
import { SEQUENCES } from "@/content/games/sequences";
import type { AgeId } from "@/content/types";
import { celebrate } from "@/lib/celebrate";
import { eventsFor, mixEvents, shuffle, starsForMisses } from "@/lib/games";
import { feedback } from "@/lib/sfx";
import { cn } from "@/lib/utils";

function Puzzle({ ageId }: { ageId: AgeId }) {
  const { finishGame } = useProfile();
  const [stories] = useState(() => shuffle(SEQUENCES));
  const [turn, setTurn] = useState(0);
  const story = stories[turn % stories.length];
  const events = eventsFor(story, ageId);
  const [mixed, setMixed] = useState(() => mixEvents(events));
  const [placed, setPlaced] = useState(0);
  const [misses, setMisses] = useState(0);
  const [nudge, setNudge] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const next = () => {
    setTurn(turn + 1);
    setMixed(mixEvents(eventsFor(stories[(turn + 1) % stories.length], ageId)));
    setPlaced(0);
    setMisses(0);
    setNudge(null);
    setDone(false);
  };

  const stars = starsForMisses(misses, events.length);

  const choose = (event: string) => {
    if (event !== events[placed]) {
      feedback("oops");
      setNudge(event);
      setMisses(misses + 1);
      return;
    }
    feedback("chime");
    setNudge(null);
    setPlaced(placed + 1);
    if (placed + 1 === events.length) {
      finishGame("order", stars);
      if (stars === 3) celebrate();
      setDone(true);
    }
  };

  if (done) {
    return (
      <GameDone stars={stars} againLabel="Next story" onAgain={next}>
        <p>You put “{story.title}” in order.</p>
        <ol className="order-list">
          {events.map((event) => <li key={event}>{event}</li>)}
        </ol>
        <p><Link className="text-link" href={`/stories/${story.slug}`}>Read the story</Link> or find it in {story.scripture}.</p>
      </GameDone>
    );
  }

  const remaining = mixed.filter((event) => !events.slice(0, placed).includes(event));

  return (
    <div className="quiz-page">
      <GamesLink />
      <p className="quiz-emoji" aria-hidden="true">{story.emoji}</p>
      <h1>{story.title}</h1>
      <p className="quiz-lead">{placed === 0 ? "What happened first? Tap it." : "What happened next?"}</p>
      {placed > 0 && (
        <ol className="order-list" aria-label="In order so far">
          {events.slice(0, placed).map((event) => <li key={event}>{event}</li>)}
        </ol>
      )}
      <ul className="quiz-options">
        {remaining.map((event) => (
          <li key={event}>
            <button type="button" className={cn("quiz-option", nudge === event && "is-wrong")} onClick={() => choose(event)}>
              <span>{event}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="quiz-feedback" role="status">
        {nudge ? "That comes later. What happened before it?" : placed > 0 ? `${placed} of ${events.length} in order` : ""}
      </p>
      <SpeakButton text={`${placed === 0 ? "What happened first?" : "What happened next?"} ${remaining.join(". ")}.`} />
    </div>
  );
}

export function OrderGame() {
  return <ForReader>{(ageId) => <Puzzle key={ageId} ageId={ageId} />}</ForReader>;
}
