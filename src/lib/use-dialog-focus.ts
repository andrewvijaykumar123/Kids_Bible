import { useEffect, type RefObject } from "react";
import { resting } from "@/lib/limits";

/** Keeps Tab inside an open dialog and gives focus back to whatever opened it. */
export function useDialogFocus(ref: RefObject<HTMLElement | null>, open = true): void {
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !ref.current) return;
      // With one dialog over another, only the top one holds the keyboard.
      const top = [...document.querySelectorAll('[aria-modal="true"]')].at(-1);
      if (top && top !== ref.current && !ref.current.contains(top) && !top.contains(ref.current)) return;
      const items = [...ref.current.querySelectorAll<HTMLElement>("button:not(:disabled),input,select,textarea,a[href]")].filter((item) => item.offsetParent);
      const edge = event.shiftKey ? items[0] : items.at(-1);
      if (ref.current.contains(document.activeElement) && document.activeElement !== edge) return;
      event.preventDefault();
      (event.shiftKey ? items.at(-1) : items[0])?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (before?.isConnected && !(resting() && !before.closest(".rest-gate"))) before.focus();
    };
  }, [ref, open]);
}
