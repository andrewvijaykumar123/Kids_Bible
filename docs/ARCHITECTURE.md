# Architecture

**Kids Bible is a product of Cornerstone Tech Advisory LLP.**

## Rendering and deployment

The app is a Next.js App Router application deployed on Vercel. It is **not** a static export.

- `/` and `/offline` are statically rendered.
- `/stories/[slug]` uses `generateStaticParams` for the 366 structured story routes and rejects unknown slugs. Its public reading experience is server-rendered with the default age path and personalises after the local profile hydrates.
- `/bible/[book]` is pre-generated for all 66 books. The client fetches only `/bible/<translation>/<book>/<chapter>.json`, committed static files built from public-domain eBible.org sources by `scripts/bible/build.mjs`. Ages 3–12 read the BBE files; no third-party service is called while reading.
- `/welcome` uses server rendering to resolve search parameters. `/companion` is a client shell because it depends on the local profile.
- `/home`, `/stories`, `/bible`, `/scripture`, and `/parent` are pre-rendered application shells. Public story, Bible, and Scripture routes render useful guest content before the local profile hydrates; home, companion, and parent remain gated.
- `/api/health` and `/api/ai/assist` are dynamic Node.js Vercel Functions.
- `vercel.json` pins the framework and reproduces the install/build commands.

Today and companion guidance are computed from the local deterministic content engine. They do not call a separate API, so reading works offline and there is no redundant function invocation.

## Data flow

```text
Browser LocalStorage
  └─ age band, nickname, progress, bookmarks, settings
       ├─ Today local calendar plan
       ├─ Companion local curated reply
       └─ /api/ai/assist (bounded AI) ────┐
                    │                     │
                    ▼                     ▼
         Cloudflare Worker + Workers AI
             ├─ KV public cache
             ├─ Durable Object quota + metrics
             └─ curated fallback
```

No API route writes a child profile. No current route accepts unrestricted free text. The only free-text surface is one companion follow-up per selected topic, capped at 240 characters and not persisted.

### Profile lifecycle

`ProfileProvider` uses `useSyncExternalStore` over LocalStorage rather than setting state in a mount effect. This avoids hydration cascades and keeps cross-tab synchronisation predictable.

The persisted object is versioned and validated by `parseProfile`. Unknown fields are discarded, strings are bounded, and malformed values fall back safely. Profiles also retain a bounded story reading position and a `system`, `full`, `reduced`, or `off` motion preference.

## Motion and presentation

`MotionRoot` applies the saved preference and combines it with the operating-system reduced-motion setting. CSS disables ambient and transition effects for reduced/off modes, while Motion primitives avoid entering/exiting movement. Shared navigation indicators, page transitions, card staggering, chapter fades, story resume, and reading progress all use the same motion tokens.

Motion never delays safeguarding guidance or blocks reading. Narrative scenes stop when reduced motion is requested, and reading-progress indicators are visual-only and hidden from assistive technology.

## Content model

All content is typed in `src/content/types.ts`:

- Each story requires a variant for every age band.
- A lightweight catalog maps days 1–365 to distinct stories, plus day 366 as a leap-day bonus. Age paths use staggered catalog offsets, so the same date gives every age a different underlying story while each age still receives all 365 core stories exactly once per year. Full variants are built only when a story route or the daily plan requests one.
- The scheduled story is selected from the reader's local calendar date and age path. Completion history never replaces the scheduled story.
- Each life topic requires an age-specific draft response for every age band.
- Each Scripture passage requires explanations for the three reading tiers.
- The complete Bible metadata requires all 66 books, matching chapter counts, an introduction and older-reader context, and optional content notes.
- Bible text is stored as one JSON file per book under `public/bible-data/`, generated from the public-domain WEB VPL source. This keeps 4.7 MB of Scripture out of the JavaScript bundle and allows per-book offline caching. Ages 3–12 fetch a simplified BBE chapter from `/bible-simple/[book]/[chapter]`, cached at the edge and in the service worker; if it is unavailable, the reader falls back to WEB.
- A glossary links selected terms in the verse text without altering the verse text.
- Age bands map to tiers while retaining five distinct developmental paths.

Tests enforce completeness, five distinct age tellings for every calendar day, API contracts, profile migration, and safety/AI validation. Vitest covers content and backend contracts; Playwright covers onboarding, Today, library resume/filtering, Bible, companion, parent settings, responsive overflow, and serious/critical accessibility scans. A content change cannot silently omit an age band, book, chapter, or book-level orientation note without failing CI.

## Companion boundaries

The current companion is a deterministic retrieval interface, not an open-ended chat system:

1. The child chooses a curated topic.
2. `buildCompanionReply` retrieves exact age-specific content.
3. `/api/companion` validates topic and age with Zod.
4. The API returns Scripture, empathy, a reflection question, practice, and prayer.
5. The UI labels the experience as guided and surfaces trusted-adult guidance.
6. Sensitive topics carry an additional safety banner.

`safety.ts` contains a defence-in-depth crisis classifier. It runs before any free-text companion follow-up reaches the model.

### AI study layer

The AI layer is deliberately separate from the curated companion:

1. The browser sends only a feature ID, age band, and public content IDs.
2. `/api/ai/assist` validates the request with Zod and reconstructs all Bible/story/topic context from trusted local content.
3. Deterministic crisis detection runs before any model call.
4. The Vercel route calls a service-authenticated Cloudflare Worker.
5. The Worker checks the KV cache, reserves daily Neurons in a Durable Object, builds a compact prompt, and runs Workers AI.
6. The response must pass schema, length, blocked-phrase, and citation allow-list checks.
7. Every companion follow-up also passes Llama Guard.
8. Any failure returns pre-written guided content instead of an unvalidated model answer.

The public helpers cache their answers for 30 days. Private companion questions are never cached. The browser receives no provider credentials and never calls Cloudflare directly.

See [AI.md](AI.md) for model selection, quota math, deployment, rotation, and privacy details.

## PWA and caching

`public/sw.js` is a deliberately small service worker:

- Pre-caches the marketing shell, offline page, Bible bookshelf, manifest, and icons.
- Uses network-first navigation with an 8-second timeout. A saved page is shown after 3 seconds on a slow connection, and offline.
- Uses cache-first for hashed Next.js assets, scripts, styles and fonts. Pictures, and opened `/bible-data/` and `/bible/` chapter files, show the saved copy and refresh it in the background.
- Keeps Bible text in its own cache, which survives version changes.
- Saves the HTML of pages reached through in-app links, so they open offline too.
- Never intercepts `/api/`, `/parent`, or the service worker itself.
- Deletes caches from older version prefixes during activation.
- Requests immediate activation through a controlled `SKIP_WAITING` message.

The cache version (`VERSION` in `public/sw.js`) must be incremented when the cache contract or bundled Bible data changes. The service worker is served with `no-store` so clients can discover updates promptly.

## Security

`next.config.ts` sets:

- Content Security Policy in production
- HSTS, frame denial, no-sniff, referrer policy, and restrictive permissions
- No-cache and correct content type for `sw.js`
- Long-lived immutable caching for icons

No secrets are exposed to the client. `.env.example` documents only future integrations.

## Known architectural limits

- LocalStorage is device-specific and can be cleared by the browser.
- There is no cloud backup or cross-device sync.
- The parent gate is a courtesy barrier, not authentication.
- The current data source is source-controlled content rather than a CMS.
- There is no server analytics, so product learning requires privacy-preserving instrumentation later.
- The Bible reader uses the public-domain WEB for ages 13–18 and the public-domain (US) BBE for ages 3–12. BBE is a simplified translation, not a child-level paraphrase; a licensed NIrV, ICB, or EasyEnglish text would require separate permission and review.
- Content notes and introductions are book-level, not a verse-by-verse maturity rating.
- AI is a bounded pilot limited by Cloudflare’s shared daily Neuron allocation; it is not unlimited chat.
- AI prompts and outputs still require named theological and safeguarding review before scaling.
- Account systems and cloud sync remain future work.
