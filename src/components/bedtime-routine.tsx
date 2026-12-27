"use client";

import { Headphones, Moon, Pause, Timer } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useProfile } from "@/components/profile-provider";
import { getAgeBand } from "@/content/ages";
import { buildDailyPlan } from "@/lib/daily";
import { emitMascot } from "@/lib/mascot-bus";
import { narrator } from "@/lib/narrator";
import { useReaderData } from "@/lib/reader-store";
import { useCurrentHour } from "@/lib/use-clock";

const TIMERS = [0, 5, 10, 15] as const;

/** A calm, three-step wind-down: a promise, a prayer, then lights out. */
export function BedtimeRoutine() {
  const { profile, ready, setTheme, addMoment } = useProfile();
  const { settings } = useReaderData();
  const narration = useSyncExternalStore(narrator.subscribe, narrator.getState, narrator.getServerState);
  const [step, setStep] = useState(0);
  const [timer, setTimer] = useState<(typeof TIMERS)[number]>(10);

  const hour = useCurrentHour();
  const plan = useMemo(
    () => (profile && hour ? buildDailyPlan(profile.ageId, [], new Date(hour)) : null),
    [profile, hour],
  );
  const speaking = narration.status === "playing";

  useEffect(() => () => narrator.stop(), []);

  useEffect(() => {
    if (!speaking || timer === 0) return;
    const id = window.setTimeout(() => narrator.stop(), timer * 60_000);
    return () => window.clearTimeout(id);
  }, [speaking, timer]);

  if (!ready || !profile || !plan) {
    return <div className="content-loading" role="status">Getting ready for bedtime…</div>;
  }

  const age = getAgeBand(profile.ageId);
  const steps = [
    { title: "Let's slow down", body: "Take a slow breath in, and a slow breath out. The day is done. You are safe and loved.", read: "" },
    { title: plan.scripture.reference, body: `\u201C${plan.scripture.text}\u201D`, read: plan.scripture.text },
    { title: "A bedtime prayer", body: plan.variant.prayer, read: plan.variant.prayer },
    { title: "Goodnight", body: "God is with you while you sleep. Sweet dreams.", read: "" },
  ];
  const current = steps[step];
  const last = step === steps.length - 1;

  const listen = () => {
    if (!current.read) return;
    if (speaking) {
      narrator.pause();
      return;
    }
    if (narration.status === "paused") {
      narrator.resume();
      return;
    }
    narrator.play([{ number: 1, text: current.read }], 1, {
      rate: Math.min(0.85, settings.rate, age.speechRate),
      voiceUri: settings.voiceUri,
    });
  };

  const go = (next: number) => {
    narrator.stop();
    setStep(next);
    if (next === steps.length - 1) {
      setTheme("bedtime");
      addMoment();
      emitMascot("sleep");
    }
  };

  return (
    <div className="bedtime-page" data-step={step}>
      <div className="bedtime-steps" role="img" aria-label={`Step ${step + 1} of ${steps.length}`}>
        {steps.map((s, i) => (
          <span key={s.title} data-on={i <= step} />
        ))}
      </div>
      <Moon size={34} aria-hidden="true" className="bedtime-moon" />
      <h1>{current.title}</h1>
      <p className="bedtime-body" aria-live="polite">{current.body}</p>

      {current.read && (
        <div className="bedtime-tools">
          <button type="button" className="button button-soft" onClick={listen}>
            {speaking ? <Pause size={17} aria-hidden="true" /> : <Headphones size={17} aria-hidden="true" />}
            {speaking ? "Pause" : "Listen softly"}
          </button>
          <label className="bedtime-timer">
            <Timer size={16} aria-hidden="true" />
            <span>Sleep timer</span>
            <select value={timer} onChange={(e) => setTimer(Number(e.target.value) as (typeof TIMERS)[number])}>
              {TIMERS.map((m) => (
                <option key={m} value={m}>{m === 0 ? "Off" : `${m} minutes`}</option>
              ))}
            </select>
          </label>
        </div>
      )}

      <div className="bedtime-actions">
        {step > 0 && !last && (
          <button type="button" className="button button-soft" onClick={() => go(step - 1)}>Back</button>
        )}
        {!last ? (
          <button type="button" className="button button-primary" onClick={() => go(step + 1)}>Next</button>
        ) : (
          <button type="button" className="button button-soft" onClick={() => setTheme("system")}>
            Back to normal colours
          </button>
        )}
      </div>
    </div>
  );
}
