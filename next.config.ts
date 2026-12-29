import type { NextConfig } from "next";
import { MERGED_STORY_SLUGS } from "./src/content/stories/merged";

const isProduction = process.env.NODE_ENV === "production";

/** Anonymous usage counts may go to another host, which the browser must be told to allow. */
const analyticsOrigin = (() => {
  try {
    const url = process.env.NEXT_PUBLIC_ANALYTICS_URL;
    return url && /^https?:/u.test(url) ? ` ${new URL(url).origin}` : "";
  } catch {
    return "";
  }
})();

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isProduction
    ? [
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        {
          key: "Content-Security-Policy",
          value: [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline'",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob:",
            "font-src 'self'",
            `connect-src 'self'${analyticsOrigin}`,
            "media-src 'self' blob:",
            "worker-src 'self'",
            "manifest-src 'self'",
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "object-src 'none'",
          ].join("; "),
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_BUILD: (process.env.VERCEL_GIT_COMMIT_SHA ?? "dev").slice(0, 7) },
  poweredByHeader: false,
  compress: true,
  async redirects() {
    const stories = Object.entries(MERGED_STORY_SLUGS).map(([from, to]) => ({
      source: `/stories/${from}`,
      destination: `/stories/${to}`,
      permanent: true,
    }));
    // Apps installed before the icons were renamed still ask for the old addresses.
    const icons = ["icon-192", "icon-512", "icon-maskable-512", "apple-touch-icon"].map((name) => ({
      source: `/icons/${name}.png`,
      destination: `/icons/${name}-v3.png`,
      permanent: false,
    }));
    return [...stories, ...icons];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/bible-data/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/bible/:translation(web|bbe|web-c|dra|kjv|brenton)/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" },
        ],
      },
      {
        // The address changes whenever the words or the recording do.
        source: "/narration/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/icons/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, immutable" }],
      },
    ];
  },
};

export default nextConfig;
