"use client";

import { RotateCcw, RotateCw, X, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { REST_EVENT, resting } from "@/lib/limits";
import { createPortal } from "react-dom";
import type { SceneSpec } from "@/components/scene/spec";
import { setFeature, stageControl } from "@/cinema/store";
import { PROP_FACTS } from "@/content/prop-facts";
import { isBackKey } from "@/lib/spatial-nav";
import { isSoundOn } from "@/lib/sfx";

/** Step inside a story: turn the scene by hand and tap the lights to learn about each thing. */
export function SceneExplorer({ slug, title, spec, onClose }: { slug: string; title: string; spec: SceneSpec; onClose: () => void }) {
  const [open, setOpen] = useState<number | undefined>();
  const root = useRef<HTMLDivElement>(null);
  const pins = useRef<HTMLDivElement>(null);
  const fact = open === undefined ? null : PROP_FACTS[spec.props[open]];

  useEffect(() => {
    if (resting()) onClose();
    window.addEventListener(REST_EVENT, onClose);
    return () => window.removeEventListener(REST_EVENT, onClose);
  }, [onClose]);

  useEffect(() => {
    setFeature({ spec, key: slug, shot: { move: "free", prop: open }, film: true, sound: isSoundOn() ? "full" : "off" });
  }, [spec, slug, open]);

  useEffect(() => {
    const html = document.documentElement;
    const before = document.activeElement as HTMLElement | null;
    html.dataset.film = "on";
    root.current?.querySelector("button")?.focus();
    stageControl()?.watchPins((list) => {
      list.forEach((pin, i) => {
        const element = pins.current?.children[i] as HTMLElement | undefined;
        if (!element) return;
        element.style.left = `${pin.x * 100}%`;
        element.style.top = `${pin.y * 100}%`;
        element.style.visibility = pin.shown ? "" : "hidden";
      });
    });
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" || isBackKey(event)) {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      } else if (event.key === "Tab") {
        const items = [...(root.current?.querySelectorAll<HTMLElement>("button") ?? [])].filter((item) => item.style.visibility !== "hidden");
        const edge = event.shiftKey ? items[0] : items.at(-1);
        if (document.activeElement === edge) {
          event.preventDefault();
          (event.shiftKey ? items.at(-1) : items[0])?.focus();
        }
      }
    };
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      stageControl()?.watchPins(null);
      delete html.dataset.film;
      if (!resting()) before?.focus?.();
    };
  }, [onClose]);

  // One finger or the mouse turns the scene; two fingers or the wheel move closer.
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const spread = () => {
    const [a, b] = [...fingers.current.values()];
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const drag = (event: React.PointerEvent) => {
    const last = fingers.current.get(event.pointerId);
    if (!last) return;
    const before = spread();
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const after = spread();
    if (before && after) stageControl()?.turn(0, 0, (after - before) / 260);
    else stageControl()?.turn((last.x - event.clientX) * 0.0055, (event.clientY - last.y) * 0.0035, 0);
  };
  const lift = (event: React.PointerEvent) => fingers.current.delete(event.pointerId);

  return createPortal(
    <div ref={root} className="film explorer" role="dialog" aria-modal="true" aria-label={`Inside ${title}`}>
      <div
        className="explorer-touch"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        }}
        onPointerMove={drag}
        onPointerUp={lift}
        onPointerCancel={lift}
        onWheel={(event) => stageControl()?.turn(0, 0, -event.deltaY * 0.0008)}
      />
      <header className="film-top">
        <button type="button" className="film-button" onClick={onClose} aria-label="Leave the scene"><X size={22} /></button>
        <p>{title}<small>{spec.props.length ? "Drag to look around. Tap a light to learn more." : "Drag to look around."}</small></p>
      </header>
      <div ref={pins}>
        {spec.props.map((id, i) => (
          <button key={`${id}-${i}`} type="button" className="explorer-pin" aria-pressed={open === i} aria-label={PROP_FACTS[id].label} style={{ visibility: "hidden" }} onClick={() => setOpen(open === i ? undefined : i)} />
        ))}
      </div>
      <div className="film-bottom">
        <div aria-live="polite">
          {fact && <p className="film-caption"><strong>{fact.label}.</strong> {fact.fact} <small>{fact.reference}</small></p>}
        </div>
        <div className="film-controls">
          <button type="button" className="film-button" aria-label="Turn left" onClick={() => stageControl()?.turn(-0.5, 0, 0)}><RotateCcw size={20} /></button>
          <button type="button" className="film-button" aria-label="Move closer" onClick={() => stageControl()?.turn(0, 0, 0.18)}><ZoomIn size={20} /></button>
          <button type="button" className="film-button" aria-label="Move back" onClick={() => stageControl()?.turn(0, 0, -0.18)}><ZoomOut size={20} /></button>
          <button type="button" className="film-button" aria-label="Turn right" onClick={() => stageControl()?.turn(0.5, 0, 0)}><RotateCw size={20} /></button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
