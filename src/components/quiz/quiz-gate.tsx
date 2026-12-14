"use client";

import Link from "next/link";
import { ArrowRight, Gamepad2, LockKeyhole, Mail, Sparkles, Star, Trophy, UserRound, Users } from "lucide-react";
import { GROUP_QUIZ_ENABLED } from "@/lib/features";
import type { QuizAgeConfig, QuizLeaderboardEntry } from "@/content/quiz/types";

export function QuizGate({
  ageLabel,
  ageYears,
  name,
  onNameChange,
  email,
  onEmailChange,
  config,
  bestScore,
  leaderboard,
  onStart,
}: {
  ageLabel: string;
  ageYears: string;
  name: string;
  onNameChange: (value: string) => void;
  email: string;
  onEmailChange: (value: string) => void;
  config: QuizAgeConfig;
  bestScore: number;
  leaderboard: readonly QuizLeaderboardEntry[];
  onStart: () => void;
}) {
  return (
    <div className="quiz-shell">
      <section className="quiz-hero">
        <span className="quiz-kicker"><Gamepad2 size={15} /> Bible Quest</span>
        <h1>Your next adventure<br /><em>starts here.</em></h1>
        <p>
          Questions that grow with you. Every round adapts to what you know, then opens one
          deeper way into the story.
        </p>
        <div className="quiz-hero-badges">
          <span><Sparkles size={14} /> {ageLabel}</span>
          <span>{config.sessionLength} questions</span>
          <span><Star size={14} /> Personal best {bestScore}</span>
        </div>
        <div className="quiz-orbit" aria-hidden="true">
          <span className="quiz-orbit-sun" />
          <span className="quiz-orbit-ring" />
          <span className="quiz-orbit-star">✦</span>
          <span className="quiz-orbit-dot" />
        </div>
      </section>

      <div className="quiz-gate-grid">
        <form
          className="quiz-gate-card"
          onSubmit={(event) => {
            event.preventDefault();
            onStart();
          }}
        >
          <span className="quiz-step-label">Quest card</span>
          <h2>Who is playing?</h2>
          <p className="quiz-gate-copy">
            Use a first name or a nickname. Your quest card stays on this device.
          </p>

          <label className="quiz-field">
            <span><UserRound size={15} /> Name or nickname</span>
            <input
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              maxLength={24}
              autoComplete="off"
              placeholder={`e.g. ${ageYears} explorer`}
              required
            />
          </label>

          {config.collectEmail && (
            <label className="quiz-field">
              <span><Mail size={15} /> Email <small>optional</small></span>
              <input
                value={email}
                onChange={(event) => onEmailChange(event.target.value)}
                type="email"
                inputMode="email"
                autoComplete="email"
                maxLength={120}
                placeholder="you@example.com"
              />
              <small className="quiz-field-note">
                Never shown on the leaderboard. It stays on this device.
              </small>
            </label>
          )}

          <div className="quiz-privacy">
            <LockKeyhole size={17} />
            <p>
              {config.collectEmail
                ? "Scores and email stay in this browser. No ads, trackers, or public profile."
                : "No email needed. Scores stay in this browser and are never sent to a server."}
            </p>
          </div>

          <button className="button button-primary quiz-start" type="submit">
            Start my quest <ArrowRight size={18} />
          </button>
          {GROUP_QUIZ_ENABLED && (
            <Link className="quiz-group-link" href="/quiz/group">
              <Users size={16} /> Ages 9–18: open a verified group challenge
              <ArrowRight size={15} />
            </Link>
          )}
        </form>

        <aside className="quiz-side-card">
          <span className="quiz-step-label">{ageYears} path</span>
          <h2>{config.showLeaderboard ? "This device board" : "Your star jar"}</h2>
          {config.showLeaderboard ? (
            leaderboard.length > 0 ? (
              <ol className="quiz-mini-board">
                {leaderboard.slice(0, 5).map((entry, index) => (
                  <li key={entry.id}>
                    <span className="quiz-rank">{index + 1}</span>
                    <strong>{entry.name}</strong>
                    <span>{entry.points} pts</span>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="quiz-empty-board">
                <Trophy size={28} />
                <p>Finish a round to place your name on this device’s board.</p>
              </div>
            )
          ) : (
            <div className="quiz-empty-board">
              <Star size={30} />
              <p>
                Younger quests are about wonder, not ranking. Finish a round to fill your star jar
                and beat your own best score.
              </p>
            </div>
          )}
          <p className="quiz-device-note">
            Leaderboards are age-separated and private to this device. No public scores for
            children.
          </p>
        </aside>
      </div>
    </div>
  );
}
