"use client";

import { Moon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useProfile } from "@/components/profile-provider";
import { BrandMark } from "@/components/brand";
import { dayKey } from "@/lib/gamify";
import { addUsage, REST_EVENT, restReason } from "@/lib/limits";
import { narrator } from "@/lib/narrator";
import { LAST_REMINDER_KEY } from "@/lib/profile-storage";
import { reminderDue, reminderStamp } from "@/lib/reminders";
import { useDialogFocus } from "@/lib/use-dialog-focus";

const UNLOCK_KEY = "kb:rest-unlock";
const UNLOCK_MS = 15 * 60_000;
// Safety content, grownup controls and the wind-down routine are never blocked.
const EXEMPT = /^\/(companion|parent|bedtime|grown-ups|who|privacy)/u;

function readUnlock(): number {
  try {
    return Number(window.sessionStorage.getItem(UNLOCK_KEY)) || 0;
  } catch {
    return 0;
  }
}

/** Counts visible minutes per reader and shows a calm rest screen once the family's limit is reached. */
export function RestGate() {
  const { profile, mutate } = useProfile();
  const pathname = usePathname();
  const [now, setNow] = useState(() => Date.now());
  const [unlockedUntil, setUnlockedUntil] = useState(0);
  const [asking, setAsking] = useState(false);
  const [question] = useState(() => ({ a: 6 + Math.floor(Math.random() * 4), b: 6 + Math.floor(Math.random() * 4) }));
  const [answer, setAnswer] = useState("");
  const [wrong, setWrong] = useState(false);
  const limited = Boolean(profile && (profile.limits.minutes > 0 || profile.limits.quietFrom));
  const tracking = Boolean(profile && profile.limits.minutes > 0);
  const button = useRef<HTMLButtonElement>(null);
  const gate = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!limited) return;
    const id = window.setTimeout(() => setUnlockedUntil(readUnlock()), 0);
    return () => window.clearTimeout(id);
  }, [limited]);

  useEffect(() => {
    if (!limited) return;
    const id = window.setInterval(() => {
      setNow(Date.now());
      if (tracking && document.visibilityState === "visible" && !EXEMPT.test(window.location.pathname)) {
        mutate((current) => ({ ...current, usage: addUsage(current.usage, dayKey(new Date()), 1) }));
      }
    }, 60_000);
    return () => window.clearInterval(id);
  }, [limited, mutate, tracking]);

  const reason =
    profile && limited && !EXEMPT.test(pathname) && now > unlockedUntil
      ? restReason(profile.limits, profile.usage[dayKey(new Date(now))] ?? 0, new Date(now))
      : null;

  useDialogFocus(gate, Boolean(reason));
  useEffect(() => {
    if (!reason) return;
    const html = document.documentElement;
    html.dataset.rest = "on";
    window.dispatchEvent(new Event(REST_EVENT));
    narrator.stop();
    button.current?.focus();
    return () => {
      delete html.dataset.rest;
    };
  }, [reason]);

  if (!reason) return null;

  const unlock = () => {
    if (Number(answer) === question.a * question.b) {
      const until = Date.now() + UNLOCK_MS;
      try {
        window.sessionStorage.setItem(UNLOCK_KEY, String(until));
      } catch {
        /* private mode: the unlock lasts for this page view */
      }
      setUnlockedUntil(until);
      setAsking(false);
      setAnswer("");
      setWrong(false);
    } else {
      setWrong(true);
      setAnswer("");
    }
  };

  // Placed on the page itself, above films and panels.
  return createPortal(
    <div ref={gate} className="rest-gate" role="dialog" aria-modal="true" aria-labelledby="rest-title">
      <div className="rest-card">
        <BrandMark className="rest-mark" />
        <h2 id="rest-title">{reason === "quiet" ? "It’s quiet time" : "Time to rest"}</h2>
        <p>
          {reason === "quiet"
            ? "Kids Bible is sleeping for now. Come back when quiet time is over."
            : "You have read and learned plenty today. Stretch, play outside, and come back tomorrow."}
        </p>
        <Link className="button button-soft" href="/bedtime">
          <Moon size={16} aria-hidden="true" /> Bedtime wind-down
        </Link>
        <Link className="quiet-link" href="/companion">I need to talk to someone</Link>
        {asking ? (
          <div className="rest-ask">
            <label htmlFor="rest-answer">Grownup check: what is {question.a} × {question.b}?</label>
            <div>
              <input
                id="rest-answer"
                autoFocus
                className="text-input"
                inputMode="numeric"
                autoComplete="off"
                value={answer}
                onChange={(event) => setAnswer(event.target.value.replace(/\D/gu, ""))}
                onKeyDown={(event) => event.key === "Enter" && unlock()}
              />
              <button type="button" className="button button-primary" onClick={unlock}>Allow 15 more minutes</button>
            </div>
            {wrong && <p className="form-error" role="alert">That answer isn’t quite right.</p>}
          </div>
        ) : (
          <button ref={button} type="button" className="button button-ghost" onClick={() => setAsking(true)}>
            I’m a grownup
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Daily reminder while the app is open. There is no server push; the parent settings say so. */
export function ReminderRunner() {
  const { profile } = useProfile();
  const reminders = profile?.reminders;

  useEffect(() => {
    if (!reminders?.enabled || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const check = () => {
      const date = new Date();
      let last: string | null = null;
      try {
        last = window.localStorage.getItem(LAST_REMINDER_KEY);
      } catch {
        return;
      }
      if (!reminderDue(reminders, date, last)) return;
      try {
        window.localStorage.setItem(LAST_REMINDER_KEY, reminderStamp(date));
        new Notification("Kids Bible", {
          body: "Your quiet moment is ready. Come and read a story together.",
          icon: "/icons/icon-192-v3.png",
          tag: "kb-daily",
        });
      } catch {
        /* notifications can be blocked at the OS level */
      }
    };
    check();
    const id = window.setInterval(check, 30_000);
    return () => window.clearInterval(id);
  }, [reminders]);

  return null;
}
