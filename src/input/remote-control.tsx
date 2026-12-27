"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { pickInDirection, type Direction } from "@/input/spatial";

const KEYS: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};
// Tizen and webOS "Back" remote keys.
const BACK_CODES = new Set([10009, 461]);
const FOCUSABLE = "a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,[tabindex]:not([tabindex='-1'])";

function move(direction: Direction): boolean {
  const scope: ParentNode = document.querySelector("[data-focus-scope]") ?? document;
  const items = [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((item) => {
    const box = item.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && getComputedStyle(item).visibility !== "hidden";
  });
  if (items.length === 0) return false;
  const active = document.activeElement as HTMLElement | null;
  if (!active || !items.includes(active)) {
    (items.find((item) => item.dataset.autofocus !== undefined) ?? items[0]).focus();
    return true;
  }
  const others = items.filter((item) => item !== active);
  const index = pickInDirection(
    active.getBoundingClientRect(),
    others.map((item) => item.getBoundingClientRect()),
    direction,
  );
  if (index < 0) return false;
  others[index].focus();
  others[index].scrollIntoView({ block: "nearest", inline: "nearest" });
  return true;
}

/** Arrow-key and game-controller focus movement for TVs and keyboards. */
export function RemoteControl() {
  const router = useRouter();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (BACK_CODES.has(event.keyCode)) {
        event.preventDefault();
        router.back();
        return;
      }
      const direction = KEYS[event.key];
      if (!direction) return;
      const target = event.target as HTMLElement;
      const typing = target.matches("textarea,select,input:not([type=checkbox]):not([type=radio])");
      if (typing && (direction === "left" || direction === "right" || target.tagName === "SELECT")) return;
      if (move(direction)) event.preventDefault();
    };

    let frame = 0;
    let held = "";
    const poll = () => {
      const pad = navigator.getGamepads?.().find((item) => item);
      if (!pad) return;
      const pressed = (i: number) => pad.buttons[i]?.pressed;
      const now = pressed(12) ? "up" : pressed(13) ? "down" : pressed(14) ? "left" : pressed(15) ? "right" : pressed(0) ? "ok" : pressed(1) ? "back" : "";
      if (now && now !== held) {
        if (now === "ok") (document.activeElement as HTMLElement | null)?.click();
        else if (now === "back") router.back();
        else move(now as Direction);
      }
      held = now;
      frame = requestAnimationFrame(poll);
    };
    const onPad = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(poll);
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("gamepadconnected", onPad);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("gamepadconnected", onPad);
    };
  }, [router]);

  return null;
}
