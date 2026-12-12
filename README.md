# Kids Bible

**With you, always.**

[Live application](https://kids-bible-eight.vercel.app) · [Quality gate](https://github.com/andrewvijaykumar123/Kids_Bible/actions/workflows/quality.yml)

An age-adaptive, Christ-centred Bible companion for young people aged 3–18. The app combines illustrated Scripture stories, speech narration, reflective activities, age-shaped real-life guidance, a parent space, and installable offline support.

This repository contains a deployable MVP.

## What is implemented

- Five distinct age paths: 3–5, 6–8, 9–12, 13–15, and 16–18
- Local-first onboarding with optional nickname and grown-up acknowledgement
- Personalised “Today” experience with a daily story, promise, life topic, and practice
- Six interactive Bible stories with age-specific language for every age band
- Read-aloud narration, story progress, bookmarks, reflection, prayer, a knowledge check, and completion tracking
- Ten age-shaped real-life topics: fear, sadness, friendship, bullying, loneliness, anger, honesty, forgiveness, purpose, and doubt (pending named theological/safeguarding sign-off before public launch)
- A constrained companion interface with clear crisis/safeguarding escalation language
- Scripture explorer with 12 public-domain passages and age-shaped explanations
- Parent/carer gate, age and text-size controls, privacy explanation, local progress export, and erasure
- Responsive application shell with mobile bottom navigation and desktop rail
- Installable PWA manifest, generated app icons, offline fallback, versioned service-worker caches, and sensitive-route exclusions
- Vercel Functions for dynamic personalisation and companion responses with server-side schema validation
- Security headers, CI quality gate, unit/content/safety tests, and deployment documentation

## Technology

- Next.js 16 App Router, React 19, TypeScript
- Hand-built responsive CSS design system and original inline SVG illustrations
- Motion for interface transitions with reduced-motion support
- LocalStorage profile persistence and the Web Speech API for narration
- Manual service worker with network-first navigation and static-asset caching
- Vitest for content, personalisation, safety, and profile validation tests
- Vercel for dynamic rendering and deployment

The pilot requires no database, accounts, analytics, or AI key and remains useful offline.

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

## Routes

| Route | Rendering | Purpose |
|---|---|---|
| `/` | Static | Public product experience |
| `/welcome` | Dynamic | Two-step age onboarding |
| `/home` | Static shell + client profile | Personalised daily experience via `/api/today` |
| `/stories` | Static shell | Age-filtered story library |
| `/stories/[slug]` | Pre-generated | Six static story routes with interactive client journey |
| `/companion` | Dynamic shell | Structured age-specific life guidance |
| `/scripture` | Static shell | Curated Scripture explorer |
| `/parent` | Static shell, no-index | Gated family controls |
| `/api/today` | Dynamic Vercel Function | Validated age/completion personalisation |
| `/api/companion` | Dynamic Vercel Function | Validated topic/age response |
| `/api/health` | Dynamic Vercel Function | Deployment health probe |
| `/offline` | Static | PWA navigation fallback |

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fandrewvijaykumar123%2FKids_Bible)

1. Import `andrewvijaykumar123/Kids_Bible` at [vercel.com/new](https://vercel.com/new).
2. Keep the detected **Next.js** framework preset. `vercel.json` explicitly defines `npm ci` and `npm run build`.
3. No environment variables are required for the MVP.
4. Deploy. Pull requests receive Preview deployments; `main` receives Production.
5. Follow the post-deployment checks in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

`NEXT_PUBLIC_SITE_URL` is optional. When omitted on Vercel, canonical metadata uses `VERCEL_PROJECT_PRODUCTION_URL`.

The production project is connected to this GitHub repository. Pushes to `main` trigger production deployments, and pull requests can produce preview deployments through the Vercel GitHub integration.

## Privacy at this stage

- The profile is an age band and optional nickname, not a real-name account.
- Progress and settings stay in browser LocalStorage.
- No API stores request bodies, handles direct messages, or logs child input.
- `/api/` and `/parent` are excluded from service-worker caching.
- Public identity, advertising, behavioural analytics, and open-ended AI chat are intentionally absent.

This architecture reduces risk; it does **not** replace legal review. COPPA, GDPR-K, local safeguarding law, verifiable parental consent, and app-store requirements must be assessed before a public launch with accounts, analytics, or full Bible text.

## Honest production boundaries

This is a functional, validated pilot foundation. The following require named human/legal owners and are not fabricated in code:

- Theological and safeguarding sign-off of all content and translation rights
- A full licensed Bible translation (the current 12 passages use the public-domain World English Bible)
- Expanded human-reviewed story and life-topic libraries
- Parent accounts, encrypted cloud sync, and multi-device recovery
- Real AI generation with provider contracts, evaluation datasets, and human moderation
- Local crisis-resource numbers by country
- Professional penetration testing, child-safety audit, legal review, and app-store packaging
- Native iOS/Android wrappers if store distribution is required

The app is designed so those can be added without weakening offline reading or safety boundaries. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/CONTENT_AND_SAFETY.md](docs/CONTENT_AND_SAFETY.md).

## Project structure

```text
src/app/            routes, metadata, manifest, dynamic APIs
src/components/     journey UI, story art, companion, parent controls
src/content/        typed age, story, scenario, and Scripture content
src/lib/            daily planning, safety, companion, profile, site helpers
src/styles/         responsive design system
tests/              content, safety, profile, and personalisation contracts
docs/               architecture, safety, and deployment guidance
public/             service worker and generated PWA icons
```
