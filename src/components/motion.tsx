"use client";

import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  type HTMLMotionProps,
  type Variants,
} from "motion/react";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useProfile } from "@/components/profile-provider";
import { feedback, unlockAudio } from "@/lib/sfx";
import { enableDpadNavigation } from "@/lib/spatial-nav";
import { computeTier, isTvDevice, readDeviceHints, type MotionTier } from "@/lib/tier";
import { resolveTheme } from "@/lib/theme";
import { useStoredTheme } from "@/lib/use-theme";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

export function useMotionSettings() {
  const systemReduced = useReducedMotion();
  const { profile } = useProfile();
  const preference = profile?.motion ?? "system";
  const reduce = Boolean(
    systemReduced || preference === "reduced" || preference === "off",
  );
  return {
    preference,
    reduce,
    disabled: preference === "off",
  };
}

const subscribeNothing = () => () => {};

/** full = WebGL and particles, lite = CSS/SVG only, minimal = no motion. */
export function useMotionTier(): MotionTier {
  const { preference } = useMotionSettings();
  const systemReduced = Boolean(useReducedMotion());
  return useSyncExternalStore(
    subscribeNothing,
    () => computeTier({ preference, systemReduced, ...readDeviceHints() }),
    () => "lite" as MotionTier,
  );
}

export function MotionRoot({ children }: { children: ReactNode }) {
  const { reduce, preference } = useMotionSettings();
  const tier = useMotionTier();
  const { profile } = useProfile();
  const tradition = profile?.tradition;

  useEffect(() => {
    document.documentElement.dataset.motion = preference;
    return () => {
      delete document.documentElement.dataset.motion;
    };
  }, [preference]);

  const profileTheme = profile?.theme;
  const storedTheme = useStoredTheme();
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const theme = resolveTheme(storedTheme, profileTheme, media.matches);
      root.dataset.theme = theme;
      root.style.colorScheme = theme === "day" ? "light" : "dark";
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [storedTheme, profileTheme]);
  const { reading, contrast, locale, ageId } = profile ?? {};
  useEffect(() => {
    const root = document.documentElement;
    if (isTvDevice()) root.dataset.tv = "true";
    return () => {
      delete root.dataset.tv;
    };
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    const data: Record<string, string | undefined> = { reading, contrast, world: ageId };
    for (const [key, value] of Object.entries(data)) {
      if (value) root.dataset[key] = value;
    }
    root.lang = locale ?? "en";
    return () => {
      for (const key of Object.keys(data)) delete root.dataset[key];
      root.lang = "en";
    };
  }, [reading, contrast, locale, ageId]);

  useEffect(() => {
    document.documentElement.dataset.tier = tier;
    return () => {
      delete document.documentElement.dataset.tier;
    };
  }, [tier]);

  useEffect(() => {
    const unlock = () => unlockAudio();
    const tap = (event: PointerEvent) => {
      const target = (event.target as Element | null)?.closest(
        "button, a[href], [role='button'], .bottom-nav a",
      );
      if (target && !target.hasAttribute("disabled")) feedback("tap");
    };
    window.addEventListener("pointerdown", unlock, { once: true, passive: true });
    window.addEventListener("keydown", unlock, { once: true, passive: true });
    document.addEventListener("pointerdown", tap, { passive: true });
    const stopDpad = enableDpadNavigation();
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      document.removeEventListener("pointerdown", tap);
      stopDpad();
    };
  }, []);

  useEffect(() => {
    if (!tradition) return;
    document.documentElement.dataset.tradition = tradition;
    return () => {
      delete document.documentElement.dataset.tradition;
    };
  }, [tradition]);

  useEffect(() => {
    const track = (event: PointerEvent) => {
      const button = (event.target as Element | null)?.closest<HTMLElement>(".button");
      if (!button) return;
      const box = button.getBoundingClientRect();
      button.style.setProperty("--px", `${event.clientX - box.left}px`);
      button.style.setProperty("--py", `${event.clientY - box.top}px`);
    };
    document.addEventListener("pointermove", track, { passive: true });
    return () => document.removeEventListener("pointermove", track);
  }, []);

  return (
    <MotionConfig reducedMotion={reduce ? "always" : "user"}>
      {children}
    </MotionConfig>
  );
}

export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { reduce, disabled } = useMotionSettings();

  return (
    // Entrance only: a leaving page would already hold the next route, mounting every screen twice.
    // The presence wrapper only keeps the very first screen still, entrance animations included.
    <AnimatePresence initial={false}>
      <Fragment key="page">
        <motion.div
          key={pathname}
          initial={reduce || disabled ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0 : 0.32, ease: EASE }}
        >
          {children}
        </motion.div>
      </Fragment>
    </AnimatePresence>
  );
}

export function Reveal({
  children,
  delay = 0,
  className,
  y = 18,
  once = true,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  y?: number;
  once?: boolean;
}) {
  const { reduce, disabled } = useMotionSettings();
  return (
    <motion.div
      className={className}
      initial={reduce || disabled ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount: 0.18 }}
      transition={{ duration: reduce ? 0 : 0.55, delay: reduce ? 0 : delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

const staggerContainer = (stagger: number): Variants => ({
  hidden: {},
  visible: {
    transition: { staggerChildren: stagger, delayChildren: 0.04 },
  },
});

const staggerItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.48, ease: EASE },
  },
};

export function Stagger({
  children,
  className,
  stagger = 0.055,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delay?: number;
}) {
  const { reduce, disabled } = useMotionSettings();
  return (
    <motion.div
      className={className}
      variants={staggerContainer(stagger)}
      initial={reduce || disabled ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      transition={{ delayChildren: delay }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  ...props
}: { children: ReactNode; className?: string } & HTMLMotionProps<"div">) {
  const { reduce, disabled } = useMotionSettings();
  return (
    <motion.div
      className={className}
      variants={reduce || disabled ? undefined : staggerItem}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function FadeSwap({
  children,
  className,
  swapKey,
}: {
  children: ReactNode;
  className?: string;
  swapKey: string | number;
}) {
  const { reduce, disabled } = useMotionSettings();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={swapKey}
        className={className}
        initial={reduce || disabled ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduce || disabled ? undefined : { opacity: 0, y: -5 }}
        transition={{ duration: reduce ? 0 : 0.22, ease: EASE }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function Presence({
  show,
  children,
  className,
}: {
  show: boolean;
  children: ReactNode;
  className?: string;
}) {
  const { reduce, disabled } = useMotionSettings();
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          className={className}
          initial={reduce || disabled ? false : { opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce || disabled ? undefined : { opacity: 0, y: -4, scale: 0.98 }}
          transition={{ duration: reduce ? 0 : 0.2, ease: EASE }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Pressable({
  children,
  className,
  ...props
}: HTMLMotionProps<"button"> & { children: ReactNode; className?: string }) {
  const { reduce, disabled } = useMotionSettings();
  return (
    <motion.button
      className={cn(className)}
      whileHover={reduce || disabled || props.disabled ? undefined : { y: -2 }}
      whileTap={reduce || disabled || props.disabled ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.16, ease: EASE }}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export function ReadingProgress() {
  const { reduce } = useMotionSettings();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      className="reading-progress"
      style={{ scaleX: reduce ? scrollYProgress : scaleX }}
      aria-hidden="true"
    />
  );
}

