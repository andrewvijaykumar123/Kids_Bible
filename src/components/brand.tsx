import Link from "next/link";
import { useId, type CSSProperties } from "react";
import { COLORS, COVER, GRADIENTS, PAGE_LEFT, PAGE_LINES_LEFT, PAGE_LINES_RIGHT, PAGE_RIGHT, SPARKLE_BIG, SPARKLE_SMALL, SUN, logoRays } from "@/lib/logo";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** The Kids Bible mark: dawn rising from an open Book. Self-contained colours, so it reads in light and dark. */
export function BrandMark({ className }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/gu, "");
  const id = (name: string) => `bm-${name}-${uid}`;
  const rays = logoRays();
  const gradient = (name: string, g: (typeof GRADIENTS)[keyof typeof GRADIENTS]) => (
    <linearGradient id={id(name)} x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2}>
      {g.stops.map((s) => (
        <stop key={s.offset} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
      ))}
    </linearGradient>
  );

  return (
    <svg aria-hidden="true" className={cn("brand-mark", className)} viewBox="0 0 64 64" fill="none">
      <defs>
        {gradient("tile", GRADIENTS.tile)}
        {gradient("rim", GRADIENTS.rim)}
        {gradient("sun", GRADIENTS.sun)}
        {gradient("pl", GRADIENTS.pageLeft)}
        {gradient("pr", GRADIENTS.pageRight)}
        <radialGradient id={id("glow")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd477" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#ffd477" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("sheen")} cx="28%" cy="18%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${id("tile")})`} />
      <rect width="64" height="64" rx="16" fill={`url(#${id("sheen")})`} />
      <circle className="bm-glow" cx={SUN.x} cy={SUN.y} r="27" fill={`url(#${id("glow")})`} />
      <g className="bm-rays" stroke={COLORS.ray} strokeWidth="2.5" strokeLinecap="round">
        {rays.map((r, i) => (
          <line key={i} className="bm-ray" style={{ "--i": i } as CSSProperties} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} />
        ))}
      </g>
      <g className="bm-sun-wrap">
        <circle className="bm-sun" cx={SUN.x} cy={SUN.y} r={SUN.r} fill={`url(#${id("sun")})`} />
      </g>
      <path d={COVER} fill={COLORS.cover} />
      <path className="bm-page bm-page-l" d={PAGE_LEFT} fill={`url(#${id("pl")})`} />
      <path className="bm-page bm-page-r" d={PAGE_RIGHT} fill={`url(#${id("pr")})`} />
      <path d="M32 46V56.2" stroke={COLORS.spine} strokeWidth="1.2" strokeLinecap="round" />
      <g stroke={COLORS.line} strokeWidth="1" strokeLinecap="round" opacity="0.7">
        {[...PAGE_LINES_LEFT, ...PAGE_LINES_RIGHT].map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <path className="bm-spark bm-spark-a" d={SPARKLE_BIG} fill={COLORS.sparkle} />
      <path className="bm-spark bm-spark-b" d={SPARKLE_SMALL} fill={COLORS.sparkle} />
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="15.3" stroke={`url(#${id("rim")})`} strokeWidth="1.5" />
    </svg>
  );
}
export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link className="brand" href="/" aria-label={`${PRODUCT_NAME} home`}>
      <BrandMark />
      <span className="brand-copy">
        <strong>{PRODUCT_NAME}</strong>
        {!compact && <small>{PRODUCT_TAGLINE}</small>}
      </span>
    </Link>
  );
}
