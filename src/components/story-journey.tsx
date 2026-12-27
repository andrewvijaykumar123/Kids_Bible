"use client";

import { Check, Heart, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AiStoryWonder } from "@/components/ai/ai-story-wonder";
import type { NextFilm } from "@/components/film-player";
import { useProfile } from "@/components/profile-provider";
import type { Story, StoryVariant } from "@/content/types";
import { emitMascot } from "@/lib/mascot-bus";
import { feedback } from "@/lib/sfx";
import { cn } from "@/lib/utils";

export function StoryJourney({
  story,
  variant,
  next,
}: {
  story: Story;
  variant: StoryVariant;
  next: NextFilm | null;
}) {
  const { profile, completeStory } = useProfile();
  const [step, setStep] = useState<"reflect" | "quiz" | "done">("reflect");
  const [selected, setSelected] = useState<number | null>(null);
  const quiz = variant.quiz ?? story.quiz;
  const answered = selected !== null;
  const correct = selected === quiz.answer;

  const finish = () => {
    completeStory(story.slug);
    setStep("done");
    void import("@/lib/celebrate").then((module) => module.celebrate());
  };

  if (step === "reflect") {
    return (
      <section className="journey-stage reflection-stage">
        <span className="stage-kicker"><Sparkles size={15} /> Pause and wonder</span>
        <h1>{variant.wonder}</h1>
        <p className="stage-lead">
          There is no score here. Take a slow breath and let the question be enough for a moment.
        </p>
        <div className="reflect-grid">
          <article className="practice-card">
            <span className="card-kicker">Try this today</span>
            <p>{variant.practice}</p>
          </article>
          <article className="prayer-card">
            <span className="card-kicker"><Heart size={15} /> A short prayer</span>
            <p>{variant.prayer}</p>
          </article>
        </div>
        <button className="button button-primary" type="button" onClick={() => setStep("quiz")}>
          I’ve made space for that <Check size={17} />
        </button>
        <Link className="quiet-link" href="/stories">Return to stories</Link>
      </section>
    );
  }

  if (step === "quiz") {
    return (
      <section className="journey-stage quiz-stage">
        <span className="stage-kicker"><Sparkles size={15} /> One thing to remember</span>
        <h1>{quiz.question}</h1>
        <div className="quiz-options" role="group" aria-label="Story question">
          {quiz.options.map((option, index) => (
            <button
              key={option}
              type="button"
              className={cn(
                "quiz-option",
                selected === index && "is-selected",
                answered && index === quiz.answer && "is-correct",
              )}
              onClick={() => {
                setSelected(index);
                const right = index === quiz.answer;
                feedback(right ? "chime" : "oops");
                emitMascot(right ? "cheer" : "think");
              }}
              aria-pressed={selected === index}
            >
              <span>{String.fromCharCode(65 + index)}</span>
              {option}
            </button>
          ))}
        </div>
        {answered && (
          <div className={cn("quiz-feedback", correct ? "is-correct" : "is-kind")} role="status">
            <strong>{correct ? "That’s it." : "Good wondering."}</strong>
            <p>{quiz.explanation}</p>
          </div>
        )}
        <button className="button button-primary" type="button" onClick={finish} disabled={!answered}>
          Finish this moment <Check size={17} />
        </button>
        {profile?.completedStories.includes(story.slug) && (
          <p className="revisit-note">You have visited this story before. It is good to return.</p>
        )}
      </section>
    );
  }

  return (
    <section className="journey-stage done-stage" role="status" aria-live="polite">
      <div className="done-sunburst" aria-hidden="true">
        <Sparkles />
        <span className="completion-orbit" />
      </div>
      <span className="stage-kicker">A moment made room</span>
      <h1>{profile?.nickname ? `Well walked, ${profile.nickname}.` : "Well walked."}</h1>
      <p className="stage-lead">
        You spent time in {story.title.toLowerCase()}. Carry this one small practice with you:
      </p>
      <blockquote>{variant.practice}</blockquote>
      {profile && <AiStoryWonder storySlug={story.slug} ageId={profile.ageId} />}
      <div className="done-actions">
        {next && <Link className="button button-primary" href={`/stories/${next.slug}?film=1`}>Next: {next.title}</Link>}
        <Link className={cn("button", next ? "button-soft" : "button-primary")} href="/companion">Talk about real life</Link>
        <Link className="button button-soft" href="/stories">Choose another story</Link>
      </div>
      <p className="verse-footnote">{story.scripture}, World English Bible</p>
    </section>
  );
}
