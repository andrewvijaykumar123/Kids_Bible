# Architecture

## Rendering and deployment

The app is a Next.js App Router application deployed on Vercel. It is **not** a static export.

- `/` and `/offline` are statically rendered.
- `/stories/[slug]` uses `generateStaticParams` for the eleven structured stories and rejects unknown slugs.
- `/bible/[book]` is pre-generated for all 66 books; chapter text is fetched on demand from `/bible-data/<book>.json` and cached by the service worker.
- `/welcome` and `/companion` use server rendering to resolve search parameters.
- `/quiz` is a static shell: `src/lib/quiz-engine.ts` adapts question selection and difficulty to the stored age path, while scores and the device leaderboard remain in LocalStorage (`kids-bible:quiz:v1`). No quiz data is sent to a server.
- `/home`, `/stories`, `/bible`, `/scripture`, and `/parent` are pre-rendered application shells. The profile stays on the device; age-specific copy is rendered for every band in the static HTML and the stored band is selected with CSS before the first paint (see “Rendering personalised content” below).
- `/api/today`, `/api/companion`, and `/api/health` are dynamic Node.js Vercel Functions.
- `/` and `/parent` are converted to static shells where possible; the absence of server-side child data is a privacy advantage.
- `vercel.json` pins the framework and reproduces the install/build commands.

### Rendering personalised content

Sending child data to the server would undo the privacy model, and waiting for
hydration left every page blank until the whole client bundle had loaded. Instead:

1. `src/app/layout.tsx` inlines a tiny bootstrap from `src/lib/profile-bootstrap.ts`
   at the top of `<body>`. It reads the stored profile and sets `data-age` and
   `data-profile` on `<html>` before the first paint.
2. Server components render every age variant once (`.age-variant` blocks). CSS in
   `src/styles/base.css` shows only the block matching `html[data-age]`, and falls
   back to the default band when no path is stored.
3. The gate and the app shell are both rendered; `html[data-profile="1"]` chooses
   one, so returning readers never see “Opening your space…”.
4. After hydration, `ProfileProvider` keeps those attributes in sync, so changing
   the age path or resetting the profile re-selects the right variant immediately.

The result is readable story content in the first paint with no wrong-variant
flash, no hydration mismatch, and no profile data on the wire. `tests/rendering.test.ts`
guards that every age band keeps a bootstrap value and a matching CSS rule.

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

The pre-paint bootstrap in `src/lib/profile-bootstrap.ts` reads the same key once
before the first paint and mirrors `ageId`/presence onto `<html>` as `data-age` and
`data-profile`; `ProfileProvider` reapplies the attributes after every profile
change. No profile value is ever sent to the server.

The persisted object is versioned and validated by `parseProfile`. Unknown fields are discarded, strings are bounded, and malformed values fall back safely.

## Content model

All content is typed in `src/content/types.ts`:

- The annual story catalog contains 365 distinct scheduled stories plus one leap-day bonus. Each date maps to a different story for every age path, using age-specific language and a separate quiz, reflection, practice, and prayer.
- A small set of previously published age-adapted stories remains available as bonus library entries so existing links and saved stories keep working.
- Each story requires a variant for every age band. Each variant carries its own title, pages, reflection, practice, prayer, reading time, and quiz; shared metadata keeps the canonical reference, theme, artwork, and summary.
- Variants are written independently for each age path rather than shortened from a single master text. Older variants add context, tension, and interpretive honesty; younger variants use concrete language and one clear response.
- Optional key terms and content notes appear inside the reader and are covered by the editorial review process.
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

## Group challenge backend

`/quiz/group` is a separate optional competitive layer. Practice mode remains local and
continues to work offline. Group play is limited to ages 9–18 and is invite-only.

```text
Browser /quiz/group
  └─ same-origin /api/quiz/* Vercel Function
       └─ Cloudflare Worker (kids-bible-quiz)
            ├─ Resend guardian magic links
            ├─ Turso/libSQL: guardians, consent, learners, leagues, sessions, scores
            ├─ server-issued questions without answer keys
            └─ idempotent authoritative scoring + private leaderboards
```

- The Worker selects questions from a generated, server-side question bank.
- Ranked clients never receive answer indexes, explanations, or points authority.
- One session creation and one final submission are used per round; answers are not
  written individually. This keeps Turso row writes within the free-tier envelope.
- An open session is reused until submitted or expired, so reloads and abandoned
  rounds do not create unbounded state.
- All endpoints are same-origin through the Next.js proxy; the Worker URL remains
  server-only in `QUIZ_API_URL`.
- Guardian email is kept separate from learner aliases. No public discovery, direct
  messages, child email collection, or global leaderboard exists.
- The group backend is optional. A missing `QUIZ_API_URL` returns a clear 503 for
  group routes while practice and reading remain fully functional.
- See [GROUP_CHALLENGE.md](GROUP_CHALLENGE.md) for schema, deployment, free-tier
  limits, privacy workflow, and rollback.

## PWA and caching

`public/sw.js` is a deliberately small service worker:

- Pre-caches the marketing shell, offline page, Bible bookshelf, manifest, and icons.
- Serves navigations from the pages cache immediately and refreshes that copy in the background (stale-while-revalidate), with the offline page as the cold/offline fallback. HTML is profile-agnostic, so the cached copy is re-personalised by the pre-paint bootstrap on every load.
- Uses cache-first for hashed Next.js assets, scripts, styles, images, fonts, and opened `/bible-data/` books.
- Never intercepts `/api/`, `/parent`, or the service worker itself.
- Deletes caches from older version prefixes during activation.
- Requests immediate activation through a controlled `SKIP_WAITING` message.

The cache version (`kids-bible-v17`) must be incremented when the cache contract or bundled Bible data changes. The service worker is served with `no-store` so clients can discover updates promptly.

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
- Account systems are limited to optional guardian-managed group challenges; cross-device practice sync remains future work.
- Group rankings are asynchronous and invite-only. Real-time multiplayer, public discovery, and child messaging are intentionally absent.
