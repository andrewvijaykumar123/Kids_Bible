# Deployment runbook

## Vercel project

1. Sign in to Vercel with access to the GitHub repository.
2. Choose **Add New → Project** and import `andrewvijaykumar123/Kids_Bible`.
3. Framework preset: **Next.js**. Root directory: repository root.
4. Install command: `npm ci`.
5. Build command: `npm run build`.
6. No environment variables are required for this pilot.
7. Deploy.

The Vercel Git integration creates Preview URLs for pull requests and promotes the protected `main` branch to Production.

## Optional environment variables

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical absolute URL; normally unnecessary on Vercel |
| `VERCEL_PROJECT_PRODUCTION_URL` | Provided automatically by Vercel; used for canonical metadata |
| `VERCEL_URL` | Provided automatically for preview URLs |

Do not add a `DATABASE_URL` or AI key until the corresponding integration is implemented and reviewed.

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
```

Confirm:

- `/api/health` returns `status: ok`.
- `/api/today` returns a story, age-specific variant, Scripture, and life topic.
- `/api/companion` returns the fear response with HTTP 200.
- `/api/today?age=25-30` returns HTTP 400.
- `/sw.js` includes `Cache-Control: no-cache, no-store, must-revalidate`.
- `/bible-data/genesis.json` returns JSON with 50 chapters and chapter data uses a cacheable `Cache-Control` header.
- `/bible` lists 66 books, and `/bible/genesis?chapter=1` renders Genesis 1.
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
- Real AI and account systems are not connected.
- Vercel deployment must be authorized in the Vercel account; repository code cannot create that authorization by itself.
