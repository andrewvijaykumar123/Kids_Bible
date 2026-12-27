import Link from "next/link";
import { useId, type CSSProperties } from "react";
import { COLORS, COVER_LEFT, COVER_RIGHT, GLOWS, GRADIENTS, MOTES, PAGE_LEFT, PAGE_RIGHT, RING, STAR, STAR_CENTRE, type Stop } from "@/lib/logo";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/brand";
import { cn } from "@/lib/utils";

const stops = (list: readonly Stop[]) =>
  list.map((s) => <stop key={s.offset} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />);

/** The Kids Bible mark: a star of light rising from an open Book. Self-contained colours, so it reads in light and dark. */
export function BrandMark({ className }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/gu, "");
  const id = (name: string) => `bm-${name}-${uid}`;
  const fill = (name: string) => `url(#${id(name)})`;
  const { x, y } = STAR_CENTRE;

  return (
    <svg aria-hidden="true" className={cn("brand-mark", className)} viewBox="0 0 64 64" fill="none">
      <defs>
        {Object.entries(GRADIENTS).map(([name, g]) => (
          <linearGradient key={name} id={id(name)} x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2}>{stops(g.stops)}</linearGradient>
        ))}
        {Object.entries(GLOWS).map(([name, g]) => (
          <radialGradient key={name} id={id(name)} gradientUnits="userSpaceOnUse" cx={g.cx} cy={g.cy} r={g.r}>{stops(g.stops)}</radialGradient>
        ))}
        <clipPath id={id("clip")}><rect width="64" height="64" rx="18" /></clipPath>
      </defs>
      <g clipPath={fill("clip")}>
        <rect width="64" height="64" fill={fill("tile")} />
        <rect className="bm-dawn" width="64" height="64" fill={fill("dawn")} />
        <circle className="bm-halo" cx={x} cy={y} r="17" fill={fill("halo")} />
        <circle cx={x} cy={y} r={RING} stroke={COLORS.light} strokeWidth="1.1" opacity="0.5" />
        <circle className="bm-ripple" cx={x} cy={y} r={RING} stroke={COLORS.light} strokeWidth="1" opacity="0" />
        <g className="bm-half bm-half-l">
          <path d={COVER_LEFT} fill={COLORS.cover} />
          <path d={PAGE_LEFT} fill={fill("pageLeft")} />
        </g>
        <g className="bm-half bm-half-r">
          <path d={COVER_RIGHT} fill={COLORS.cover} />
          <path d={PAGE_RIGHT} fill={fill("pageRight")} />
        </g>
        <path className="bm-leaf" d={PAGE_RIGHT} fill={fill("pageRight")} opacity="0" />
        <g className="bm-star-lift">
          <path className="bm-star" d={STAR} fill={fill("star")} />
        </g>
        {MOTES.map((m, i) => (
          <circle key={m.x} className="bm-mote" style={{ "--i": i } as CSSProperties} cx={m.x} cy={m.y} r={m.r} fill={COLORS.light} opacity="0.85" />
        ))}
      </g>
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
