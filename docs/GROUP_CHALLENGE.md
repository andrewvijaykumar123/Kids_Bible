# Group Challenge backend

The group challenge is a separate, authoritative Cloudflare Worker. Practice mode
remains local-first and does not depend on it. If the Worker or Turso is unavailable,
practice, stories, Bible reading, and local scoring continue to work.

## Architecture

```text
Browser (/quiz/group)
  └─ same-origin /api/quiz/* proxy
       └─ Cloudflare Worker (cloudflare/api-worker)
            ├─ Guardian magic-link sessions
            ├─ Private invite-only leagues
            ├─ Server-issued question sets (no answer keys sent)
            ├─ Authoritative scoring and idempotent submission
            └─ Turso leaderboard / consent / moderation records
```

The browser never receives answer indexes or explanations until a ranked round has
been submitted and verified. Practice keeps its existing immediate-feedback engine.

The Worker's authoritative bank is generated from the browser source:

```bash
npm run quiz:bank
```

`tests/ranked.test.ts` fails if the generated bank drifts from the question source.

## Free-tier fit

- Workers Free: 100,000 requests/day and 10 ms CPU/invocation.
- Turso Free: 5 GB storage, 500M rows read/month, 10M rows written/month, 100 databases, and 3 GB monthly sync allowance.
- ZeptoMail: transactional email for guardian magic links (limits depend on the Zoho/ZeptoMail plan).
- Vercel Hobby: 100 GB transfer/month while the frontend remains on Vercel.

The design intentionally uses one session creation and one final submission per
ranked round. It does not write one database row per answer and it does not poll.
One active session is reused until it is submitted or expires, so abandoned rounds
do not accumulate.

## Local setup

```bash
npm install
npm run worker:quiz:install
cd cloudflare/api-worker
cp .dev.vars.example .dev.vars
```

Fill `.dev.vars` with the Turso database URL and auth token, then apply migrations
to that development database and start the Worker:

```bash
npm run worker:quiz:migrate:remote
npm run worker:quiz:dev
```

`migrate:local` creates a local `.turso-local.db` and is intended for the adapter
tests and offline schema checks. The Worker runtime uses Turso Cloud through the
HTTP libSQL client; do not point the Worker at a local `file:` URL.

Run the Next.js app in another terminal:

```bash
$env:QUIZ_API_URL="http://127.0.0.1:8788"
npm run dev
```

`QUIZ_DEV_MODE=true` is passed only by the local `worker:quiz:dev` script. It is
`false` in `wrangler.jsonc` so a production deploy never returns a sign-in link in
a response. Production must configure Resend.

## Production deployment

1. Create a Turso Cloud database named `kids-bible-quiz` (the database can be
   created in the Turso dashboard or with the Turso CLI). Copy the `libsql://`
   database URL and create a database auth token.

2. Apply migrations before deploying code that depends on them:

   ```bash
   $env:TURSO_DATABASE_URL="libsql://..."
   $env:TURSO_AUTH_TOKEN="..."
   npm run worker:quiz:migrate:remote
   ```

3. Set production variables in `wrangler.jsonc`:

   - `QUIZ_APP_ORIGIN`: the exact HTTPS application origin, for example
     `https://kids-bible.example`.
   - `QUIZ_FROM_EMAIL`: a verified Resend sender.
   - `QUIZ_DEV_MODE`: `"false"`.

4. Set secrets:

   ```bash
   npx wrangler secret put TURSO_DATABASE_URL
   npx wrangler secret put TURSO_AUTH_TOKEN
   npx wrangler secret put ZEPTOMAIL_API_KEY
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put QUIZ_TOKEN_PEPPER
   npx wrangler deploy
   ```

5. Add a server-only Vercel variable:

   ```text
   QUIZ_API_URL=https://kids-bible-quiz.<account>.workers.dev
   ```

   A custom domain such as `quiz-api.example.com` is preferable for stable
   operations. The browser only calls `/api/quiz/*` on the Next.js origin, so no
   cross-origin cookie or CSP exception is needed.

## Operational rules

- Keep `QUIZ_DEV_MODE` false in production. It exposes sign-in links in responses.
- Store `QUIZ_TOKEN_PEPPER` as a Worker secret and rotate it by revoking sessions.
- Keep `QUIZ_FROM_EMAIL` on a verified ZeptoMail sender domain with SPF, DKIM, and DMARC.
  The Worker defaults to the India endpoint `https://api.zeptomail.in/v1.1/email`;
  use the matching regional ZeptoMail endpoint for another data centre. If
  `ZEPTOMAIL_API_KEY` is absent, the Worker falls back to Resend when configured.
  Resend's shared test sender is not a production solution for arbitrary guardian
  addresses.
- Monitor Resend usage; the free plan sends 100 emails/day.
- Monitor Turso row reads, row writes, storage, and sync usage at 50%, 70%, 85%, and
  95% of the current free allowance.
- If Turso writes are exhausted, ranked submission must fail closed while practice
  remains usable. Do not accept unverified scores as a fallback.
- `QUIZ_APP_ORIGIN` must be exact. Magic links redirect only to that origin.
- Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, and
  `npm run worker:quiz:typecheck` before deployment.

## API surface

```text
GET  /health
POST /v1/auth/magic-link
GET  /v1/auth/verify?token=...
GET  /v1/auth/session
POST /v1/auth/logout
POST /v1/leagues
POST /v1/leagues/join
GET  /v1/leagues/:id/leaderboard
POST /v1/quiz/sessions
POST /v1/quiz/sessions/:id/submit
GET  /v1/quiz/sessions/:id/result
POST /v1/reports
GET  /v1/privacy/export
POST /v1/privacy/deletion
```

All group routes require the `kb_session` HttpOnly cookie. Responses are
`no-store`; no authenticated data is cached by the service worker.

## Privacy and safety boundaries

- Guardian email is used only for sign-in and account recovery.
- Children use approved aliases; no full name, birthdate, school, location, photo,
  contacts, public profile, direct messages, or advertising identifiers.
- Groups are invite-only and limited to ages 9–18, with no public discovery.
- A guardian confirms supervision and privacy acknowledgement before requesting a
  magic link. The grant is recorded with a policy version and included in export.
- The group service stores the minimum needed for verified scores, moderation, and
  deletion. It does not log request bodies, names, tokens, or raw answers.
- Deletion removes the guardian account and cascades through learners, memberships,
  sessions, scores, consent records, and reports.
- This is product-level consent and deletion infrastructure, not a substitute for
  jurisdiction-specific verifiable parental consent or legal review.

## Rollback

- Worker: deploy the previous Worker version from the Cloudflare dashboard or
  `wrangler rollback`.
- Database: apply expand/backfill/contract migrations; never drop a column in the
  same release that stops writing to it. Turso Free includes one-day point-in-time
  restore, so export before destructive changes and verify restore procedures.
- Frontend: revert the Vercel deployment and keep `QUIZ_API_URL` pointing at the
  compatible Worker version.
- If email is unavailable, do not switch to a client-side account workaround.
  Show the service-unavailable message and keep practice available.
