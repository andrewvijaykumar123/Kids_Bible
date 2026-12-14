"use client";

import { motion, type TargetAndTransition } from "motion/react";
import { useEffect, useSyncExternalStore } from "react";
import { useMotionTier } from "@/components/motion";
import { emitMascot, getMascotMood, subscribeMascot, type MascotMood } from "@/lib/mascot-bus";

const BODY: Record<MascotMood, TargetAndTransition> = {
  idle: { y: [0, -3, 0], rotate: 0, transition: { duration: 3.2, repeat: Infinity, ease: "easeInOut" } },
  wave: { y: [0, -6, 0], rotate: [0, -4, 4, 0], transition: { duration: 0.9, repeat: 1 } },
  cheer: { y: [0, -22, 0, -14, 0], scale: [1, 1.08, 1], transition: { duration: 1, repeat: 1 } },
  think: { rotate: [0, -6, -6, 0], y: 0, transition: { duration: 1.6 } },
  sleep: { y: [2, 4, 2], rotate: 4, transition: { duration: 4, repeat: Infinity, ease: "easeInOut" } },
  point: { x: [0, 5, 0], transition: { duration: 0.8, repeat: 2 } },
  read: { y: [0, -2, 0], transition: { duration: 2.4, repeat: Infinity, ease: "easeInOut" } },
};

/** A gentle lamb that reacts to what the child does. Swap this body for a Rive state machine later; the bus API stays. */
export function Mascot() {
  const tier = useMotionTier();
  const mood = useSyncExternalStore(subscribeMascot, getMascotMood, () => "idle" as MascotMood);

  useEffect(() => {
    emitMascot("wave");
    let idle: ReturnType<typeof setTimeout>;
    const arm = () => {
      clearTimeout(idle);
      if (getMascotMood() === "sleep") emitMascot("wave");
      idle = setTimeout(() => emitMascot("sleep"), 30000);
    };
    arm();
    window.addEventListener("pointerdown", arm, { passive: true });
    window.addEventListener("keydown", arm, { passive: true });
    return () => {
      clearTimeout(idle);
      window.removeEventListener("pointerdown", arm);
      window.removeEventListener("keydown", arm);
    };
  }, []);

  if (tier === "minimal") return null;
  const eyesClosed = mood === "sleep";

  return (
    <div className="mascot" data-mood={mood} aria-hidden="true">
      <motion.svg key={mood} viewBox="0 0 120 120" animate={BODY[mood]}>
        <ellipse cx="60" cy="108" rx="30" ry="5" className="mascot-shadow" />
        <g className="mascot-wool">
          <circle cx="40" cy="70" r="20" />
          <circle cx="60" cy="62" r="24" />
          <circle cx="80" cy="70" r="20" />
          <circle cx="50" cy="86" r="16" />
          <circle cx="72" cy="86" r="16" />
        </g>
        <path d="M44 96v10M76 96v10" className="mascot-leg" />
        <ellipse cx="60" cy="58" rx="19" ry="17" className="mascot-face" />
        <ellipse cx="39" cy="52" rx="7" ry="4" className="mascot-ear" transform="rotate(-20 39 52)" />
        <ellipse cx="81" cy="52" rx="7" ry="4" className="mascot-ear" transform="rotate(20 81 52)" />
        {eyesClosed ? (
          <path d="M49 58q4 3 8 0M63 58q4 3 8 0" className="mascot-lid" />
        ) : (
          <g className="mascot-eyes">
            <circle cx="53" cy="57" r="2.6" />
            <circle cx="67" cy="57" r="2.6" />
          </g>
        )}
        <path d={mood === "think" ? "M55 67h10" : "M54 65q6 6 12 0"} className="mascot-smile" />
        {mood === "cheer" && <path d="M22 30l4 8 8 4-8 4-4 8-4-8-8-4 8-4zM98 24l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" className="mascot-spark" />}
        {mood === "read" && <rect x="48" y="84" width="24" height="16" rx="2" className="mascot-book" />}
        {mood === "sleep" && <text x="86" y="34" className="mascot-z">z</text>}
      </motion.svg>
    </div>
  );
}
