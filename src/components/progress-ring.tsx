"use client";

import { motion } from "motion/react";
import { useMotionSettings } from "@/components/motion";
import { EASE_OUT } from "@/lib/motion";

export function ProgressRing({ value }: { value: number }) {
  const radius = 27;
  const circumference = 2 * Math.PI * radius;
  const { reduce } = useMotionSettings();
  return (
    <div className="progress-ring" role="img" aria-label={`${value}% of stories explored`}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={radius} className="progress-track" />
        <motion.circle
          cx="32"
          cy="32"
          r={radius}
          className="progress-value"
          strokeDasharray={circumference}
          initial={reduce ? false : { strokeDashoffset: circumference }}
          whileInView={{ strokeDashoffset: circumference - (value / 100) * circumference }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: reduce ? 0 : 0.9, ease: EASE_OUT }}
        />
      </svg>
      <span>{value}%</span>
    </div>
  );
}
