# AI operations and safety

## Purpose

Cloudflare Workers AI provides four bounded study helpers:

| Feature | Audience | User input | AI output |
|---|---|---|---|
| Passage help | All ages | Selected verse and one of three fixed questions | Short explanation, wonder question, action, citations |
| Word help | All ages | One glossary word in its actual verse | Contextual meaning and reflection |
| Story wonder | All ages | Completed story and age band | One fresh wonder question and practice |
| Companion follow-up | All ages (grown-up-led for 3–8) | One question, maximum 240 characters | Empathetic reflection, one question, one next step, citations |

The app does not offer open-ended chat, AI-generated Scripture, AI as Jesus, or AI-generated crisis support. Every companion follow-up is a single guided question; ages 3–8 are designed to be typed with a grown-up.

## Architecture

```text
Browser
  → Vercel /api/ai/assist
      • Zod request validation
      • trusted context reconstruction from the Bible/story/topic store
      • deterministic crisis check
      • service-auth call to Cloudflare
  → Cloudflare Worker
      • input validation
      • KV public-response cache
      • Durable Object global/client quota reservation
      • compact prompt construction
      • Workers AI inference
      • citation/schema/policy validation
      • Llama Guard response check for companion follow-up
  → validated answer or curated fallback
```

The browser never receives `AI_SERVICE_TOKEN`, the Worker URL, or model credentials.

## Model configuration

| Role | Model |
|---|---|
| Default text generation | `@cf/mistralai/mistral-small-3.1-24b-instruct` |
| Companion output safety | `@cf/meta/llama-guard-3-8b` |
| Optional editorial escalation | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (not enabled by default) |

The older Llama 3.1/3.2 small text models are deprecated and are not used.

Prompts place stable instructions first, use `temperature: 0.15`, and return only the fields each feature needs. Story help uses a compact 90-token question/action contract; word help uses 120 tokens; passage help uses 220; companion follow-up uses 250. Model IDs, prompt version, budget, and cache TTL are in `cloudflare/ai-worker/wrangler.jsonc` and `src/lib/ai`.

## Free-quota strategy

Cloudflare includes **10,000 Neurons per day per account**, resetting at 00:00 UTC. A typical 700-input/140-output request on the default model costs roughly **28–30 Neurons**.

The Worker is configured to:

- Stop new generation at **85%** of the daily allocation.
- Allow at most **12 AI requests per hashed client per day**.
- Cache public study answers in KV for **30 days**, keyed by model, prompt version, age tier, content, question, and allowed citations.
- Never cache private companion follow-up questions.
- Reserve a conservative estimate before inference and reconcile actual usage afterward.
- Record request, reserved, actual, and cached-answer totals by feature, plus quota-denial and failure-reason counts.
- Deduplicate identical public browser requests and reuse successful public answers in memory.
- Record cache-hit telemetry asynchronously so quota reporting never blocks a cached response.
- Run a 15-minute Cloudflare cron that logs a structured warning at 70% and an error at 85% of the ceiling.
- Return pre-written guided content when quota, safety, model, schema, or network checks fail.

This is a pilot budget. It cannot provide unlimited unique AI answers to every child.

## Configuration

### Cloudflare Worker secrets

- `AI_SERVICE_TOKEN` — random service-to-service bearer token.
- `AI_GATEWAY_ID` — optional AI Gateway ID; leave empty to call Workers AI directly.

### Vercel environment

| Variable | Purpose |
|---|---|
| `AI_ENABLED` | Master server-side switch |
| `AI_HELPERS_ENABLED` | Passage/word/story helpers |
| `AI_COMPANION_ENABLED` | Guided companion follow-up (all ages) |
| `CLOUDFLARE_AI_WORKER_URL` | Worker base URL |
| `AI_SERVICE_TOKEN` | Worker bearer token; secret |
| `AI_RATE_SALT` | Salt for hashed client rate-limit keys; secret |
| `NEXT_PUBLIC_AI_HELPERS_ENABLED` | Shows/hides helper controls |
| `NEXT_PUBLIC_AI_COMPANION_ENABLED` | Shows/hides follow-up controls |

Public flags expose capability only, never credentials.

## Deploy

```bash
npm run worker:install
npm run worker:typecheck

npx wrangler secret put AI_SERVICE_TOKEN \
  --config cloudflare/ai-worker/wrangler.jsonc

npm run worker:deploy
```

Provision KV once:

```bash
npx wrangler kv namespace create AI_CACHE
npx wrangler kv namespace create AI_CACHE --preview
```

Place both IDs in `cloudflare/ai-worker/wrangler.jsonc`.

## Verify

```bash
curl https://kids-bible-ai.<subdomain>.workers.dev/health
curl -H "Authorization: Bearer $AI_SERVICE_TOKEN" \
  https://kids-bible-ai.<subdomain>.workers.dev/v1/usage
curl -H "Authorization: Bearer $AI_SERVICE_TOKEN" \
  -H "x-client-key: 0123456789abcdef" \
  -H "Content-Type: application/json" \
  -d '{...trusted context...}' \
  https://kids-bible-ai.<subdomain>.workers.dev/v1/assist
```

`/v1/usage` shows the current day, reserved Neurons, ceiling, percentage used, active clients, per-client limit, per-feature request/reserved/actual/cached totals, quota denials, and failure reasons. It contains no child content. The scheduled Worker cron emits a structured `ai-quota-threshold` log entry at 70% and 85% so Cloudflare observability can alert on it.

## Rotation and kill switches

1. Generate a new random service token.
2. Run `wrangler secret put AI_SERVICE_TOKEN`.
3. Update Vercel `AI_SERVICE_TOKEN`.
4. Redeploy the Vercel project.

To disable AI immediately, set `AI_ENABLED=false` and both `NEXT_PUBLIC_AI_*` flags to `false`, then redeploy. Curated content and offline Bible reading remain fully available.

## Privacy

- Do not send names, nicknames, addresses, schools, exact locations, or profile history.
- Do not log prompts or responses in application logs.
- Do not enable raw AI Gateway logging.
- Do not cache private follow-up questions.
- Cloudflare documents zero data retention for standard Workers AI inference and no training on Customer Content. Stateful features such as KV, logs, and Gateway caching have their own retention behavior.
- Crisis classification is deterministic and runs before inference. A positive match never reaches Workers AI.

## Known limits

- Free quota is shared per Cloudflare account, not per user.
- Every companion follow-up is a single question, not a persistent conversation; ages 3–8 use a grown-up-led mode.
- Book-level content notes are not verse-by-verse maturity ratings.
- AI output still requires named theological and safeguarding review before scaling.
- No country-specific crisis service numbers are supplied yet.
- AI Gateway is optional and intentionally left without raw logging.
