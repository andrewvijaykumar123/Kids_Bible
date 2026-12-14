"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import type { Story } from "@/content/types";
import { cn } from "@/lib/utils";

export function StoryArtwork({
  art,
  title,
  className,
  priority = false,
  interactive = priority,
  beat = 0,
}: {
  art: Story["art"];
  title: string;
  className?: string;
  priority?: boolean;
  interactive?: boolean;
  /** Story page index; moves the sun and lights so the scene changes as the story unfolds. */
  beat?: number;
}) {
  const artworkRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!interactive) return;
    const node = artworkRef.current;
    const onTilt = (event: DeviceOrientationEvent) => {
      if (event.gamma === null || event.beta === null) return;
      const x = Math.max(-1, Math.min(1, event.gamma / 30));
      const y = Math.max(-1, Math.min(1, (event.beta - 45) / 30));
      node?.style.setProperty("--scene-x", x.toFixed(3));
      node?.style.setProperty("--scene-y", y.toFixed(3));
    };
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    window.addEventListener("deviceorientation", onTilt, { passive: true });
    return () => window.removeEventListener("deviceorientation", onTilt);
  }, [interactive]);

  const trackPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || !artworkRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2));
    const y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2));
    artworkRef.current.style.setProperty("--scene-x", x.toFixed(3));
    artworkRef.current.style.setProperty("--scene-y", y.toFixed(3));
  };

  const resetPointer = () => {
    artworkRef.current?.style.setProperty("--scene-x", "0");
    artworkRef.current?.style.setProperty("--scene-y", "0");
  };

  return (
    <div
      ref={artworkRef}
      className={cn("story-artwork", `art-${art}`, className)}
      data-art={art}
      data-interactive={interactive ? "true" : undefined}
      data-beat={beat % 4}
      onPointerMove={trackPointer}
      onPointerLeave={resetPointer}
    >
      <svg
        viewBox="0 0 760 430"
        role="img"
        aria-label={`Illustration for ${title}`}
        preserveAspectRatio="xMidYMid slice"
        {...(priority ? { fetchPriority: "high" as const } : {})}
      >
        <defs>
          <linearGradient id={`sky-${art}`} x1="0" y1="0" x2="0.9" y2="1">
            <stop offset="0%" className="art-sky-top" />
            <stop offset="100%" className="art-sky-bottom" />
          </linearGradient>
          <radialGradient id={`halo-${art}`}>
            <stop offset="0%" className="art-halo-inner" />
            <stop offset="100%" className="art-halo-outer" />
          </radialGradient>
          <linearGradient id={`hill-${art}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" className="art-hill-top" />
            <stop offset="100%" className="art-hill-bottom" />
          </linearGradient>
        </defs>

        <rect width="760" height="430" fill={`url(#sky-${art})`} />
        <circle cx="560" cy="116" r="150" fill={`url(#halo-${art})`} />
        <circle cx="560" cy="116" r="54" className="art-sun" />
        <g className="art-stars">
          <circle cx="122" cy="78" r="2.4" />
          <circle cx="230" cy="126" r="1.7" />
          <circle cx="365" cy="64" r="2" />
          <circle cx="680" cy="218" r="1.6" />
          <path d="M295 105l2.6 6 6 2.6-6 2.6-2.6 6-2.6-6-6-2.6 6-2.6 2.6-6Z" />
        </g>
        <g className="art-clouds">
          <ellipse cx="180" cy="165" rx="76" ry="18" />
          <ellipse cx="688" cy="146" rx="58" ry="13" />
        </g>
        <path
          d="M-30 332C74 244 169 250 260 300c86 47 164 21 247-27 106-61 203-28 283 34v153H-30V332Z"
          className="art-hill-back"
        />
        <path
          d="M-30 385c103-80 195-83 299-21 98 58 195 57 293-13 90-65 178-49 228-5v114H-30V385Z"
          fill={`url(#hill-${art})`}
        />
        <path d="M355 430c6-67 29-110 74-130 44 20 66 63 72 130H355Z" className="art-path" />

        {art === "creation" && (
          <g className="art-scene scene-creation">
            <path d="M137 329c2-55-11-98-39-129M145 331c26-49 51-74 83-89M674 333c-6-51 7-91 36-122M663 334c-25-42-49-61-75-70" className="art-trunk" />
            <g className="art-leaves">
              <ellipse cx="91" cy="177" rx="42" ry="24" transform="rotate(-28 91 177)" />
              <ellipse cx="223" cy="225" rx="46" ry="25" transform="rotate(19 223 225)" />
              <ellipse cx="714" cy="188" rx="43" ry="22" transform="rotate(28 714 188)" />
              <ellipse cx="589" cy="250" rx="41" ry="22" transform="rotate(-20 589 250)" />
            </g>
            <g className="art-birds">
              <path d="M378 138c11-12 21-12 31 0 11-12 21-12 31 0" />
              <path d="M454 105c8-9 16-9 24 0 8-9 16-9 24 0" />
            </g>
            <g className="art-flowers">
              <circle cx="276" cy="355" r="6" />
              <circle cx="486" cy="361" r="5" />
              <circle cx="541" cy="340" r="4" />
            </g>
          </g>
        )}

        {art === "shepherd" && (
          <g className="art-scene scene-shepherd">
            <path d="M438 156c-22 55 26 103 50 149" className="art-staff" />
            <circle cx="436" cy="143" r="15" className="art-person" />
            <path d="M424 163c12-8 24-7 35 3l10 77h-53l8-80Z" className="art-person" />
            <path d="M426 241l-17 62M450 241l20 60" className="art-person-stroke" />
            <ellipse cx="303" cy="305" rx="45" ry="26" className="art-sheep" />
            <circle cx="265" cy="297" r="17" className="art-sheep-head" />
            <ellipse cx="528" cy="332" rx="37" ry="21" className="art-sheep" />
            <circle cx="496" cy="326" r="14" className="art-sheep-head" />
            <path d="M290 330v20M318 329v20M519 351v17M540 350v16" className="art-person-stroke" />
          </g>
        )}

        {art === "giant" && (
          <g className="art-scene scene-giant">
            <path d="M516 147c-3 64 29 127 15 190l47 9c21-77-3-141-4-203l-58 4Z" className="art-giant-shadow" />
            <circle cx="547" cy="111" r="38" className="art-giant-shadow" />
            <path d="M245 156l-8 91M264 156l8 91" className="art-person-stroke" />
            <circle cx="255" cy="137" r="13" className="art-person-light" />
            <path d="M241 155c9-7 20-7 29 0l8 72h-46l9-72Z" className="art-person-light" />
            <path d="M249 227l-12 53M263 227l15 52" className="art-person-stroke" />
            <path d="M291 178c35 16 54 45 63 86" className="art-sling" />
            <circle cx="352" cy="267" r="8" className="art-stone" />
          </g>
        )}

        {art === "storm" && (
          <g className="art-scene scene-storm">
            <path d="M177 108c19-24 53-26 74-4 21-18 60-10 68 17 22-7 47 6 50 29H163c-4-18 1-31 14-42Z" className="art-storm-cloud" />
            <path d="M610 188c17-21 47-22 65-4 19-15 51-8 58 15 21-6 42 5 44 25H595c-4-16 1-27 15-36Z" className="art-storm-cloud" />
            <path d="M280 203l-23 53h28l-16 45 58-70h-30l18-28" className="art-lightning" />
            <path d="M310 323h145l-23 59H334l-24-59Z" className="art-boat" />
            <path d="M382 322V221l65 98" className="art-sail" />
            <path d="M79 353c32-23 65-23 98 0 33-23 66-23 99 0 33-23 66-23 99 0 33-23 66-23 99 0 33-23 66-23 99 0 33-23 66-23 99 0" className="art-waves" />
            <path d="M40 391c32-19 65-19 98 0 33-19 66-19 99 0 33-19 66-19 99 0 33-19 66-19 99 0 33-19 66-19 99 0 33-19 66-19 99 0 33-19 66-19 99 0" className="art-waves art-waves-two" />
          </g>
        )}

        {art === "neighbour" && (
          <g className="art-scene scene-neighbour">
            <path d="M220 394c82-84 145-127 234-172" className="art-road" />
            <circle cx="322" cy="190" r="17" className="art-person-light" />
            <path d="M309 211c10-9 23-9 33 1l10 78h-51l8-79Z" className="art-person-light" />
            <path d="M421 209c-13 3-20 12-19 27l5 70h55l-15-87c-2-11-11-15-26-10Z" className="art-person-warm" />
            <circle cx="422" cy="187" r="16" className="art-person-warm" />
            <path d="M380 236c-36 5-49 26-44 57" className="art-helping-hand" />
            <path d="M550 365c-12-36-2-65 29-86M526 300c23-10 45-6 66 9" className="art-tree-small" />
            <circle cx="568" cy="279" r="18" className="art-tree-small" />
          </g>
        )}

        {art === "tomb" && (
          <g className="art-scene scene-tomb">
            <path d="M272 382V236c0-63 49-111 108-111s108 48 108 111v146H272Z" className="art-tomb-mound" />
            <path d="M335 382V266c0-51 19-82 45-82s45 31 45 82v116H335Z" className="art-tomb-door" />
            <ellipse cx="451" cy="373" rx="65" ry="42" className="art-stone-rolled" />
            <path d="M614 154l9 21 21 9-21 9-9 21-9-21-21-9 21-9 9-21Z" className="art-star-bright" />
            <path d="M171 365c14-59 0-106-28-150M170 365c33-46 62-66 97-82" className="art-tree-small" />
            <circle cx="131" cy="205" r="20" className="art-tree-small" />
            <circle cx="277" cy="274" r="16" className="art-tree-small" />
          </g>
        )}

        {art === "storm" && (
          <g className="art-rain">
            {Array.from({ length: 14 }, (_, i) => (
              <path key={i} d={`M${60 + i * 52} -20l-8 26`} style={{ animationDelay: `${(i % 5) * -0.28}s` }} />
            ))}
          </g>
        )}

        <g className="art-fireflies">
          <circle cx="81" cy="258" r="2.5" />
          <circle cx="196" cy="289" r="2" />
          <circle cx="672" cy="300" r="2.3" />
          <circle cx="598" cy="264" r="1.8" />
        </g>
      </svg>
    </div>
  );
}
