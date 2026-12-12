# Architecture

## Rendering and deployment

The app is a Next.js App Router application deployed on Vercel. It is **not** a static export.

- `/` and `/offline` are statically rendered.
- `/stories/[slug]` uses `generateStaticParams` for the six structured stories and rejects unknown slugs.
- `/bible/[book]` is pre-generated for all 66 books; chapter text is fetched on demand from `/bible-data/<book>.json` and cached by the service worker.
- `/welcome` and `/companion` use server rendering to resolve search parameters.
- `/home`, `/stories`, `/bible`, `/scripture`, and `/parent` are pre-rendered application shells whose local profile is hydrated on the client.
- `/api/today`, `/api/companion`, and `/api/health` are dynamic Node.js Vercel Functions.
- `/` and `/parent` are converted to static shells where possible; the absence of server-side child data is a privacy advantage.
- `vercel.json` pins the framework and reproduces the install/build commands.

Personalisation currently travels through `/api/today?age=…&completed=…`, which returns a deterministic, validation-friendly plan. The client computes the same plan locally, so an API or network failure does not block reading. This is intentional graceful degradation.

## Data flow

```text
Browser LocalStorage
  └─ age band, nickname, progress, bookmarks, settings
       ├─ Today local plan ───────────────┐
       ├─ /api/today (dynamic validation) ├─ rendered plan
       └─ /api/companion (curated data) ─┘
```

No API route writes a child profile. No current route accepts free-form child text. The client stores no raw companion conversation.

### Profile lifecycle

`ProfileProvider` uses `useSyncExternalStore` over LocalStorage rather than setting state in a mount effect. This avoids hydration cascades and keeps cross-tab synchronisation predictable.

The persisted object is versioned and validated by `parseProfile`. Unknown fields are discarded, strings are bounded, and malformed values fall back safely.

## Content model

All content is typed in `src/content/types.ts`:

- Each story requires a variant for every age band.
- Each life topic requires an age-specific draft response for every age band.
- Each Scripture passage requires explanations for the three reading tiers.
- The complete Bible metadata requires all 66 books, matching chapter counts, an introduction and older-reader context, and optional content notes.
- Bible text is stored as one JSON file per book under `public/bible-data/`, generated from the public-domain WEB VPL source. This keeps 4.7 MB of Scripture out of the JavaScript bundle and allows per-book offline caching.
- A glossary links selected terms in the verse text without altering the verse text.
- Age bands map to tiers while retaining five distinct developmental paths.

Tests enforce completeness. A content change cannot silently omit an age band, book, chapter, or book-level orientation note without failing CI.

## Companion boundaries

The current companion is a deterministic retrieval interface, not an open-ended chat system:

1. The child chooses a curated topic.
2. `buildCompanionReply` retrieves exact age-specific content.
3. `/api/companion` validates topic and age with Zod.
4. The API returns Scripture, empathy, a reflection question, practice, and prayer.
5. The UI labels the experience as guided and surfaces trusted-adult guidance.
6. Sensitive topics carry an additional safety banner.

`safety.ts` contains a defence-in-depth crisis classifier. It is not currently connected to free-form input because free-form input is intentionally absent.

### Adding AI later

Do not replace the structured layer with a general chatbot. The safe extension point is:

```text
age + topic + risk classification
        ↓
approved content retrieval (RAG)
        ↓
provider adapter with timeouts and structured output
        ↓
schema, citation, age, and safety validation
        ↓
pre-approved fallback on any failure
```

The model must never be responsible for reproducing exact Scripture. Insert licensed passage IDs from the content store after validation. Contractually exclude provider training/retention, log only scrubbed metadata, and evaluate every age band plus crisis scenarios.

## PWA and caching

`public/sw.js` is a deliberately small service worker:

- Pre-caches the marketing shell, offline page, Bible bookshelf, manifest, and icons.
- Uses network-first navigation with a 4.5-second timeout and cached/offline fallback.
- Uses cache-first for hashed Next.js assets, scripts, styles, images, fonts, and opened `/bible-data/` books.
- Never intercepts `/api/`, `/parent`, or the service worker itself.
- Deletes caches from older version prefixes during activation.
- Requests immediate activation through a controlled `SKIP_WAITING` message.

The cache version (`kids-bible-v3`) must be incremented when the cache contract or bundled Bible data changes. The service worker is served with `no-store` so clients can discover updates promptly.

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
- The complete Bible uses a modern public-domain translation, not a child-level paraphrase. A licensed NIrV, ICB, or EasyEnglish text would require separate permission and review.
- Content notes and introductions are book-level, not a verse-by-verse maturity rating.
- Real AI and account systems remain future work.
