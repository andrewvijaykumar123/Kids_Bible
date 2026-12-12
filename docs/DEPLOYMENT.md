# Deployment runbook

## Vercel project

1. Sign in to Vercel with access to the GitHub repository.
2. Choose **Add New → Project** and import `andrewvijaykumar123/Kids_Bible`.
3. Framework preset: **Next.js**. Root directory: repository root.
4. Install command: `npm ci`.
5. Build command: `npm run build`.
6. Core application needs no environment variables. AI helpers are configured separately in [AI.md](AI.md).
7. Deploy.

The Vercel Git integration creates Preview URLs for pull requests and promotes the protected `main` branch to Production.

## Cloudflare Workers AI

The AI service is a separate Worker in `cloudflare/ai-worker`.

```bash
npm run worker:install
npm run worker:typecheck

npx wrangler secret put AI_SERVICE_TOKEN \
  --config cloudflare/ai-worker/wrangler.jsonc

npm run worker:deploy
```

Create the cache namespaces once and place their IDs in `wrangler.jsonc`:

```bash
npx wrangler kv namespace create AI_CACHE
npx wrangler kv namespace create AI_CACHE --preview
```

Add these Vercel environment variables to Production and Preview:

```text
AI_ENABLED=true
AI_HELPERS_ENABLED=true
AI_COMPANION_ENABLED=true
NEXT_PUBLIC_AI_HELPERS_ENABLED=true
NEXT_PUBLIC_AI_COMPANION_ENABLED=true
CLOUDFLARE_AI_WORKER_URL=https://kids-bible-ai.<subdomain>.workers.dev
AI_SERVICE_TOKEN=<same random secret as the Worker>
AI_RATE_SALT=<separate random secret>
```

Do not expose the service token or rate salt through a `NEXT_PUBLIC_` variable. Full model, quota, rotation, and privacy details are in [AI.md](AI.md).

## Optional environment variables

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical absolute URL; normally unnecessary on Vercel |
| `VERCEL_PROJECT_PRODUCTION_URL` | Provided automatically by Vercel; used for canonical metadata |
| `VERCEL_URL` | Provided automatically for preview URLs |

The core app requires no database. Add the Cloudflare Worker variables from [AI.md](AI.md) only after the Worker, secret rotation, and safeguarding review are complete.

## Post-deployment verification

Run from a shell, replacing the origin:

```bash
BASE=https://your-deployment.vercel.app

curl -fsS "$BASE/api/health"
curl -fsS "$BASE/api/today?age=9-12" | head
curl -fsS -X POST "$BASE/api/companion" \
  -H "content-type: application/json" \
  -d '{"topicId":"fear","ageId":"9-12"}'
curl -fsSI "$BASE/sw.js"
curl -fsS "$BASE/manifest.webmanifest"
curl -fsSI "$BASE/bible-data/genesis.json"
curl -fsS "$BASE/bible/genesis?chapter=1" | head
curl -fsS "$BASE/api/ai/status"
curl -fsS -X POST "$BASE/api/ai/assist" \
  -H "content-type: application/json" \
  -d '{"feature":"passage_help","ageId":"9-12","bookSlug":"genesis","chapter":1,"verse":1,"focus":"meaning"}'
```

Confirm:

- `/api/health` returns `status: ok`.
- `/api/today` returns a story, age-specific variant, Scripture, and life topic.
- `/api/companion` returns the fear response with HTTP 200.
- `/api/today?age=25-30` returns HTTP 400.
- `/sw.js` includes `Cache-Control: no-cache, no-store, must-revalidate`.
- `/bible-data/genesis.json` returns JSON with 50 chapters and chapter data uses a cacheable `Cache-Control` header.
- `/bible` lists 66 books, and `/bible/genesis?chapter=1` renders Genesis 1.
- `/api/ai/status` returns booleans only and does not expose a service token or Worker URL.
- The public passage-help request returns either validated `kind: "ai"` with citations or curated `kind: "fallback"`.
- An unauthenticated request to the Worker `/v1/assist` returns HTTP 401.
- The protected `/v1/usage` endpoint reports daily reserved Neurons and the 85% ceiling.
- A crisis phrase in the 16–18 follow-up returns `reason: "safety"` and does not call Workers AI.
- Security headers include `X-Content-Type-Options`, `X-Frame-Options`, and HSTS.
- `/api/` and `/parent` are not cached by the service worker.
- Landing, onboarding, Today, story, Bible bookshelf, Bible chapter, companion, Scripture, and parent routes render at 390px and 1440px.

## PWA installation test

1. Visit the production URL in Chrome or Safari.
2. Complete onboarding once.
3. Choose Install / Add to Home Screen.
4. Launch from the home-screen icon and verify standalone mode.
5. Open at least one story and one Bible chapter, go offline, and revisit them.
6. Verify a second Bible book that was not opened does not appear as if it were pre-cached.
7. Verify `/parent` and API failures do not expose stale sensitive data.
8. Deploy a cache-contract or Bible-data change and increment the service-worker version before testing updates.

## Rollback

- Use Vercel’s deployment history to promote the last healthy deployment.
- Automatic rollback should be enabled only after a monitored baseline exists.
- Because the pilot has no server database, rolling back application code does not risk user-profile migration.
- When persistence is introduced, use expand/contract migrations and test rollback before deployment.

## Current limitations

- LocalStorage progress is tied to one browser profile and is not backed up.
- The parent gate is not authentication.
- Content is source-controlled; editorial changes require review and redeployment.
- The complete Bible uses the public-domain WEB, not a child-level translation; younger readers require caregiver co-reading.
- AI is a bounded pilot: the free Cloudflare allocation is shared per account, not per child. When the 85% ceiling is reached, the app returns pre-written guidance.
- Real account systems are not connected.
- Vercel deployment must be authorized in the Vercel account; repository code cannot create that authorization by itself.
