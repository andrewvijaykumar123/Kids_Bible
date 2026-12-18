# Content and safeguarding policy

**Kids Bible is a product of Cornerstone Tech Advisory LLP.**

## Non-negotiable principle

The app points children toward Jesus. It must never present an AI persona as Jesus, imply new divine revelation, or replace parents, pastors, safeguarding professionals, or emergency services.

## Age paths

| Age | Reading tier | Content posture |
|---|---|---|
| 3–5 | little | Caregiver co-use, short sentences, concrete feelings, grown-up-led one-question AI |
| 6–8 | little | Read-along, gentle choices, one practical action |
| 9–12 | young | Context, real-life scenarios, boundaries, trusted adults |
| 13–15 | older | Honest questions, identity, relationships, mental-health awareness |
| 16–18 | older | Nuance, sources, doubt, purpose, autonomy with safeguards |

Reading tier is currently derived from age. A future accessibility setting should allow reading level independent of age.

The complete Bible reader does **not** rewrite Scripture into a child-level paraphrase. Ages 13–18 read the WEB; ages 3–12 read the Bible in Basic English (BBE), a simplified public-domain (US) translation. BBE is shown in full with attribution, and age adaptation also includes read-aloud, typography, book introductions, a glossary, discussion prompts, content notes, and a caregiver co-reading mode for ages 3–8. Any licensed child-level translation must be separately reviewed.

## Editorial workflow

Every new or revised item should move through:

1. **Draft** — author identifies age bands, Scripture references, sensitive themes, and practical action.
2. **Theological review** — checks exegesis, translation use, denominational framing, and avoids adding to Scripture.
3. **Child-development review** — checks emotional load, vocabulary, and age suitability.
4. **Safeguarding review** — checks crisis routing, grooming risk, secrecy, and adult dependence.
5. **Bible-reader review** — checks book introductions, glossary wording, content notes, and caregiver prompts against the displayed WEB or BBE text.
6. **Approval** — named reviewer and date recorded outside the runtime content.
7. **Publication** — versioned content release with automated completeness tests.
8. **Retirement** — corrections remain auditable.

No contributor should self-approve a story, crisis response, or safety policy change.

## Scripture rules

- Quoted text must come from a licensed translation or documented public-domain source.
- Translation, reference, and copyright attribution must be displayed.
- Reflection and application must be visually and editorially distinct from Bible text.
- The complete reader uses the **World English Bible (WEB), 2020 stable text**, for ages 13–18, and the **Bible in Basic English (BBE), 1965**, for ages 3–12. Both are public domain in the United States. The WEB import contains all 66 books, 1,189 chapters, and 31,098 verse records. Four verse numbers are absent because the WEB follows its own versification (Luke 17:36; Acts 8:37, 15:34, 24:7); this is recorded in `public/bible-data/manifest.json`.
- The WEB is a modern translation but is **not a child-level translation**. The interface must not describe WEB or BBE as an “easy-read” or “children’s translation”; BBE is a simplified English translation, and its US public-domain status must be displayed with attribution.
- Ages 3–8 require caregiver co-reading. The reader must keep the “Grown-up & me” framing visible and should not imply that a young child can independently understand every chapter.
- Book-level content notes are a first warning, not a complete chapter-level maturity rating.
- All book introductions, glossary definitions, discussion prompts, and content notes require named theological and child-development review before public launch.

The WEB source can be re-imported with `npm run import:bible` after downloading `eng-web_vpl.zip` from eBible.org and extracting `eng-web_vpl.txt`. The BBE chapter route uses the public bible-api.com BBE endpoint and caches responses at the edge and on the device.

## AI study rules

AI is an assistive layer, not a spiritual authority.

- The browser sends only an age band plus selected public content IDs, never a name, nickname, profile, IP address, or history.
- AI must never generate, alter, or paraphrase a Bible verse as if it were quoted Scripture. The UI displays exact WEB or BBE text from the content store; AI may cite only approved references.
- Ages 3–8 receive pre-written caregiver framing and a grown-up-led one-question follow-up; a grown-up should type with the child.
- Ages 9–15 may submit one guided follow-up per response, not open chat.
- Ages 16–18 may submit one 240-character follow-up per response. It is not retained and is not a conversation.
- Crisis, abuse, and immediate-danger language bypasses AI and returns a deterministic trusted-adult/emergency response.
- Every output passes schema, length, blocked-phrase, and citation allow-list checks. Every companion follow-up also passes Llama Guard.
- Prompt/response logging is disabled. Only non-content operational metadata may be retained.
- When context is insufficient, quota is exhausted, a check fails, or the provider is unavailable, the app returns pre-written guided content.
- AI must not diagnose, promise outcomes, claim new revelation, impersonate Jesus, encourage secrecy, or replace a trusted adult, pastor, or professional.
- Named theological and safeguarding review is required before scaling AI beyond the current pilot.

## Real-life guidance rules

Every response should include:

- honest acknowledgment without diagnosis
- one reflective question
- Scripture with a clear reference
- one safe, realistic next step
- optional prayer
- a trusted-adult path when the topic requires it

Avoid:

- promising that prayer will remove every difficulty
- blaming a child for doubt, sadness, or abuse
- claiming confidentiality the app cannot provide
- encouraging revenge, unsafe confrontation, or isolation
- shaming language about mental health, family, or doubt

## Crisis escalation

The classifier in `src/lib/safety.ts` recognises self-harm, abuse, and immediate-danger language. It runs in the Vercel route and again in the Cloudflare Worker. Any free-text surface must:

1. Run classification before generation or retrieval.
2. Bypass ordinary devotional content when risk is detected.
3. Encourage an immediate trusted adult and local emergency/crisis contact.
4. Avoid promising secrecy or that the app can send help.
5. Surface localised services chosen by a safeguarding owner, not improvised by a model.

This is implemented for every companion follow-up: crisis language returns before any Workers AI call. Country-specific crisis resources still require a safeguarding owner.

## Story calendar rules

- The core annual calendar contains exactly 365 distinct stories, ordered from Genesis through Revelation.
- February 29 receives a separate day-366 bonus story. December 31 remains day 365 in every year.
- Each story has five age-shaped tellings. The 3–5 and 6–8 versions require caregiver co-reading; older versions add context, honest questions, and more independent application.
- Age paths use staggered calendar offsets: every date schedules five different underlying stories, while each age path still receives all 365 core stories exactly once in a non-leap year.
- The story is selected from the reader's local date and age path. Completing, saving, or replaying another story cannot change which story is scheduled for that date.
- Every story includes a Scripture reference, reflection, prayer, practical response, and age-appropriate comprehension check.
- Automated tests enforce unique slugs and summaries, complete five-age coverage, five different scheduled stories per date, 365 unique stories per age path, leap-day behavior, and distinct age tellings.
- Structured seed records provide the story facts and application. The app renders the five age-shaped tellings deterministically, so the experience remains free, offline-capable, and stable.
- Automated completeness is **not** editorial approval. The entire 366-story calendar remains subject to the named theological, child-development, and safeguarding workflow above before public launch.
- New calendar entries must be added through the source-controlled seed files and must pass the full quality gate. A missing day or age variant blocks the build.

## Translation and cultural scope

The first release is English-only. Launching additional languages requires native-language theological review, local idiom checks, font support, and culturally appropriate illustration review—not machine translation alone.

Denominational differences should be acknowledged rather than hidden. Where families may differ, content should invite conversation with a parent or church leader.

## Analytics policy

Analytics are off by default and inert unless `NEXT_PUBLIC_ANALYTICS_URL` (HTTPS) is set **and** a grownup opts in under Grownup space. `src/lib/analytics.ts` enforces an allow-list of four event names and sends only `{ v, event, ageBand, day }` via `sendBeacon`: no identifiers, no IP-derived data, no content, no cookies. Do Not Track is honoured. Any collector must discard IP addresses and keep only daily aggregates. Adding events, fields or a vendor requires updating `/privacy` and a safeguarding/legal review (COPPA, GDPR-K, DPDP Act) first. Open-ended child chat and behavioural advertising remain out of scope.

## Required launch sign-off

- [ ] Named theological editor and statement of faith
- [ ] Named safeguarding lead and incident process
- [ ] Nation-specific legal/privacy review
- [ ] Translation licence and attribution (WEB and BBE are public domain in the US; future child-level translations are not)
- [ ] Full-Bible age guidance, book notes, glossary, and content-note review
- [ ] Named review of AI prompts, outputs, model routing, and companion follow-up safety
- [ ] AI quota, cache, crisis-bypass, citation, and data-processing tests
- [ ] Illustration and audio rights
- [ ] Crisis-resource review by territory
- [ ] Accessibility audit
- [ ] Child/family usability testing with consent
- [ ] Full content inventory approved for each age band
