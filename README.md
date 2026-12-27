# Kids Bible

**With you, always.**

**Kids Bible is a product of Cornerstone Tech Advisory LLP.**

[Live application](https://kids-bible-eight.vercel.app) · [Quality gate](https://github.com/andrewvijaykumar123/Kids_Bible/actions/workflows/quality.yml)

An age-adaptive, Christ-centred Bible companion for young people aged 3–18. The app combines illustrated Scripture stories, speech narration, reflective activities, age-shaped real-life guidance, a parent space, and installable offline support.

This repository contains a deployable MVP.

## What is implemented

- Five distinct age paths: 3–5, 6–8, 9–12, 13–15, and 16–18
- Local-first onboarding with optional nickname and grown-up acknowledgement
- A deterministic 365-day story calendar with a leap-day bonus, a different underlying story for every age on the same date, and five age-shaped tellings for every story
- Personalised “Today” experience with the scheduled daily story, promise, life topic, and practice
- Complete 66-book Bible reader: 1,189 chapters, using the public-domain World English Bible for ages 13–18 and a simpler public-domain (US) Bible in Basic English reading for ages 3–12, with chapter navigation, read-aloud, bookmarks, plain-language glossary, book context, and a caregiver co-reading mode
- Cloudflare Workers AI study helpers for Bible passages, contextual word meanings, story wonder questions, and an age-appropriate guided follow-up
- Token-aware AI architecture with KV response caching, per-device/IP and global daily quota controls, reviewable citations, deterministic crisis bypass, and curated fallbacks
- Day, night, and bedtime themes (follows the device by default), age "worlds" that change shape and personality per age path, easy-reading and high-contrast modes, an English/Spanish interface, several readers on one device (`/who`), forgiving daily streaks, a growth garden, badges, a spaced-repetition memory-verse trainer (`/memory`), a Bible games area (`/games`) with a quiz, matching pairs, Who am I?, story order, missing word and Verse Scramble (no timers, ads or rankings), tap-to-discover Bible context in story scenes, a bedtime wind-down with a sleep timer (`/bedtime`), a printable family devotion (`/devotion`), a streak calendar and progress through the Bible (`/journey`), guided reading plans (`/plans`), a private prayer journal (`/journal`), shareable verse cards (`/cards`), whole-story audio with a sleep timer and lock-screen controls, a welcome tour, and Grownup controls for daily time limits, quiet hours and opt-in reminders (all stored on the device), and a plain-language progress summary in the Grownup space
- Optional, off-by-default anonymous usage counts (grownup opt-in, allow-listed events only; see `docs/CONTENT_AND_SAFETY.md`) and a Capacitor shell for iOS/Android (`docs/NATIVE.md`)
- Read-aloud narration, story progress, bookmarks, reflection, prayer, a knowledge check, and completion tracking
- Ten age-shaped real-life topics: fear, sadness, friendship, bullying, loneliness, anger, honesty, forgiveness, purpose, and doubt (pending named theological/safeguarding sign-off before public launch)
- A constrained companion interface with clear crisis/safeguarding escalation language
- Scripture explorer with 12 public-domain passages and age-shaped explanations
- Parent/carer gate, age and text-size controls, privacy explanation, local progress export, and erasure
- Responsive application shell with mobile bottom navigation and desktop rail
- Installable PWA manifest, generated app icons, offline fallback, versioned service-worker caches, and sensitive-route exclusions
- Vercel Functions for dynamic personalisation and companion responses with server-side schema validation
- Security headers, CI quality gate, performance budgets, unit/content/safety/API tests, browser E2E, visual overflow checks, and accessibility scans

## Technology

- Next.js 16 App Router, React 19, TypeScript
- Hand-built responsive CSS design system and original inline SVG illustrations
- Cloudflare Workers AI with a service-authenticated Worker, AI Gateway-compatible routing, KV cache, and Durable Object quota accounting
- Motion for interface transitions with shared navigation, reading progress, and system/reduced/off preferences
- React View Transitions for shared story-art continuity, with CSS and Motion fallbacks
- Pointer-aware illustrated scenes, age-responsive motion intensity, and a documented experience system in [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)
- LocalStorage profile persistence, reading-position resume, recorded story narration in `public/narration` (made on a computer with `scripts/narration/record.mjs`, using the free Kokoro voice), and the Web Speech API for everything else that is read aloud
- Manual service worker with network-first navigation and static-asset caching
- Vitest for content, personalisation, safety, API, and profile validation tests
- Playwright and axe-core for desktop/mobile journeys, overflow, and serious/critical accessibility checks
- Vercel for dynamic rendering and deployment

The core reading and curated experience needs no database, accounts, analytics, or AI key and remains useful offline. AI study helpers require the Cloudflare Worker and server-only environment variables described in [docs/AI.md](docs/AI.md); without them, the app automatically uses curated guidance.

## Devices and browsers

Phones from 320px, foldables, tablets, laptops, desktops, ultrawide and 4K screens, and smart TVs with a remote. The build targets Chrome and Edge 79, Firefox 78, Safari 14 and Samsung Internet 13 or newer (`browserslist` in `package.json`). TVs are recognised in `src/lib/tier.ts`; remote control movement is in `src/lib/spatial-nav.ts`.

CI runs `e2e/browsers.spec.ts` in Chromium, WebKit (Safari) and Firefox. To do the same locally: `npx playwright install webkit firefox`, then set `ALL_BROWSERS=1`.

## Run locally

```bash
npm ci
npm run dev
```

Node.js 24 is the pinned runtime for development, CI, and Vercel (`.nvmrc`).

Open `http://localhost:3000`.

Production validation:

```bash
npm run typecheck
npm run lint
npm test
npm run worker:typecheck
npm run test:e2e
npm run build
npm run perf:budget
npm start
```

Install Chromium once for browser tests with `npm run test:e2e:install`.

## Routes

| Route | Rendering | Purpose |
|---|---|---|
| `/` | Static | Public product experience |
| `/welcome` | Dynamic | Two-step age onboarding |
| `/home` | Static shell + client profile | Personalised daily experience from the local calendar plan |
| `/stories` | Pre-generated guest shell | Paginated 365-day story library with theme, Testament, search, and saved filters |
| `/games`, `/games/*`, `/quiz`, `/scramble` | Static | Bible games shaped by age path; stars are saved in the reader profile |
| `/stories/[slug]` | Pre-generated | 366 static story routes with age-specific reading, narration, prayer, and quiz journeys |
| `/bible` | Pre-generated guest shell | Complete 66-book bookshelf with search, Testament filters, and saved places |
| `/bible/[book]` | Pre-generated shell + chapter data | Chapter reader with read-aloud, glossary, bookmarks, and caregiver mode |
| `/bible/[translation]/[book]/[chapter].json` | Static, committed | Per-chapter payloads for WEB, BBE, WEB Catholic, Douay-Rheims, KJV with Apocrypha and Brenton (built by `scripts/bible/build.mjs`) |
| `/companion` | Static shell + client profile | Structured age-specific life guidance |
| `/scripture` | Pre-generated guest shell | Curated Scripture explorer |
| `/parent` | Static shell, no-index | Gated family controls |
| `/api/ai/assist` | Dynamic Vercel Function → Cloudflare Worker | Token-bounded, cited AI study help |
| `/api/ai/status` | Dynamic Vercel Function | Boolean-only AI capability status |
| `/api/health` | Dynamic Vercel Function | Deployment health probe |
| `/offline` | Static | PWA navigation fallback |

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fandrewvijaykumar123%2FKids_Bible)

1. Import `andrewvijaykumar123/Kids_Bible` at [vercel.com/new](https://vercel.com/new).
2. Keep the detected **Next.js** framework preset. `vercel.json` explicitly defines `npm ci` and `npm run build`.
3. The core application needs no environment variables. Optional AI helpers require the Cloudflare Worker and Vercel variables documented in [docs/AI.md](docs/AI.md).
4. Deploy. Pull requests receive Preview deployments; `main` receives Production.
5. Follow the post-deployment checks in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

`NEXT_PUBLIC_SITE_URL` is optional. When omitted on Vercel, canonical metadata uses `VERCEL_PROJECT_PRODUCTION_URL`.

The production project is connected to this GitHub repository. Pushes to `main` trigger production deployments, and pull requests can produce preview deployments through the Vercel GitHub integration.

## Privacy at this stage

- The profile is an age band and optional nickname, not a real-name account.
- Progress, Bible reading position, bookmarks, and settings stay in browser LocalStorage.
- No API stores request bodies, handles direct messages, or logs child input.
- AI requests send only an age band, the selected public passage/story/topic, and one follow-up question for the current age band. No nickname, profile, IP address, or conversation history is sent to the model.
- Cloudflare Workers AI documents zero data retention for standard inference and does not use inputs to train models. AI Gateway raw logging is not enabled.
- `/api/` and `/parent` are excluded from service-worker caching. Opened `/bible/` chapter files are cached on the device.
- Bible text is fetched as static public-domain chapter data; read books are cached on the device for offline use.
- Public identity, advertising, behavioural analytics, and open-ended child chat are intentionally absent. The only measurement is optional, grownup-enabled, anonymous activity counts (event name, age band, date) and only where a collector is configured.
- AI helpers fail closed to pre-written guided content when quota, safety, network, or output validation fails.

This architecture reduces risk; it does **not** replace legal review. COPPA, GDPR-K, local safeguarding law, verifiable parental consent, and app-store requirements must be assessed before a public launch with accounts, analytics, or a licensed child-level Bible translation.

## Honest production boundaries

This is a functional, validated pilot foundation. The following require named human/legal owners and are not fabricated in code:

- Theological and safeguarding sign-off of all content and translation rights
- The public-domain World English Bible is used for ages 13–18, and the public-domain (US) Bible in Basic English is used for ages 3–12. BBE is a simplified translation, not a child-level paraphrase; ages 3–5 still need caregiver co-reading, read-aloud, glossary support, and book introductions.
- Named theological and safeguarding review of AI prompts, study-helper outputs, and companion follow-up behavior
- Evaluation of AI safety, citation validity, denominational neutrality, and age suitability before scaling beyond the current pilot
- A licensed child-level translation (for example EasyEnglish or NIrV) if a true children’s translation, rather than BBE’s simplified English, is required
- Expanded human-reviewed story and life-topic libraries
- Named theological, child-development, and safeguarding review of the complete 365-day story calendar
- Parent accounts, encrypted cloud sync, and multi-device recovery
- Local crisis-resource numbers by country
- Professional penetration testing, child-safety audit, legal review, and app-store packaging
- Native iOS/Android wrappers if store distribution is required

The app is designed so those can be added without weakening offline reading or safety boundaries. See [docs/AI.md](docs/AI.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and [docs/CONTENT_AND_SAFETY.md](docs/CONTENT_AND_SAFETY.md).

## Project structure

```text
src/app/            routes, metadata, manifest, dynamic APIs
src/components/     journey UI, story art, companion, parent controls
src/content/        typed age, story, scenario, and Scripture content
src/lib/            daily planning, safety, AI client/context, profile, site helpers
src/styles/         responsive design system
tests/              content, Bible integrity, API, AI validation, safety, profile, and personalisation contracts
e2e/                Chromium desktop/mobile journeys, overflow, and accessibility checks
scripts/            repeatable WEB VPL importer
cloudflare/ai-worker/  service-authenticated Workers AI gateway, cache, quota, and safety pipeline
docs/               architecture, AI operations, safety, and deployment guidance
public/             service worker, generated PWA icons, and per-book Bible JSON
```
