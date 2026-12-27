"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useProfile } from "@/components/profile-provider";

interface Step {
  title: string;
  body: string;
  targets: readonly string[];
}

const STEPS: readonly Step[] = [
  { title: "Welcome to Kids Bible", body: "A quick walk around, about 20 seconds. You can skip any time.", targets: [] },
  { title: "Find your way", body: "Today, Stories, Games, Talk, Bible and Grownups are always one tap away.", targets: [".bottom-nav", ".desktop-rail nav"] },
  { title: "The seed button", body: "Tap the glowing seed for search, a shortcut back to where you stopped, and your journey.", targets: [".seed-button"] },
  { title: "Light or dark", body: "Switch between light and dark whenever your eyes want a change.", targets: [".app-header .theme-toggle", ".rail-theme .theme-toggle"] },
  { title: "Go and wonder", body: "Play a Bible game, follow a reading plan, or make a verse card to share. Have fun!", targets: [] },
];

function findTarget(selectors: readonly string[]): DOMRect | null {
  for (const selector of selectors) {
    for (const el of document.querySelectorAll(selector)) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) return rect;
    }
  }
  return null;
}

/** A five-step spotlight tour shown once per reader and replayable from Grownups. */
export function Tour() {
  const { profile, mutate } = useProfile();
  const pathname = usePathname();
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(false);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const eligible = Boolean(profile) && pathname === "/home";
  const done = profile?.tourDone ?? true;

  useEffect(() => {
    if (!eligible || done) return;
    const id = window.setTimeout(() => setOpen(true), 1200);
    return () => window.clearTimeout(id);
  }, [eligible, done]);

  const finish = useCallback(() => {
    setOpen(false);
    setStep(0);
    mutate((current) => (current.tourDone ? current : { ...current, tourDone: true }));
  }, [mutate]);

  useEffect(() => {
    if (!open) return;
    const place = () => setRect(findTarget(STEPS[step].targets));
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    next.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
      if (event.key !== "Tab") return;
      // Keep the keyboard inside the tour while it covers the page.
      const buttons = [...(card.current?.querySelectorAll("button") ?? [])];
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
      event.preventDefault();
      buttons[(at + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step, finish]);

  if (!open || !eligible) return null;
  const current = STEPS[step];
  const last = step === STEPS.length - 1;
  const lower = rect ? rect.top > window.innerHeight / 2 : false;

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {rect ? (
        <span
          className="tour-spot"
          style={{ top: rect.top - 8, left: rect.left - 8, width: rect.width + 16, height: rect.height + 16 }}
        />
      ) : (
        <span className="tour-dim" />
      )}
      <div className="tour-card" ref={card} data-place={!rect ? "center" : lower ? "top" : "bottom"}>
        <small>Step {step + 1} of {STEPS.length}</small>
        <h2 id="tour-title">{current.title}</h2>
        <p>{current.body}</p>
        <div className="tour-actions">
          {!last && <button type="button" className="button button-ghost" onClick={finish}>Skip</button>}
          <button
            ref={next}
            type="button"
            className="button button-primary"
            onClick={() => (last ? finish() : setStep(step + 1))}
          >
            {last ? "Let’s go" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
