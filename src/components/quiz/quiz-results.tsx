"use client";

import { ArrowRight, Flame, RotateCcw, Sparkles, Star, Target, Trophy } from "lucide-react";
import type { QuizAgeConfig, QuizLeaderboardEntry, QuizSessionSummary } from "@/content/quiz/types";

export function QuizResults({
  summary,
  ageLabel,
  config,
  leaderboard,
  personalBest,
  onReplay,
  onExit,
}: {
  summary: QuizSessionSummary;
  ageLabel: string;
  config: QuizAgeConfig;
  leaderboard: readonly QuizLeaderboardEntry[];
  personalBest: number;
  onReplay: () => void;
  onExit: () => void;
}) {
  const weakTopics = Array.from(
    new Set(summary.answers.filter((answer) => !answer.correctFirstTry).map((answer) => answer.topic)),
  ).slice(0, 3);
  const newBest = summary.points >= personalBest;

  return (
    <div className="quiz-shell quiz-results">
      <section className="quiz-result-hero">
        <span className="quiz-kicker"><Sparkles size={15} /> Quest complete</span>
        <h1>Well walked,<br /><em>{summary.name}.</em></h1>
        <div className="quiz-stars" aria-label={`${summary.stars} of 3 stars`}>
          {[1, 2, 3].map((star) => (
            <Star key={star} size={36} fill={star <= summary.stars ? "currentColor" : "none"} className={star <= summary.stars ? "is-filled" : ""} />
          ))}
        </div>
        <p className="quiz-result-line">
          {summary.accuracy >= 0.85
            ? "You read carefully and connected the story with real life."
            : summary.accuracy >= 0.6
              ? "Strong work. The next round will meet you at just the right challenge."
              : "Every question you tried is a step. The next round will be gentler and clearer."}
        </p>
      </section>

      <div className="quiz-result-grid">
        <section className="quiz-result-card">
          <span className="quiz-step-label">Your round</span>
          <strong className="quiz-score">{summary.points}</strong>
          <span className="quiz-score-label">points {newBest ? "· new personal best" : `· best ${personalBest}`}</span>
          <div className="quiz-result-stats">
            <div><Target size={18} /><strong>{summary.correct}/{summary.total}</strong><span>first try</span></div>
            <div><Sparkles size={18} /><strong>{Math.round(summary.accuracy * 100)}%</strong><span>accuracy</span></div>
            <div><Flame size={18} /><strong>{summary.bestStreak}</strong><span>best streak</span></div>
          </div>
          <button className="button button-primary" type="button" onClick={onReplay}>
            <RotateCcw size={17} /> Play another round
          </button>
          <button className="quiz-quiet-button quiz-exit" type="button" onClick={onExit}>
            Change quest card <ArrowRight size={15} />
          </button>
        </section>

        <section className="quiz-result-card">
          <span className="quiz-step-label">{config.showLeaderboard ? "This device board" : "Your star jar"}</span>
          {config.showLeaderboard ? (
            leaderboard.length > 0 ? (
              <ol className="quiz-mini-board quiz-result-board">
                {leaderboard.slice(0, 5).map((entry, index) => (
                  <li key={entry.id}>
                    <span className="quiz-rank">{index + 1}</span>
                    <strong>{entry.name}</strong>
                    <span>{entry.points} pts</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="quiz-gate-copy">Your first score is ready to be saved.</p>
            )
          ) : (
            <div className="quiz-star-jar" aria-label={`${summary.stars} stars earned`}>
              {Array.from({ length: Math.max(summary.stars, 1) }, (_, index) => (
                <Star key={index} size={30} fill="currentColor" />
              ))}
              <p>Keep your star jar growing by beating your own best score.</p>
            </div>
          )}

          <div className="quiz-next-step">
            <Trophy size={18} />
            <div>
              <strong>{weakTopics.length > 0 ? "One story to revisit" : "Ready for a deeper quest"}</strong>
              <p>
                {weakTopics.length > 0
                  ? `Look again at ${weakTopics.join(", ")}. Every return makes the story more familiar.`
                  : "You connected the stories well. Try a longer round or share what you learned with a grown-up."}
              </p>
            </div>
          </div>
          <p className="quiz-device-note">
            {ageLabel} · Scores stay in this browser. No public profile, no email shown.
          </p>
        </section>
      </div>
    </div>
  );
}
