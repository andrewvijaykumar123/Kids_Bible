# Kids Bible

**With you, always.**

[Live application](https://kids-bible-eight.vercel.app) · [Quality gate](https://github.com/andrewvijaykumar123/Kids_Bible/actions/workflows/quality.yml)

An age-adaptive, Christ-centred Bible companion for young people aged 3–18. The app combines illustrated Scripture stories, speech narration, reflective activities, age-shaped real-life guidance, a parent space, and installable offline support.

This repository contains a deployable MVP.

## What is implemented

- Five distinct age paths: 3–5, 6–8, 9–12, 13–15, and 16–18
- Local-first onboarding with optional nickname and grown-up acknowledgement
- Personalised “Today” experience with a daily story, promise, life topic, and practice
- Adaptive Bible Quest with age-shaped questions, points, stars, and a private device leaderboard
- Optional grown-up-managed Group Challenge for ages 9–18: invite-only leagues, aliases, server-issued questions, authoritative scoring, and verified leaderboards
- A complete 365-day story calendar plus a leap-day bonus, with every story shaped differently for all five age paths, reading times, quizzes, reflections, and practices
- Complete 66-book Bible reader: 1,189 chapters of the public-domain World English Bible, with chapter navigation, read-aloud, bookmarks, plain-language glossary, book context, and a caregiver co-reading mode
- Cloudflare Workers AI study helpers for Bible passages, contextual word meanings, story wonder questions, and an older-teen guided follow-up
- Token-aware AI architecture with KV response caching, per-device/IP and global daily quota controls, reviewable citations, deterministic crisis bypass, and curated fallbacks
- Read-aloud narration, story progress, bookmarks, reflection, prayer, a knowledge check, and completion tracking
- Ten age-shaped real-life topics: fear, sadness, friendship, bullying, loneliness, anger, honesty, forgiveness, purpose, and doubt (pending named theological/safeguarding sign-off before public launch)
- A constrained companion interface with clear crisis/safeguarding escalation language
- Scripture explorer with 12 public-domain passages and age-shaped explanations
- Parent/carer gate, age and text-size controls, privacy explanation, local progress export, and erasure
- Optional voluntary UPI support section with a QR code; giving never unlocks content or features
- Responsive application shell with mobile bottom navigation and desktop rail
- Installable PWA manifest, generated app icons, offline fallback, versioned service-worker caches, and sensitive-route exclusions
- Vercel Functions for dynamic personalisation and companion responses with server-side schema validation
- Security headers, CI quality gate, unit/content/safety tests, and deployment documentation

## Technology

- Next.js 16 App Router, React 19, TypeScript
- Hand-built responsive CSS design system and original inline SVG illustrations
- Optional Cloudflare Workers + Turso (libSQL) group backend with idempotent ranked submissions, D1-compatible schema, and a same-origin Next.js proxy
- ZeptoMail guardian magic links with a Resend fallback, stored as Worker secrets
- Cloudflare Workers AI with a service-authenticated Worker, AI Gateway-compatible routing, KV cache, and Durable Object quota accounting
- Motion for interface transitions with reduced-motion support
- LocalStorage profile persistence and the Web Speech API for narration
- Manual service worker with stale-while-revalidate page caching and static-asset caching
- Vitest for content, personalisation, safety, and profile validation tests
- Vercel for dynamic rendering and deployment

The core reading and curated experience needs no database, accounts, analytics, or AI key and remains useful offline. AI study helpers require the Cloudflare Worker and server-only environment variables described in [docs/AI.md](docs/AI.md); without them, the app automatically uses curated guidance.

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
npm run build
npm start
```

The optional group backend has its own local setup, Turso migrations, production
secrets, rollback procedure, and free-tier operating limits in
[docs/GROUP_CHALLENGE.md](docs/GROUP_CHALLENGE.md).

## Routes

| Route | Rendering | Purpose |
|---|---|---|
| `/` | Static | Public product experience |
| `/welcome` | Dynamic | Two-step age onboarding |
| `/home` | Static shell + client profile | Personalised daily experience via `/api/today` |
| `/stories` | Static shell | Age-filtered story library |
| `/stories/[slug]` | Pre-generated | Eleven static story routes with interactive client journey |
| `/quiz` | Static shell | Adaptive age-shaped quiz with local scoring |
| `/quiz/group` | Static shell + client API | Optional grown-up-managed group challenge with verified scores |
| `/bible` | Static shell | Complete 66-book bookshelf with search, Testament filters, and saved places |
| `/bible/[book]` | Pre-generated shell + on-demand text | Chapter reader with read-aloud, glossary, bookmarks, and caregiver mode |
| `/companion` | Dynamic shell | Structured age-specific life guidance |
| `/scripture` | Static shell | Curated Scripture explorer |
| `/parent` | Static shell, no-index | Gated family controls |
| `/api/today` | Dynamic Vercel Function | Validated age/completion personalisation |
| `/api/companion` | Dynamic Vercel Function | Validated topic/age response |
| `/api/ai/assist` | Dynamic Vercel Function → Cloudflare Worker | Token-bounded, cited AI study help |
| `/api/ai/status` | Dynamic Vercel Function | Boolean-only AI capability status |
| `/api/quiz/*` | Dynamic Vercel Function → Cloudflare Worker | Same-origin proxy for optional group challenges |
| `/api/health` | Dynamic Vercel Function | Deployment health probe |
| `/offline` | Static | PWA navigation fallback |

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fandrewvijaykumar123%2FKids_Bible)

1. Import `andrewvijaykumar123/Kids_Bible` at [vercel.com/new](https://vercel.com/new).
2. Keep the detected **Next.js** framework preset. `vercel.json` explicitly defines `npm ci` and `npm run build`.
3. The core application needs no environment variables. Optional AI helpers require the Cloudflare Worker and Vercel variables documented in [docs/AI.md](docs/AI.md).
4. Deploy. Pull requests receive Preview deployments; `main` receives Production.
5. Follow the post-deployment checks in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

Optional group challenges additionally require a Turso database, Worker secrets,
and the server-only `QUIZ_API_URL`. See
[docs/GROUP_CHALLENGE.md](docs/GROUP_CHALLENGE.md).

`NEXT_PUBLIC_SITE_URL` is optional. When omitted on Vercel, canonical metadata uses `VERCEL_PROJECT_PRODUCTION_URL`.

The production project is connected to this GitHub repository. Pushes to `main` trigger production deployments, and pull requests can produce preview deployments through the Vercel GitHub integration.

## Privacy at this stage

- The profile is an age band and optional nickname, not a real-name account.
- Progress, Bible reading position, bookmarks, and settings stay in browser LocalStorage.
- No API stores request bodies, handles direct messages, or logs child input.
- AI requests send only an age band, the selected public passage/story/topic, and—only for ages 16–18—one follow-up question. No nickname, profile, IP address, or conversation history is sent to the model.
- Cloudflare Workers AI documents zero data retention for standard inference and does not use inputs to train models. AI Gateway raw logging is not enabled.
- `/api/` and `/parent` are excluded from service-worker caching.
- Bible text is fetched as static public-domain chapter data; read books are cached on the device for offline use.
- Public identity, advertising, behavioural analytics, and open-ended child chat are intentionally absent.
- Group Challenge is optional, invite-only, and limited to ages 9–18. Guardians use email magic links; children appear only under approved aliases, and ranked answer keys never reach the browser before submission.
- Ranked scores are calculated from the server's question bank, not from client-supplied points. Practice remains local and unverified.
- AI helpers fail closed to pre-written guided content when quota, safety, network, or output validation fails.

This architecture reduces risk; it does **not** replace legal review. COPPA, GDPR-K, local safeguarding law, verifiable parental consent, and app-store requirements must be assessed before a public launch with accounts, analytics, or a licensed child-level Bible translation.

## Honest production boundaries

This is a functional, validated pilot foundation. The following require named human/legal owners and are not fabricated in code:

- Theological and safeguarding sign-off of all content and translation rights
- A complete modern translation is included (the public-domain World English Bible), but it is **not rewritten at a 3–5 reading level**. Younger children receive read-aloud, glossary support, book introductions, and caregiver co-reading rather than a simplified translation.
- Named theological and safeguarding review of AI prompts, study-helper outputs, and older-teen follow-up behavior
- Evaluation of AI safety, citation validity, denominational neutrality, and age suitability before scaling beyond the current pilot
- A licensed child-level translation (for example EasyEnglish or NIrV) if simplified verse wording is required for ages 6–12
- Expanded human-reviewed story and life-topic libraries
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
tests/              content, Bible integrity, AI validation, safety, profile, and personalisation contracts
scripts/            repeatable WEB VPL importer
cloudflare/ai-worker/  service-authenticated Workers AI gateway, cache, quota, and safety pipeline
docs/               architecture, AI operations, safety, and deployment guidance
public/             service worker, generated PWA icons, and per-book Bible JSON
```
