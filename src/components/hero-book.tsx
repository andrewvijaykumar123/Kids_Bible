"use client";

import dynamic from "next/dynamic";
import { useMotionTier } from "@/components/motion";
import { hasWebGL2 } from "@/lib/tier";
import { useSyncExternalStore } from "react";

const BookScene = dynamic(() => import("@/components/book-scene"), { ssr: false });
const noop = () => () => {};

/** Loads three.js only on capable devices; everyone else keeps the CSS/SVG experience. */
export function HeroBook() {
  const tier = useMotionTier();
  const webgl = useSyncExternalStore(noop, hasWebGL2, () => false);
  if (tier !== "full" || !webgl) return null;
  return <BookScene />;
}
