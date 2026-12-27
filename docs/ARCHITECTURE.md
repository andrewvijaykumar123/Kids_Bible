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
       ├─ /api/companion (curated data) ──┤
       └─ /api/ai/assist (bounded AI) ────┘
                    │
                    ▼
         Cloudflare Worker + Workers AI
             ├─ KV public cache
             ├─ Durable Object quota
             └─ curated fallback
```

No API route writes a child profile. No current route accepts unrestricted free text. The only free-text surface is one 16–18 companion follow-up, capped at 240 characters and not persisted.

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

### AI study layer

The AI layer is deliberately separate from the curated companion:

1. The browser sends only a feature ID, age band, and public content IDs.
2. `/api/ai/assist` validates the request with Zod and reconstructs all Bible/story/topic context from trusted local content.
3. Deterministic crisis detection runs before any model call.
4. The Vercel route calls a service-authenticated Cloudflare Worker.
5. The Worker checks the KV cache, reserves daily Neurons in a Durable Object, builds a compact prompt, and runs Workers AI.
6. The response must pass schema, length, blocked-phrase, and citation allow-list checks.
7. The 16–18 companion follow-up also passes Llama Guard.
8. Any failure returns pre-written guided content instead of an unvalidated model answer.

The public helpers cache their answers for 30 days. Private companion questions are never cached. The browser receives no provider credentials and never calls Cloudflare directly.

See [AI.md](AI.md) for model selection, quota math, deployment, rotation, and privacy details.

## 3D world and story player

- `src/world/` holds the one shared canvas, scenery, stand-in actors and quality tiers. Screens publish a `SceneSpec` through `world/store.ts`.
- `src/scenes/` holds the places and every story shot with its verse reference and description.
- `src/player/` pairs story sentences with shots and paces narration.
- `src/input/` handles arrow-key, TV remote and game controller focus.
- Delivered character models are picked up from `public/models/manifest.json`.

## PWA and caching

- `public/sw.js` uses network-first pages and size-limited cache-first assets.
- Grown-ups can save the app with all stories, or the whole Bible, into `kids-bible-offline`, which survives updates (`src/lib/offline.ts`).
- `/api/` and `/parent` are never intercepted.
- A new version waits until no story is playing before taking over.
- Increment the cache version when the cache contract or bundled Bible data changes.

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
- AI is a bounded pilot limited by Cloudflare’s shared daily Neuron allocation; it is not unlimited chat.
- AI prompts and outputs still require named theological and safeguarding review before scaling.
- Account systems and cloud sync remain future work.
