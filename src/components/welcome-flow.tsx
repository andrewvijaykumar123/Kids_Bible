"use client";

import { ArrowLeft, ArrowRight, Check, LockKeyhole, Sparkles } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import { Brand } from "@/components/brand";
import { FadeSwap, useMotionSettings } from "@/components/motion";
import { ProductSignature } from "@/components/product-signature";
import { useProfile } from "@/components/profile-provider";
import { AGE_BANDS, DEFAULT_AGE, isAgeId } from "@/content/ages";
import { TRADITIONS, TRADITION_IDS, type TraditionId } from "@/content/bible/translations";
import type { AgeId } from "@/content/types";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Starts again once the saved profile is known, so a returning reader sees their own details. */
export function WelcomeFlow({ initialAge }: { initialAge?: string }) {
  const { ready } = useProfile();
  return <WelcomeForm key={ready ? "ready" : "loading"} initialAge={initialAge} />;
}

function WelcomeForm({ initialAge }: { initialAge?: string }) {
  const router = useRouter();
  const { profile, begin, mutate } = useProfile();
  const { reduce } = useMotionSettings();
  const [step, setStep] = useState(1);
  const [ageId, setAgeId] = useState<AgeId>(
    isAgeId(initialAge) ? initialAge : profile?.ageId ?? DEFAULT_AGE,
  );
  const [nickname, setNickname] = useState(profile?.nickname ?? "");
  const [tradition, setTradition] = useState<TraditionId>(profile?.tradition ?? "protestant");
  const [grownUpKnows, setGrownUpKnows] = useState(false);
  const selected = AGE_BANDS.find((age) => age.id === ageId) ?? AGE_BANDS[2];

  const finish = () => {
    if (!grownUpKnows) return;
    if (profile) {
      // A returning reader is changing their path, so everything they have done stays.
      mutate((current) => ({
        ...current,
        ageId,
        nickname: nickname.trim().slice(0, 24),
        tradition,
        bible: current.tradition === tradition ? current.bible : null,
      }));
    } else {
      begin(ageId, nickname, tradition);
    }
    router.push("/home");
  };

  return (
    <main className="welcome-shell" id="main-content">
      <header className="welcome-header">
        <Brand />
        <div className="welcome-header-right">
            <ThemeToggle />
            <Link className="quiet-link" href="/">Not now</Link>
          </div>
      </header>

      <div className="welcome-grid">
        <aside className={`welcome-aside age-${selected.accent}`} aria-live="polite">
          <motion.div
            key={`copy-${selected.accent}`}
            initial={reduce ? false : { opacity: 0, y: 9 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0 : 0.36, ease: EASE_OUT }}
          >
            <span className="eyebrow">Your path</span>
            <p className="welcome-years">{selected.years}</p>
            <h1>{selected.name}</h1>
            <p>{selected.description}</p>
          </motion.div>
          <div className="welcome-orbit" aria-hidden="true">
            <span className="orbit-sun" />
            <span className="orbit-star">✦</span>
            <span className="orbit-hill orbit-hill-one" />
            <span className="orbit-hill orbit-hill-two" />
          </div>
          <motion.blockquote
            key={`verse-${selected.accent}`}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduce ? 0 : 0.4, ease: EASE_OUT }}
          >
            “Let the little children come to me.”
            <cite>Matthew 19:14, WEB</cite>
          </motion.blockquote>
        </aside>

        <section className="welcome-panel" aria-labelledby="welcome-title">
          <div className="stepper" role="img" aria-label={`Step ${step} of 2`}>
            <span className={cn(step >= 1 && "is-active")} />
            <span className={cn(step >= 2 && "is-active")} />
          </div>

          <FadeSwap swapKey={step}>
          {step === 1 ? (
            <div className="welcome-step">
              <span className="eyebrow"><Sparkles size={14} /> Begin with where they are</span>
              <h2 id="welcome-title">Choose an age path</h2>
              <p className="welcome-sub">
                This shapes language, story length, and the questions we explore. A grownup can
                change it later.
              </p>
              <div className="age-options" role="radiogroup" aria-label="Age path">
                {AGE_BANDS.map((age) => (
                  <button
                    key={age.id}
                    type="button"
                    role="radio"
                    aria-checked={age.id === ageId}
                    className={cn("age-option", age.id === ageId && "is-selected")}
                    onClick={() => setAgeId(age.id)}
                  >
                    <span className="age-option-years">{age.years}</span>
                    <span>
                      <strong>{age.name}</strong>
                      <small>{age.stage}, {age.minutes}</small>
                    </span>
                    <span className="age-option-check">
                      {age.id === ageId && (
                        <motion.span
                          initial={reduce ? false : { scale: 0.55, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ duration: reduce ? 0 : 0.18 }}
                        >
                          <Check size={14} />
                        </motion.span>
                      )}
                    </span>
                  </button>
                ))}
              </div>
              <button className="button button-primary welcome-next" type="button" onClick={() => setStep(2)}>
                Continue as {selected.years} <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="welcome-step">
              <span className="eyebrow"><LockKeyhole size={14} /> Private by design</span>
              <h2 id="welcome-title">Make it theirs</h2>
              <p className="welcome-sub">
                No email, photo, or account is needed. A nickname is optional.
              </p>
              <label className="field-label" htmlFor="nickname">
                Nickname <span>optional</span>
              </label>
              <input
                id="nickname"
                className="text-input"
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                maxLength={24}
                placeholder="e.g. Sam"
                autoComplete="off"
              />
              <span className="field-label" id="tradition-label">
                Our family&rsquo;s tradition
              </span>
              <div className="age-options" role="radiogroup" aria-labelledby="tradition-label">
                {TRADITION_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={id === tradition}
                    className={cn("age-option", "tradition-option", id === tradition && "is-selected")}
                    onClick={() => setTradition(id)}
                  >
                    <span>
                      <strong>{TRADITIONS[id].label}</strong>
                    </span>
                    <span className="age-option-check">
                      {id === tradition && <Check size={14} />}
                    </span>
                  </button>
                ))}
              </div>
              <div className="privacy-note">
                <LockKeyhole size={18} aria-hidden="true" />
                <p>
                  Your path and progress stay in this browser. No ads, trackers, or public
                  profiles.
                </p>
              </div>
              <label className="consent-row">
                <input
                  type="checkbox"
                  checked={grownUpKnows}
                  onChange={(event) => setGrownUpKnows(event.target.checked)}
                />
                <span>A parent or guardian knows I am using Kids Bible.</span>
              </label>
              <button
                className="button button-primary welcome-next"
                type="button"
                onClick={finish}
                disabled={!grownUpKnows}
              >
                Begin my path <ArrowRight size={18} aria-hidden="true" />
              </button>
              <button className="welcome-back" type="button" onClick={() => setStep(1)}>
                <ArrowLeft size={15} aria-hidden="true" /> Change age path
              </button>
            </div>
          )}
          </FadeSwap>
        </section>
      </div>
      <ProductSignature />
    </main>
  );
}
