import { isTvDevice } from "@/lib/tier";

const FOCUSABLE =
  "a[href], button:not([disabled]), select, input:not([type='hidden']), textarea, [role='button'], [tabindex]:not([tabindex='-1'])";

type Dir = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Back keys sent by common TV remotes (Tizen 10009, webOS 461, Android TV/browsers). */
const BACK_KEYS = new Set(["GoBack", "BrowserBack", "XF86Back", "Backspace"]);
const BACK_CODES = new Set([10009, 461, 166]);

export function isBackKey(event: { key: string; keyCode?: number }): boolean {
  return BACK_KEYS.has(event.key) || BACK_CODES.has(event.keyCode ?? -1);
}

/** Lower is better. Returns null when the candidate is not in the direction of travel. */
export function scoreCandidate(origin: Box, candidate: Box, dir: Dir): number | null {
  const dx = candidate.left + candidate.width / 2 - (origin.left + origin.width / 2);
  const dy = candidate.top + candidate.height / 2 - (origin.top + origin.height / 2);
  const along = dir === "ArrowLeft" ? -dx : dir === "ArrowRight" ? dx : dir === "ArrowUp" ? -dy : dy;
  if (along <= 4) return null;
  const across = dir === "ArrowLeft" || dir === "ArrowRight" ? Math.abs(dy) : Math.abs(dx);
  return along + across * 2;
}

function visible(el: HTMLElement): DOMRect | null {
  const box = el.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return null;
  const style = getComputedStyle(el);
  return style.visibility === "hidden" || style.display === "none" ? null : box;
}

/** While a dialog is open, focus must stay inside it. */
function scope(): ParentNode {
  const dialogs = document.querySelectorAll<HTMLElement>("[role='dialog'][aria-modal='true']");
  return dialogs[dialogs.length - 1] ?? document;
}

function pickNext(from: HTMLElement, dir: Dir): HTMLElement | null {
  const origin = from.getBoundingClientRect();
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const el of scope().querySelectorAll<HTMLElement>(FOCUSABLE)) {
    if (el === from || el.closest(".skip-link, .sr-only")) continue;
    const box = visible(el);
    if (!box) continue;
    const score = scoreCandidate(origin, box, dir);
    if (score !== null && score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

function firstFocusable(): HTMLElement | null {
  const root = scope();
  const main = root === document ? document.querySelector("#main-content") : root;
  for (const el of (main ?? root).querySelectorAll<HTMLElement>(FOCUSABLE)) {
    if (!el.closest(".skip-link, .sr-only") && visible(el)) return el;
  }
  return null;
}

/** The control nearest to where focus was, for when the focused one has just gone (an answered word, a used clue). */
function nearestTo(origin: Box): HTMLElement | null {
  let best: HTMLElement | null = null;
  let bestDistance = Infinity;
  for (const el of scope().querySelectorAll<HTMLElement>(FOCUSABLE)) {
    if (el.closest(".skip-link, .sr-only, .desktop-rail")) continue;
    const box = visible(el);
    if (!box) continue;
    const distance = Math.hypot(box.left + box.width / 2 - origin.left - origin.width / 2, box.top + box.height / 2 - origin.top - origin.height / 2);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = el;
    }
  }
  return best;
}

type Field = Pick<HTMLElement, "tagName"> & { type?: string; value?: string; selectionStart?: number | null; selectionEnd?: number | null };

/**
 * True when an arrow key still has work to do inside a field. Everything else moves on, so a remote is
 * never trapped: dropdowns keep up and down once opened with OK, text keeps left and right, and long notes keep both
 * until the cursor reaches the start or end.
 */
export function fieldKeepsArrow(field: Field, dir: string, opened = false): boolean {
  const sideways = dir === "ArrowLeft" || dir === "ArrowRight";
  if (field.tagName === "SELECT") return opened && !sideways;
  if (field.tagName === "TEXTAREA") {
    const end = field.value?.length ?? 0;
    if (dir === "ArrowUp" || dir === "ArrowLeft") return (field.selectionStart ?? 0) > 0;
    return (field.selectionEnd ?? end) < end;
  }
  if (field.tagName !== "INPUT") return false;
  if (/^(?:checkbox|radio|button|submit)$/u.test(field.type ?? "text")) return false;
  if (field.type === "range") return sideways;
  if (field.type === "time" || field.type === "date") return sideways;
  return sideways && (field.value ?? "") !== "";
}

/** Arrow-key focus travel, Enter and Back for TV remotes. Inert on inputs so typing and selects keep working. */
export function enableDpadNavigation(): () => void {
  let last: { box: Box; path: string } | null = null;
  // Passing over a dropdown must not change it, so it only answers the arrows after OK is pressed.
  let opened: HTMLElement | null = null;
  const remember = (event: FocusEvent) => {
    opened = null;
    const box = (event.target as HTMLElement).getBoundingClientRect();
    last = { box: { left: box.left + window.scrollX, top: box.top + window.scrollY, width: box.width, height: box.height }, path: window.location.pathname };
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || !isTvDevice()) return;
    const active = document.activeElement as HTMLElement | null;
    const typing = active && /^(INPUT|TEXTAREA|SELECT)$/u.test(active.tagName);

    if (isBackKey(event) && !(typing && event.key === "Backspace")) {
      event.preventDefault();
      if (opened) {
        opened = null;
        return;
      }
      const modal = document.querySelector("[role='dialog']");
      if (modal) modal.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      else if (window.history.length > 1) window.history.back();
      return;
    }

    if (event.key === "Enter" && active?.tagName === "SELECT") {
      opened = opened === active ? null : active;
      return;
    }

    if (event.key === "Enter" && active?.getAttribute("role") === "button" && active.tagName !== "BUTTON") {
      event.preventDefault();
      active.click();
      return;
    }

    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    if (typing && fieldKeepsArrow(active as unknown as Field, event.key, opened === active)) return;
    const hasFocus = active && active !== document.body;
    const next = hasFocus
      ? pickNext(active, event.key as Dir)
      : last?.path === window.location.pathname
        ? nearestTo({ ...last.box, left: last.box.left - window.scrollX, top: last.box.top - window.scrollY })
        : firstFocusable();
    if (!next) return;
    event.preventDefault();
    next.focus({ preventScroll: true });
    // Held-down arrows outrun smooth scrolling, which left focus off the screen.
    next.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
  };
  window.addEventListener("keydown", onKey);
  window.addEventListener("focusin", remember);
  return () => {
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("focusin", remember);
  };
}
