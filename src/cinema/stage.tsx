"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useMotionTier } from "@/components/motion";
import { hasWebGL2, isTvDevice } from "@/lib/tier";
import { backdropFor } from "@/cinema/backdrops";
import type { CinemaEngine, Quality } from "@/cinema/engine";
import { setStageControl, setStageLive, useFeature } from "@/cinema/store";

const noop = () => () => {};

function firstQuality(): Quality {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  if (isTvDevice() || cores <= 4) return "low";
  if (window.matchMedia("(pointer: coarse)").matches || cores < 8 || (nav.deviceMemory ?? 8) < 8) return "medium";
  return "high";
}

export function useDarkTheme(): boolean {
  return useSyncExternalStore(
    (listener) => {
      const observer = new MutationObserver(listener);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      return () => observer.disconnect();
    },
    () => ["night", "bedtime"].includes(document.documentElement.dataset.theme ?? ""),
    () => false,
  );
}

/** One shared 3D stage behind every screen. Devices that cannot run it keep the illustrated design. */
export function CinemaStage() {
  const tier = useMotionTier();
  const webgl = useSyncExternalStore(noop, hasWebGL2, () => false);
  const tv = useSyncExternalStore(noop, isTvDevice, () => false);
  const pathname = usePathname();
  const dark = useDarkTheme();
  const hour = useSyncExternalStore(noop, () => new Date().getHours(), () => 12);
  const feature = useFeature();
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<CinemaEngine | null>(null);
  const [quality, setQuality] = useState<Quality | "off" | null>(null);
  const [ready, setReady] = useState(0);
  const [visible, setVisible] = useState(false);
  const allowed = webgl && (tier === "full" || (tier === "lite" && tv)) && quality !== "off";
  const place = backdropFor(pathname, dark, hour);
  const scene = feature ?? place;
  const film = feature?.film ?? false;
  const sceneKey = scene.key;

  useEffect(() => {
    if (!allowed) return;
    let cancelled = false;
    let made: CinemaEngine | null = null;
    // Wait until the page itself is usable before loading the 3D engine.
    const start = window.setTimeout(() => {
      void import("@/cinema/engine")
        .then(({ CinemaEngine: Engine }) => {
          if (cancelled || !host.current) return;
          const level = quality ?? firstQuality();
          made = new Engine(
            host.current,
            level,
            () => setQuality(level === "high" ? "medium" : level === "medium" ? "low" : "off"),
            () => setQuality("off"),
          );
          const active = made;
          engine.current = active;
          setStageControl({ turn: active.turn.bind(active), watchPins: (watch) => { active.onPins = watch; } });
          setReady((value) => value + 1);
        })
        .catch((error: unknown) => {
          console.warn("3D stage unavailable", error);
          setQuality("off");
        });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(start);
      made?.dispose();
      engine.current = null;
      setStageControl(null);
      setStageLive(false);
      setVisible(false);
      delete document.documentElement.dataset.cinema;
      delete document.documentElement.dataset.sky;
    };
  }, [allowed, quality]);

  const latest = useRef(scene);
  useEffect(() => {
    latest.current = scene;
  });

  useEffect(() => {
    if (!ready || !engine.current) return;
    const hide = window.setTimeout(() => setVisible(false), 0);
    // Fade out, swap the set, fade back in.
    let stale = false;
    const swap = window.setTimeout(async () => {
      try {
        const shown = await engine.current?.setScene(latest.current.spec, sceneKey);
        if (stale || !shown) return;
        engine.current?.setShot(latest.current.shot, true);
      } catch (error) {
        if (stale) return;
        console.warn("3D stage unavailable", error);
        setQuality("off");
        return;
      }
      document.documentElement.dataset.cinema = "on";
      document.documentElement.dataset.sky = latest.current.spec.sky;
      setStageLive(true);
      setVisible(true);
    }, 260);
    return () => {
      stale = true;
      window.clearTimeout(hide);
      window.clearTimeout(swap);
    };
  }, [ready, sceneKey]);

  const { move, prop, figure } = scene.shot;
  useEffect(() => {
    engine.current?.setShot({ move, prop, figure }, film);
  }, [move, prop, figure, film, ready]);

  useEffect(() => {
    engine.current?.setMode({ ambient: !film, still: false });
  }, [film, ready]);

  const sound = feature?.sound ?? "off";
  useEffect(() => engine.current?.setSound(sound), [sound, ready]);
  const calm = feature?.calm ?? false;
  useEffect(() => {
    engine.current?.setCalm(calm);
    if (calm) document.documentElement.dataset.sky = "gold";
  }, [calm, ready]);

  return (
    <div className="cinema-stage" data-visible={visible || undefined} data-mode={film ? "film" : feature ? "feature" : "ambient"} aria-hidden="true">
      <div ref={host} className="cinema-canvas" />
      <div className="cinema-scrim" />
    </div>
  );
}
