const FOCUSABLE =
  "a[href], button:not([disabled]), select, input:not([type='hidden']), textarea, [role='button'], [tabindex]:not([tabindex='-1'])";

type Dir = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";

function visible(el: HTMLElement): DOMRect | null {
  const box = el.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return null;
  const style = getComputedStyle(el);
  return style.visibility === "hidden" || style.display === "none" ? null : box;
}

function pickNext(from: HTMLElement, dir: Dir): HTMLElement | null {
  const origin = from.getBoundingClientRect();
  const cx = origin.left + origin.width / 2;
  const cy = origin.top + origin.height / 2;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const el of document.querySelectorAll<HTMLElement>(FOCUSABLE)) {
    if (el === from) continue;
    const box = visible(el);
    if (!box) continue;
    const dx = box.left + box.width / 2 - cx;
    const dy = box.top + box.height / 2 - cy;
    const along = dir === "ArrowLeft" ? -dx : dir === "ArrowRight" ? dx : dir === "ArrowUp" ? -dy : dy;
    if (along <= 4) continue;
    const across = dir === "ArrowLeft" || dir === "ArrowRight" ? Math.abs(dy) : Math.abs(dx);
    const score = along + across * 2;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

/** Arrow-key focus travel for TV remotes; inert on inputs so typing and selects keep working. */
export function enableDpadNavigation(): () => void {
  const onKey = (event: KeyboardEvent) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (!window.matchMedia("(min-width: 1200px) and (hover: none), (min-width: 1200px) and (pointer: none)").matches) return;
    const active = document.activeElement as HTMLElement | null;
    if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return;
    const from = active && active !== document.body ? active : document.querySelector<HTMLElement>(FOCUSABLE);
    if (!from) return;
    const next = active && active !== document.body ? pickNext(from, event.key as Dir) : from;
    if (!next) return;
    event.preventDefault();
    next.focus({ preventScroll: false });
    next.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}
