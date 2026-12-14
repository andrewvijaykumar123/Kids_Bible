"use client";

import { useMemo, useState } from "react";
import { QuizGate } from "@/components/quiz/quiz-gate";
import { QuizResults } from "@/components/quiz/quiz-results";
import { QuizRound } from "@/components/quiz/quiz-round";
import { useProfile } from "@/components/profile-provider";
import { DEFAULT_AGE, getAgeBand } from "@/content/ages";
import { QUIZ_QUESTIONS } from "@/content/quiz/questions";
import type {
  QuizAgeProgress,
  QuizAnswerRecord,
  QuizQuestion,
  QuizSessionSummary,
  QuizStore,
} from "@/content/quiz/types";
import {
  QUIZ_CONFIG,
  addLeaderboardEntry,
  emptyProgress,
  normalizePlayer,
  pickQuestion,
  progressAfterSession,
  scoreAnswer,
  summariseSession,
  updateProgress,
} from "@/lib/quiz-engine";
import { loadQuizStore, saveQuizStore } from "@/lib/quiz-storage";

type Phase = "gate" | "playing" | "results";
type Feedback = "idle" | "wrong" | "correct";

export function QuizGame() {
  const { profile } = useProfile();
  const ageId = profile?.ageId ?? DEFAULT_AGE;
  const age = getAgeBand(ageId);
  const config = QUIZ_CONFIG[ageId];
  const stored = useMemo(() => (profile ? loadQuizStore(profile.ageId) : null), [profile]);

  const [phase, setPhase] = useState<Phase>("gate");
  const [store, setStore] = useState<QuizStore | null>(null);
  const [progress, setProgress] = useState<QuizAgeProgress>(emptyProgress());
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [current, setCurrent] = useState<QuizQuestion | null>(null);
  const [askedIds, setAskedIds] = useState<ReadonlySet<string>>(new Set());
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [hints, setHints] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [wrongOptions, setWrongOptions] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<Feedback>("idle");
  const [sessionPoints, setSessionPoints] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [summary, setSummary] = useState<QuizSessionSummary | null>(null);

  const activeStore = store ?? stored;
  const bestScore = activeStore?.progress[ageId].bestScore ?? 0;
  const leaderboard = (activeStore?.leaderboard ?? []).filter((entry) => entry.ageId === ageId);

  const start = () => {
    if (!profile) return;
    const loaded = loadQuizStore(ageId);
    const player = normalizePlayer(
      ageId,
      name.trim() || loaded.player.name || profile.nickname || "Explorer",
      email.trim() || loaded.player.email || "",
    );
    const base: QuizStore = { ...loaded, player };
    const ageProgress = base.progress[ageId] ?? emptyProgress();
    const first = pickQuestion({
      ageId,
      questions: QUIZ_QUESTIONS,
      progress: ageProgress,
      askedIds: new Set(),
    });
    saveQuizStore(base);
    setStore(base);
    setProgress(ageProgress);
    setName(player.name);
    setEmail(player.email ?? "");
    setCurrent(first ?? null);
    setAskedIds(new Set(first ? [first.id] : []));
    setAnswers([]);
    setAttempts(0);
    setHints(0);
    setSelected(null);
    setWrongOptions([]);
    setFeedback("idle");
    setSessionPoints(0);
    setStreak(0);
    setBestStreak(0);
    setSummary(null);
    setPhase("playing");
  };

  const answer = (optionIndex: number) => {
    if (!current || feedback === "correct" || wrongOptions.includes(optionIndex)) return;
    if (optionIndex !== current.answer) {
      setWrongOptions((previous) => [...previous, optionIndex]);
      setSelected(optionIndex);
      setAttempts((value) => value + 1);
      setFeedback("wrong");
      return;
    }

    const nextStreak = attempts === 0 ? streak + 1 : 0;
    const points = scoreAnswer({
      ageId,
      question: current,
      attempts,
      hints,
      streak,
    });
    const record: QuizAnswerRecord = {
      questionId: current.id,
      topic: current.topic,
      difficulty: current.difficulty,
      correctFirstTry: attempts === 0,
      attempts,
      hints,
      points,
    };
    setAnswers((previous) => [...previous, record]);
    setProgress((previous) => updateProgress(previous, current, attempts, hints));
    setSessionPoints((previous) => previous + points);
    setStreak(nextStreak);
    setBestStreak((previous) => Math.max(previous, nextStreak));
    setSelected(optionIndex);
    setFeedback("correct");
  };

  const finish = (finalAnswers: QuizAnswerRecord[], finalStreak: number) => {
    if (!store) return;
    const finalSummary = summariseSession(
      ageId,
      store.player.name,
      finalAnswers,
      finalStreak,
    );
    const ageProgress = progressAfterSession(
      store.progress[ageId] ?? emptyProgress(),
      finalSummary,
    );
    const nextStore: QuizStore = {
      ...store,
      progress: { ...store.progress, [ageId]: ageProgress },
      leaderboard: config.showLeaderboard
        ? addLeaderboardEntry(store.leaderboard, finalSummary)
        : store.leaderboard,
    };
    saveQuizStore(nextStore);
    setStore(nextStore);
    setProgress(ageProgress);
    setSummary(finalSummary);
    setPhase("results");
  };

  const next = () => {
    if (!current) return;
    if (answers.length >= config.sessionLength) {
      finish(answers, bestStreak);
      return;
    }
    const nextAsked = new Set(askedIds);
    nextAsked.add(current.id);
    const nextQuestion = pickQuestion({
      ageId,
      questions: QUIZ_QUESTIONS,
      progress,
      askedIds: nextAsked,
    });
    setAskedIds(nextAsked);
    setCurrent(nextQuestion ?? current);
    setAttempts(0);
    setHints(0);
    setSelected(null);
    setWrongOptions([]);
    setFeedback("idle");
  };

  const replay = () => {
    setPhase("gate");
    setSummary(null);
    setCurrent(null);
    setAnswers([]);
  };

  if (phase === "results" && summary) {
    return (
      <QuizResults
        summary={summary}
        ageLabel={config.label}
        config={config}
        leaderboard={leaderboard}
        personalBest={progress.bestScore}
        onReplay={start}
        onExit={replay}
      />
    );
  }

  if (phase === "playing" && current) {
    return (
      <QuizRound
        question={current}
        index={Math.max(0, answers.length - (feedback === "correct" ? 1 : 0))}
        total={config.sessionLength}
        points={sessionPoints}
        streak={streak}
        ageId={ageId}
        selected={selected}
        wrongOptions={wrongOptions}
        feedback={feedback}
        hintUsed={hints > 0}
        attempts={attempts}
        onAnswer={answer}
        onHint={() => setHints((value) => value + 1)}
        onNext={next}
        onExit={replay}
      />
    );
  }

  return (
    <QuizGate
      ageLabel={profile ? config.label : "Adaptive Bible Quest"}
      ageYears={profile ? age.years : "Your path"}
      name={name || activeStore?.player.name || profile?.nickname || ""}
      onNameChange={setName}
      email={email}
      onEmailChange={setEmail}
      config={config}
      bestScore={bestScore}
      leaderboard={leaderboard}
      onStart={start}
    />
  );
}
