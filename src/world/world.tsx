"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Component, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { playAmbience } from "@/lib/sound";
import { useSettings } from "@/lib/settings";
import { placeFor } from "@/scenes/places";
import { chooseTier, detectHints, lowerTier, type Tier } from "@/world/quality";
import { useSceneOverride } from "@/world/store";

const WorldCanvas = dynamic(() => import("@/world/canvas"), { ssr: false });

let detected: Tier | null = null;
const detect = () => (detected ??= chooseTier(detectHints()));
const never = () => () => {};

class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The single living backdrop shared by every screen. */
export function World() {
  const pathname = usePathname();
  const settings = useSettings();
  const override = useSceneOverride();
  const auto = useSyncExternalStore(never, detect, () => null);
  const [dropped, setDropped] = useState<Tier | null>(null);
  const [touched, setTouched] = useState(false);

  const place = useMemo(
    () => placeFor(pathname, typeof window === "undefined" ? 12 : new Date().getHours(), settings.bedtime),
    [pathname, settings.bedtime],
  );
  const scene = override ?? place;
  const tier = settings.quality === "auto" ? (dropped ?? auto) : auto === "still" ? "still" : settings.quality;
  const calm =
    settings.reducedMotion ||
    (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // Browsers only allow sound after the first tap or key press.
  useEffect(() => {
    const unlock = () => setTouched(true);
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    playAmbience(touched && settings.ambience ? (scene.sound ?? "none") : "none");
  }, [touched, settings.ambience, scene.sound]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.contrast = settings.highContrast ? "high" : "";
    root.dataset.easyRead = settings.easyRead ? "on" : "";
    root.dataset.bedtime = settings.bedtime ? "on" : "";
    root.dataset.motion = settings.reducedMotion ? "reduced" : "";
  }, [settings]);

  return (
    <div className={`world world-${scene.sky}`} aria-hidden="true">
      {tier && tier !== "still" && (
        <Fallback>
          <WorldCanvas
            scene={scene}
            tier={tier}
            reducedMotion={calm}
            onSlow={() => setDropped(lowerTier(tier))}
            onLost={() => setDropped("still")}
          />
        </Fallback>
      )}
    </div>
  );
}
