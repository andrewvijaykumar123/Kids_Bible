"use client";

import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { FigKind, Land, PropId, SceneSpec } from "./spec";

const W = "#fff7e6";
const WOOD = "#8a5a2b";
const GOLD = "#f2c14e";

const PROPS: Record<PropId, ReactNode> = {
  ark: <><path d="M8 62H92L80 88H20Z" fill={WOOD} /><rect x="30" y="38" width="40" height="26" fill="#a9763f" /><path d="M26 38 50 20 74 38Z" fill="#6f4520" /><circle cx="50" cy="52" r="6" fill={W} /></>,
  rainbow: <g fill="none" strokeWidth="7"><path d="M4 92A46 46 0 0 1 96 92" stroke="#d9534f" /><path d="M11 92A39 39 0 0 1 89 92" stroke={GOLD} /><path d="M18 92A32 32 0 0 1 82 92" stroke="#5cb85c" /><path d="M25 92A25 25 0 0 1 75 92" stroke="#4a8fd4" /></g>,
  tablets: <><rect x="14" y="14" width="34" height="76" rx="16" fill="#cfd3d8" /><rect x="52" y="14" width="34" height="76" rx="16" fill="#dfe3e8" /><path d="M24 40h14M24 52h14M24 64h14M62 40h14M62 52h14M62 64h14" stroke="#7b8794" strokeWidth="3" /></>,
  staff: <><path d="M40 96 60 12" stroke={WOOD} strokeWidth="7" strokeLinecap="round" /><path d="M60 12q22-6 16 16" fill="none" stroke={WOOD} strokeWidth="7" strokeLinecap="round" /></>,
  harp: <><path d="M26 92V28Q26 8 52 10Q80 12 70 42L48 92Z" fill="none" stroke={GOLD} strokeWidth="7" strokeLinejoin="round" /><path d="M36 30 36 84M46 22 46 80M56 18 56 72M64 24 62 62" stroke={W} strokeWidth="2.5" /></>,
  sling: <><path d="M16 70Q50 6 84 70" fill="none" stroke={WOOD} strokeWidth="5" /><circle cx="50" cy="38" r="10" fill="#8d99a6" /></>,
  boat: <><path d="M4 66H96L80 92H20Z" fill={WOOD} /><path d="M50 10V66" stroke="#6f4520" strokeWidth="5" /><path d="M55 14V60H88Z" fill={W} /></>,
  cross: <><rect x="43" y="8" width="14" height="86" fill={WOOD} /><rect x="22" y="28" width="56" height="13" fill={WOOD} /></>,
  crown: <><path d="M10 80 16 28 36 52 50 20 64 52 84 28 90 80Z" fill={GOLD} /><rect x="10" y="78" width="80" height="12" rx="3" fill="#d9a526" /><circle cx="50" cy="26" r="5" fill="#d9534f" /></>,
  star: <path d="M50 4 61 38 96 38 68 58 79 94 50 72 21 94 32 58 4 38 39 38Z" fill={GOLD} />,
  manger: <><path d="M8 58H92L78 92H22Z" fill={WOOD} /><path d="M18 58Q50 28 82 58Z" fill="#e8c36a" /><circle cx="50" cy="48" r="9" fill="#ffe0bd" /></>,
  fire: <><path d="M50 4C72 34 88 50 74 78 66 94 34 94 26 78 12 50 38 40 50 4Z" fill="#f2682c" /><path d="M50 40C62 56 68 66 60 80 54 90 44 90 40 80 34 66 44 58 50 40Z" fill={GOLD} /></>,
  scroll: <><rect x="22" y="20" width="56" height="60" fill="#f6e7c1" /><ellipse cx="50" cy="20" rx="28" ry="7" fill="#e3cf9b" /><ellipse cx="50" cy="80" rx="28" ry="7" fill="#e3cf9b" /><path d="M32 38H68M32 50H68M32 62H58" stroke="#a98b4e" strokeWidth="3" /></>,
  bread: <><ellipse cx="50" cy="66" rx="38" ry="22" fill="#d9a35a" /><path d="M26 56 34 76M44 52 50 78M62 54 66 78" stroke="#a9742f" strokeWidth="4" strokeLinecap="round" /></>,
  well: <><rect x="20" y="52" width="60" height="42" fill="#9aa4ae" /><path d="M12 52 50 20 88 52Z" fill={WOOD} /><path d="M50 30V70" stroke={W} strokeWidth="3" /><rect x="44" y="66" width="12" height="12" fill="#6f4520" /></>,
  tree: <><rect x="44" y="50" width="12" height="44" fill={WOOD} /><circle cx="50" cy="38" r="28" fill="#4f9d58" /><circle cx="30" cy="48" r="18" fill="#5bb066" /><circle cx="70" cy="48" r="18" fill="#5bb066" /></>,
  wall: <><rect x="6" y="38" width="88" height="56" fill="#b9a68a" /><path d="M6 38V28h12v10M30 38V28h12v10M54 38V28h12v10M78 38V28h12v10" fill="#b9a68a" stroke="#b9a68a" strokeWidth="2" /><path d="M6 62H94M30 38V94M60 62V94" stroke="#8f7c60" strokeWidth="3" /></>,
  lamp: <><path d="M16 70Q48 98 82 66L70 56Q50 66 32 58Z" fill={GOLD} /><path d="M80 52Q90 36 80 20 68 36 80 52Z" fill="#f2682c" /></>,
  cup: <><path d="M26 18H74Q72 54 50 58 28 54 26 18Z" fill={GOLD} /><rect x="45" y="56" width="10" height="24" fill="#d9a526" /><ellipse cx="50" cy="84" rx="22" ry="7" fill="#d9a526" /></>,
  net: <><path d="M8 24Q50 0 92 24L80 82Q50 98 20 82Z" fill="none" stroke="#c9b27c" strokeWidth="4" /><path d="M24 14 36 90M42 8 50 96M60 8 62 94M78 16 70 88M12 48Q50 62 88 46M14 68Q50 82 86 66" stroke="#c9b27c" strokeWidth="2.5" fill="none" /></>,
  sword: <><rect x="46" y="4" width="8" height="68" fill="#cfd6dd" /><rect x="30" y="70" width="40" height="8" fill={GOLD} /><rect x="46" y="78" width="8" height="16" fill={WOOD} /></>,
  ladder: <><path d="M30 94 36 6M66 94 72 6" stroke={W} strokeWidth="6" /><path d="M32 78H68M33 60H69M34 42H70M35 24H71" stroke={W} strokeWidth="5" /></>,
  cloud: <g fill={W}><ellipse cx="50" cy="58" rx="40" ry="20" /><ellipse cx="34" cy="48" rx="20" ry="16" /><ellipse cx="62" cy="42" rx="22" ry="18" /></g>,
  chariot: <><path d="M6 46H80L68 76H18Z" fill={GOLD} /><circle cx="36" cy="78" r="16" fill="none" stroke={WOOD} strokeWidth="6" /><path d="M80 52Q94 40 96 20" fill="none" stroke="#f2682c" strokeWidth="6" /></>,
  throne: <><rect x="32" y="8" width="36" height="36" rx="6" fill={GOLD} /><rect x="26" y="40" width="48" height="30" fill="#d9a526" /><rect x="22" y="68" width="56" height="22" fill={GOLD} /></>,
  heart: <path d="M50 92C8 58 14 18 38 18 46 18 50 28 50 28 50 28 54 18 62 18 86 18 92 58 50 92Z" fill="#e0525e" />,
  coin: <><circle cx="38" cy="62" r="26" fill={GOLD} stroke="#d9a526" strokeWidth="4" /><circle cx="64" cy="46" r="22" fill="#f7d36b" stroke="#d9a526" strokeWidth="4" /></>,
  stone: <path d="M10 90Q4 50 32 32 60 14 80 40 98 64 90 90Z" fill="#9aa4ae" />,
  altar: <><rect x="18" y="52" width="64" height="40" fill="#9aa4ae" /><rect x="10" y="44" width="80" height="12" fill="#b4bcc5" /><path d="M50 8Q64 26 50 40 36 26 50 8Z" fill="#f2682c" /></>,
  tent: <><path d="M4 94 50 12 96 94Z" fill="#d9bb83" /><path d="M40 94 50 50 60 94Z" fill="#8a6a3a" /></>,
  dove: <><ellipse cx="46" cy="54" rx="28" ry="17" fill={W} /><circle cx="76" cy="42" r="11" fill={W} /><path d="M86 42 98 46 86 49Z" fill="#f29c3b" /><path d="M34 52Q36 14 66 24 52 44 46 56Z" fill="#e8eef3" /></>,
  sheep: <><g fill={W}><circle cx="34" cy="52" r="20" /><circle cx="54" cy="46" r="22" /><circle cx="70" cy="56" r="16" /><circle cx="48" cy="64" r="18" /></g><ellipse cx="86" cy="54" rx="9" ry="11" fill="#3b3a4a" /><path d="M36 76V92M64 76V92" stroke="#3b3a4a" strokeWidth="5" /></>,
  lion: <><circle cx="50" cy="52" r="40" fill="#c9792c" /><circle cx="50" cy="52" r="28" fill={GOLD} /><circle cx="40" cy="46" r="3.5" fill="#3b3a4a" /><circle cx="60" cy="46" r="3.5" fill="#3b3a4a" /><path d="M44 62Q50 70 56 62" stroke="#3b3a4a" strokeWidth="3" fill="none" /></>,
  fish: <><ellipse cx="44" cy="52" rx="34" ry="20" fill="#4a8fd4" /><path d="M76 52 96 34V70Z" fill="#3a78b8" /><circle cx="28" cy="46" r="3.5" fill={W} /></>,
  donkey: <><ellipse cx="46" cy="54" rx="32" ry="18" fill="#8d99a6" /><path d="M72 46 90 22 96 32 84 58Z" fill="#8d99a6" /><path d="M86 20 90 6 96 24Z" fill="#6f7a86" /><path d="M24 70V94M40 72V94M58 72V94M70 68V94" stroke="#6f7a86" strokeWidth="5" /></>,
  camel: <><ellipse cx="44" cy="58" rx="30" ry="16" fill="#d9b56c" /><path d="M36 44Q44 22 54 44Z" fill="#d9b56c" /><path d="M66 50Q78 14 92 20 94 28 82 32 76 52 74 60Z" fill="#d9b56c" /><path d="M24 70V94M38 72V94M54 72V94M64 68V94" stroke="#b8924a" strokeWidth="5" /></>,
  serpent: <><path d="M8 80Q24 34 40 62T70 44 88 30" fill="none" stroke="#5b9a5b" strokeWidth="10" strokeLinecap="round" /><circle cx="90" cy="28" r="7" fill="#5b9a5b" /></>,
  raven: <><ellipse cx="46" cy="56" rx="28" ry="16" fill="#2f2f3c" /><circle cx="74" cy="42" r="11" fill="#2f2f3c" /><path d="M84 42 98 46 84 50Z" fill="#f29c3b" /><path d="M34 52Q30 20 62 26 50 44 46 56Z" fill="#454556" /></>,
  bull: <><ellipse cx="46" cy="58" rx="32" ry="20" fill={GOLD} /><circle cx="78" cy="48" r="13" fill={GOLD} /><path d="M72 36Q68 20 62 24M84 36Q88 20 94 24" stroke="#d9a526" strokeWidth="4" fill="none" /><path d="M24 74V94M40 76V94M58 76V94M68 72V94" stroke="#d9a526" strokeWidth="6" /></>,
  wheat: <><path d="M26 94 30 30M50 94 50 20M74 94 70 30" stroke="#c9a23c" strokeWidth="4" /><g fill={GOLD}><ellipse cx="30" cy="26" rx="7" ry="16" /><ellipse cx="50" cy="16" rx="7" ry="16" /><ellipse cx="70" cy="26" rx="7" ry="16" /></g></>,
  jar: <path d="M34 14H66L62 30Q82 48 74 76 70 94 50 94 30 94 26 76 18 48 38 30Z" fill="#c8693d" />,
};

const HERO_ANIM: Partial<Record<PropId, string>> = {
  fire: "sc-flicker", dove: "sc-fly", fish: "sc-swim", sheep: "sc-bob", star: "sc-twinkle", lamp: "sc-glow",
  boat: "sc-rock", cloud: "sc-drift", serpent: "sc-sway", ark: "sc-rock", staff: "sc-sway", wheat: "sc-sway",
  tree: "sc-sway", rainbow: "sc-glow", chariot: "sc-drift", donkey: "sc-bob", camel: "sc-bob", lion: "sc-pulse",
  raven: "sc-fly", harp: "sc-glow", heart: "sc-pulse", ladder: "sc-glow", tablets: "sc-glow", cross: "sc-glow",
  crown: "sc-glow", altar: "sc-flicker",
};

const SLOTS: [number, number, number][] = [
  [600, 238, 1.05],
  [90, 252, 0.9],
  [372, 222, 0.7],
];

function Figure({ kind, x }: { kind: FigKind; x: number }) {
  const px = (x / 100) * 760;
  const robe: Record<FigKind, string> = {
    man: "#6f8fbf", woman: "#b3607a", child: "#e0a43c", king: "#7d4aa6", angel: "#fff7e6",
    shepherd: "#8a6a3a", warrior: "#7a7f88", prophet: "#5c8a6e", jesus: "#fffdf4",
  };
  const small = kind === "child";
  const s = small ? 0.72 : 1;
  return (
    <g transform={`translate(${px} 338) scale(${s})`} className="sc-fig">
      {kind === "angel" && <path d="M-12-62Q-62-96-52-40-30-48-12-40ZM12-62Q62-96 52-40 30-48 12-40Z" fill="#fff7e6" opacity=".9" className="sc-wings" />}
      <path d="M-24 0 -12-72H12L24 0Z" fill={robe[kind]} />
      <circle cx="0" cy="-88" r="15" fill="#f4cfa7" />
      {kind === "woman" && <path d="M-17-90Q0-112 17-90L20-62-20-62Z" fill="#7a3a52" opacity=".9" />}
      {kind === "king" && <path d="M-14-102-10-120-3-108 0-122 3-108 10-120 14-102Z" fill={GOLD} />}
      {kind === "angel" && <ellipse cx="0" cy="-112" rx="15" ry="4" fill="none" stroke={GOLD} strokeWidth="3" />}
      {kind === "jesus" && <circle cx="0" cy="-88" r="22" fill="none" stroke={GOLD} strokeWidth="3" opacity=".9" />}
      {kind === "shepherd" && <path d="M30 0 34-96q14-4 10 10" fill="none" stroke={WOOD} strokeWidth="5" strokeLinecap="round" />}
      {kind === "warrior" && <><path d="M-15-92Q0-112 15-92Z" fill="#b6bcc4" /><path d="M32 0 32-110" stroke="#b6bcc4" strokeWidth="4" /></>}
      {kind === "prophet" && <path d="M-9-82Q0-62 9-82Z" fill="#6b4a2a" />}
      <circle cx="-5" cy="-90" r="1.8" fill="#3b3a4a" />
      <circle cx="5" cy="-90" r="1.8" fill="#3b3a4a" />
    </g>
  );
}

function LandLayer({ land }: { land: Land }) {
  switch (land) {
    case "garden":
      return <g><circle cx="70" cy="250" r="46" fill="#4f9d58" /><circle cx="690" cy="240" r="52" fill="#5bb066" /><rect x="64" y="270" width="12" height="60" fill={WOOD} /><rect x="684" y="262" width="12" height="70" fill={WOOD} /></g>;
    case "desert":
    case "wilderness":
      return <g><path d="M-20 330Q120 270 260 322T540 318 800 300V430H-20Z" fill="#e0b96f" opacity=".6" /><path d="M40 310l30-16 24 16ZM600 304l20-26 20 26Z" fill="#a9845a" /></g>;
    case "river":
    case "sea":
      return <g className="sc-waves"><path d="M-40 312Q40 296 120 312T280 312 440 312 600 312 760 312 840 312V430H-40Z" fill="#4a8fd4" opacity=".85" /><path d="M-40 350Q40 334 120 350T280 350 440 350 600 350 760 350 840 350V430H-40Z" fill="#3a78b8" opacity=".8" /><path d="M-40 392Q40 376 120 392T280 392 440 392 600 392 760 392 840 392V430H-40Z" fill="#2f6aa6" opacity=".8" /></g>;
    case "mountain":
      return <g><path d="M-10 330 150 150 300 330ZM240 330 450 110 640 330ZM520 330 680 190 790 330Z" fill="#8c8ea6" /><path d="M450 110 410 160 450 150 480 168Z" fill={W} opacity=".85" /></g>;
    case "city":
      return <g><rect x="40" y="226" width="680" height="104" fill="#c8b394" /><path d="M40 226V206h26v20M110 226V206h26v20M180 226V206h26v20M250 226V206h26v20M320 226V206h26v20M390 226V206h26v20M460 226V206h26v20M530 226V206h26v20M600 226V206h26v20M670 226V206h26v20" fill="#c8b394" stroke="#c8b394" strokeWidth="2" /><rect x="340" y="262" width="70" height="68" rx="30" fill="#6f5a40" /></g>;
    case "temple":
      return <g><path d="M120 214 380 140 640 214Z" fill="#d9ccb0" /><rect x="140" y="214" width="480" height="116" fill="#e8dec6" /><path d="M170 214V330M250 214V330M330 214V330M410 214V330M490 214V330M570 214V330" stroke="#c4b697" strokeWidth="14" /></g>;
    case "palace":
      return <g><rect x="120" y="190" width="520" height="140" fill="#d9cdb2" /><path d="M120 190 150 150 180 190ZM580 190 610 150 640 190Z" fill="#c4a86a" /><path d="M190 330V250Q190 220 220 220T250 250V330M320 330V250Q320 220 350 220T380 250V330M450 330V250Q450 220 480 220T510 250V330" fill="#6f5a40" /></g>;
    case "field":
      return <g><path d="M-20 340Q180 300 380 332T800 318V430H-20Z" fill="#b9c46a" opacity=".7" /><path d="M0 372H760M0 396H760" stroke="#8fa24a" strokeWidth="3" opacity=".6" /></g>;
    case "village":
      return <g><rect x="60" y="262" width="96" height="70" fill="#d9c3a0" /><path d="M50 262 108 218 166 262Z" fill="#a9634a" /><rect x="580" y="248" width="110" height="84" fill="#d9c3a0" /><path d="M570 248 635 200 700 248Z" fill="#a9634a" /><rect x="92" y="296" width="24" height="36" fill="#6f5a40" /></g>;
    case "tomb":
      return <g><path d="M200 330Q220 170 380 150 540 170 560 330Z" fill="#8c8e94" /><ellipse cx="380" cy="270" rx="46" ry="58" fill="#2f2f3c" /><circle cx="470" cy="288" r="44" fill="#a2a4aa" className="sc-stone" /></g>;
    case "prison":
      return <g><rect x="150" y="120" width="460" height="214" fill="#6a6f7a" /><path d="M210 120V334M270 120V334M330 120V334M390 120V334M450 120V334M510 120V334M570 120V334" stroke="#2f323a" strokeWidth="9" /></g>;
  }
}

const SKY_CLASS = (sky: string) => `sc-sky-${sky}`;

const active = new Set<HTMLElement>();
const MAX_PLAYING = 6;
const GLIMPSE_MS = 4200;

export function Scene({
  spec,
  title,
  className,
  glimpse = false,
  beat = 0,
}: {
  spec: SceneSpec;
  title: string;
  className?: string;
  /** Play a short animated loop when the card scrolls into view, is hovered, or is focused. */
  glimpse?: boolean;
  /** Story page index; shifts the light and highlights a different prop as the story moves on. */
  beat?: number;
}) {
  const id = useId().replace(/:/g, "");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!glimpse || !el || !("IntersectionObserver" in window)) return;
    const reduced =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.tier === "minimal";
    if (reduced) return;
    let timer = 0;
    const stop = () => {
      window.clearTimeout(timer);
      active.delete(el);
      el.dataset.play = "false";
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && active.size < MAX_PLAYING) {
          active.add(el);
          el.dataset.play = "true";
          timer = window.setTimeout(stop, GLIMPSE_MS);
        } else if (!entry.isIntersecting) stop();
      },
      { threshold: 0.65 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [glimpse]);

  const litIndex = beat % Math.max(spec.props.length, 1);
  const night = spec.sky === "night";

  return (
    <div
      ref={ref}
      className={cn("scene", SKY_CLASS(spec.sky), `scene-${spec.land}`, className)}
      data-beat={beat % 4}
      data-play="false"
      style={{ "--beat": beat % 4, "--hue": `${spec.hue}deg` } as CSSProperties}
    >
      <svg viewBox="0 0 760 430" role="img" aria-label={`Illustration for ${title}`} preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`sk-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="sc-s1" />
            <stop offset="1" className="sc-s2" />
          </linearGradient>
          <radialGradient id={`gl-${id}`}>
            <stop offset="0" className="sc-glow-in" />
            <stop offset="1" className="sc-glow-out" />
          </radialGradient>
        </defs>
        <g className="sc-tint">
          <rect width="760" height="430" fill={`url(#sk-${id})`} />
          {night && (
            <g className="sc-stars" fill="#fff8d8">
              {[[90, 60], [200, 110], [320, 50], [430, 96], [650, 70], [710, 150], [140, 160], [520, 40]].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 2.6 : 1.7} className="sc-star" style={{ animationDelay: `${i * 0.35}s` }} />
              ))}
            </g>
          )}
          <g className="sc-sun">
            <circle cx="560" cy="110" r="150" fill={`url(#gl-${id})`} />
            <circle cx="560" cy="110" r={night ? 38 : 50} className={night ? "sc-moon" : "sc-disc"} />
          </g>
          {spec.fx.includes("rays") && (
            <g className="sc-rays">
              <g transform="translate(560 110)">
                {Array.from({ length: 8 }, (_, i) => (
                  <path key={i} d="M-10 0 0-210 10 0Z" transform={`rotate(${i * 45})`} />
                ))}
              </g>
            </g>
          )}
          <g className="sc-clouds" fill="#fff" opacity={spec.sky === "storm" ? 0.45 : 0.22}>
            <ellipse cx="170" cy="150" rx="84" ry="20" />
            <ellipse cx="640" cy="196" rx="62" ry="15" />
            {spec.sky === "storm" && <ellipse cx="400" cy="90" rx="150" ry="30" />}
          </g>
          <path d="M-30 318C74 236 169 244 260 296c86 46 164 20 247-26 106-60 203-28 283 34v152H-30Z" className="sc-far" />
          <g className={cn("sc-land", spec.fx.includes("shake") && "sc-shaking")}>
            <LandLayer land={spec.land} />
          </g>
          <path d="M-30 372c103-60 195-62 299-14 98 46 195 44 293-8 90-48 178-34 228 2v78H-30Z" className="sc-ground" />

          <g className="sc-props">
            {spec.props.map((prop, i) => {
              const [x, y, s] = SLOTS[i] ?? SLOTS[2];
              return (
                <g key={prop} transform={`translate(${x} ${y}) scale(${s})`} className={cn("sc-prop", i === litIndex && "is-lit")}>
                  <g className={cn(i === 0 && "sc-hero", i === 0 && (HERO_ANIM[prop] ?? "sc-pulse"))}>{PROPS[prop]}</g>
                </g>
              );
            })}
          </g>
          <g className="sc-figs">
            {spec.figs.map(([kind, x], i) => (
              <g key={`${kind}-${i}`} className="sc-bobber" style={{ animationDelay: `${i * 0.4}s` }}>
                <Figure kind={kind} x={x} />
              </g>
            ))}
          </g>

          {spec.fx.includes("rain") && (
            <g className="sc-rain" stroke="#dfe9f5" strokeWidth="2" opacity=".7">
              {Array.from({ length: 22 }, (_, i) => (
                <path key={i} d={`M${(i * 37) % 760} -20 l-8 30`} style={{ animationDelay: `${(i % 7) * 0.18}s` }} />
              ))}
            </g>
          )}
          {spec.fx.includes("flash") && <rect width="760" height="430" fill="#fff" className="sc-flash" />}
          {spec.fx.includes("embers") && (
            <g className="sc-embers" fill="#ffb347">
              {Array.from({ length: 12 }, (_, i) => (
                <circle key={i} cx={120 + ((i * 53) % 520)} cy={330} r={2.4 + (i % 3)} style={{ animationDelay: `${(i % 6) * 0.5}s` }} />
              ))}
            </g>
          )}
          {spec.fx.includes("sparkles") && (
            <g className="sc-sparkles" fill="#fff4b8">
              {Array.from({ length: 9 }, (_, i) => (
                <path key={i} d="M0-9 2.4-2.4 9 0 2.4 2.4 0 9-2.4 2.4-9 0-2.4-2.4Z" transform={`translate(${80 + ((i * 83) % 600)} ${70 + ((i * 47) % 200)})`} style={{ animationDelay: `${(i % 5) * 0.4}s` }} />
              ))}
            </g>
          )}
          {spec.fx.includes("wind") && (
            <g className="sc-wind" fill="none" stroke="#fff" strokeWidth="3" opacity=".5" strokeLinecap="round">
              {[120, 180, 240, 290].map((y, i) => (
                <path key={y} d={`M-120 ${y}q40-24 80 0t80 0`} style={{ animationDelay: `${i * 0.5}s` }} />
              ))}
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
