import Link from "next/link";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={cn("brand-mark", className)}
      viewBox="0 0 44 44"
      fill="none"
    >
      <rect width="44" height="44" rx="14" fill="currentColor" />
      <circle cx="22" cy="18" r="8" fill="#F8D082" />
      <path d="M9 29.5C13 24 17 23 22 26.5C27 23 31 24 35 29.5V33H9V29.5Z" fill="#FFF9EB" />
      <path d="M22 7V11M15 10L17.5 13M29 10L26.5 13" stroke="#FFF9EB" strokeWidth="1.8" strokeLinecap="round" />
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
