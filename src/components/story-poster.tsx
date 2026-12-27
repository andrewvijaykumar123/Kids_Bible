"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The 3D poster rendered for a story by scripts/build-posters.mjs, with the drawing as a fallback. */
export function StoryPoster({
  slug,
  title,
  className,
  priority = false,
  fallback = null,
}: {
  slug: string;
  title: string;
  className?: string;
  priority?: boolean;
  fallback?: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return (
    <div className={cn("story-poster", className)}>
      {/* Already sized and compressed, so the image optimiser would only add work. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/posters/${slug}.webp`}
        alt={`Scene from ${title}`}
        width={640}
        height={400}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
