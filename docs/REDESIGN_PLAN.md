# Kids Bible: 3D cinematic redesign plan

Status: proposal, revised 27 December 2026 for lifelike people using commissioned 3D models. See the implementation status below.

## Implementation status (branch `redesign-3d`)

**Built:** one shared 3D world, six story films (36 shots) with narration, captions and touch moments, rebuilt screens, TV remote and game controller input, offline packs, safe updates, multiple children, bedtime, watch-together, daily limit, comfort settings, backup and restore.

**Stand-ins, waiting on others:** all characters are simple figures until commissioned models arrive (`public/models/README.md`). Animals, scenery and sound are generated in code. Narration uses the device voice.

**Not built:** pre-rendered film version, illustrated "still" frames (the no-3D level shows a sky backdrop with captions), decoders for compressed models, automated browser tests, saved-verse "treasures" and free-look mode.

**Not checked:** real phones, tablets and TVs, screen readers, theological and safeguarding review.

## 1. Goal

Rebuild the whole experience as one continuous 3D world that children move through, where each Bible story plays as an interactive film with lifelike people. It must need very little scrolling or tapping, work on phones, tablets, laptops, desktops and smart TVs, and keep working offline.

**Rebuilt from scratch:** every screen, navigation, visual design, motion, story player, sound, service worker, TV control.

**Kept:** story and topic text, the 66-book Bible data, age bands, saved profiles, safety rules and the AI worker. These are sound, tested, and unrelated to the visual problem.

## 2. What the review found

Checked: source code, production build, type check, lint, all 32 tests (all pass), and the main screens in a production build at phone, tablet, laptop and TV sizes. Not checked: real devices, screen readers, live AI responses, and the parent dashboard, Scripture and Bible reader screens in a browser.

### Scrolling today

Height is measured in screenfuls (1.0 means no scrolling).

| Screen | Size | Now | Target |
|---|---|---|---|
| Landing | Phone | 9.1 | 1.0 |
| Today | Phone | 2.7 | 1.0 |
| Today | Laptop and TV | 1.7 | 1.0 |
| Stories | Phone | 3.9 | 1.0 |
| Stories | Tablet | 1.5 | 1.0 |
| Story player | Phone | 1.3 | 1.0 |
| Story player | TV | 1.5 | 1.0 |
| Bible bookshelf | Phone | 4.0 | 1.0 |
| Talk | Phone | 1.8 | 1.0 |

### Taps today

- First visit to hearing a story: 7 taps (find path, age, continue, consent, begin, open story, listen). Target: 3.
- Returning visit to hearing a story: 2 taps. Target: 1.

### Problems to fix

| # | Finding | Where | Fix in phase |
|---|---|---|---|
| 1 | No 3D anywhere. Stories use one flat drawing each, and it does not change as the story moves on. Goliath is a faceless shape. | `src/components/story-artwork.tsx` | 4, 6 |
| 2 | On phones and TVs the story's main button sits below the visible screen. | `src/components/story-reader.tsx` | 4 |
| 3 | No TV remote support: no arrow-key movement between controls. | App-wide | 5, 8 |
| 4 | Next.js 16 targets Chrome 111+. LG TVs from 2024 and earlier and Samsung TVs from 2024 and earlier run older engines (108 or below). | `package.json` has no `browserslist` | 3, 8 |
| 5 | The security policy will block the decoders that compressed 3D files need (WebAssembly and blob workers). | `next.config.ts:21`, `:27` | 3 |
| 6 | App updates activate immediately, so a new version can take over in the middle of a story. | `src/components/service-worker-registration.tsx:12`, `:17` | 7 |
| 7 | Offline covers only pages already opened. Unopened stories and Bible books are missing. | `public/sw.js:6` | 7 |
| 8 | The offline asset cache has no size limit. That is harmless now but not with 3D files. | `public/sw.js` | 7 |
| 9 | Narration uses the device's built-in voice, so quality varies and it may be missing on TVs. No sound effects or music. | `story-reader.tsx`, `bible-reader.tsx` | 4, 6 |
| 10 | Text is often tiny: many styles use 0.55–0.68rem (about 9–11px). | `src/styles/*` | 5 |
| 11 | The grown-up gate always asks 8 × 6, so a child learns it once. | `src/components/parent-gate.tsx:8` | 5 |
| 12 | One profile per device, so siblings share progress. | `src/lib/profile-storage.ts` | 7 |
| 13 | Five equal tabs, one of which (Grown-ups) is not for the child. | `src/components/app-shell.tsx` | 5 |

## 3. The new experience

### One world, not a set of pages

The app opens on a small living landscape at the child's real time of day: dawn, daylight, dusk or stars. Every section is a place in it. Moving between sections flies the camera there; nothing cuts to a blank page.

| Place | Section | What the child does |
|---|---|---|
| Hilltop | Today | One glowing object starts today's story |
| Valley path | Stories | Swipe or arrow between miniature story worlds |
| Library tent | Bible | Pick a book from a 3D shelf, then read on a calm page |
| Campfire | Talk | Choose a feeling and get guided help |
| Lantern (corner) | Grown-ups | Gated settings |

Main navigation drops from five tabs to four; Grown-ups moves to the corner.

### Screen by screen

| Screen | New design |
|---|---|
| Landing | One full-screen 3D shot with "Start" and "For parents". Marketing details move to a panel. |
| Welcome | One screen: tap an age, confirm a grown-up knows, begin. The nickname becomes optional later. |
| Today | One primary action. Verse and life topic are two small objects that open in place. |
| Stories | Full-screen carousel of 3D dioramas. Search and themes sit behind one button. |
| Story player | Full screen, described in section 4. |
| Bible shelf | Old/New Testament switch, 3D shelf, "Continue reading" always visible. |
| Bible reader | Text stays flat, large and readable over a dimmed still scene. Page-turn mode by default, scrolling as an option. |
| Talk | Feelings as campfire lights. Safety and trusted-adult guidance keeps its current wording and prominence. |
| Grown-ups | Clear, conventional, mostly 2D. Settings do not benefit from 3D. |

Scrolling remains only for long Bible chapters in scroll mode, grown-up settings and legal text.

### Look and feel

- **Style:** lifelike people from commissioned models, in environments with realistic light, water, cloth, dust, weather and sound. The home world has landscape and animals but no people, so it stays fast everywhere.
- **Age tuning:** ages 3–8 get brighter, slower, closer scenes. Ages 13–18 get more restrained, film-like framing and colour.
- **Text:** never below 14px on phones or 24px on TVs at 1080p.
- **Motion:** every animation has a purpose, and the reduced-motion setting replaces flights with fades.

## 4. Stories as interactive films

### How the player works

1. Tap a story: the camera dives into its diorama and narration starts.
2. Each spoken sentence is captioned and highlighted as the scene plays.
3. One optional touch moment per scene, such as calming the waves. The story continues without it.
4. The wonder question, prayer and quiz happen inside the final scene.
5. Controls: play/pause, back, next, captions, exit. They fade when idle and return on any input.

Autoplay continues to the end, so a whole story can be watched with one tap.

The five age versions differ in length. Each shot therefore has a middle section that loops smoothly while the narration finishes, so the same performances serve every age.

### Scenes for the six stories

| Story | Shots | Touch moment |
|---|---|---|
| The World God Made (Genesis 1) | Darkness, first light, sea and land parting, plants, sun, moon and stars, animals, people | Touch to bring out stars and flowers |
| David and the Giant (1 Samuel 17) | Valley and two armies, Goliath's shadow, armour too heavy, five stones at the stream, the run, victory seen from a distance | Pick up five smooth stones |
| Jesus Calms the Storm (Mark 4) | Sunset departure, Jesus asleep, storm builds, "Peace! Be still!", glassy water under stars | Hold to still the waves |
| The Good Neighbour (Luke 10) | Rocky road, the traveller left hurt, two pass by, the Samaritan stops, ride to the inn, lamplit room | Offer water and a bandage |
| The Good Shepherd (John 10, Psalm 23) | Green hills, sheep called by name, one missing, dark valley, found, home at dusk | Follow the voice to the lost sheep |
| The First Easter (Luke 24, John 20) | Dawn garden, stone rolled away, two shining angels, women running, Mary hears her name, sunrise | Follow the light along the path |

### Content rules for scenes

- Each scene lists the verses it depicts. Anything invented for staging is marked for review.
- No injury is shown. The robbery and Goliath's fall happen off camera; ages 3–5 get the gentlest cut.
- Lightning is soft and never flashes more than three times a second.
- Clothing, buildings, plants and skin tones follow the ancient Near East.
- Proposed default for Jesus: seen from behind, at a distance or in warm light, with no detailed face. This must be settled before the character is commissioned, because it changes the model and its cost.
- Main characters are designed for this app. They must not resemble a real person unless that person has signed a release.

## 5. Technical design

### Stack

| Need | Choice | Reason |
|---|---|---|
| 3D | Three.js with React Three Fiber and selected Drei helpers | Fits the existing React and Next.js code. Current Fiber needs React below 19.4, so React must be pinned. |
| Graphics API | WebGL 2 | Widest reach. WebGPU can come later. |
| Interface motion | Existing Motion library | Already installed |
| Story timing | Small custom timeline driven by narration time | Keeps voice, captions and camera in step |
| Models | Compressed glTF with KTX2 textures | Small downloads, low memory |
| Film version | Video captured frame by frame from the High level | Lifelike people on devices that cannot draw them live, with one consistent look |
| Offline storage | Cache Storage for files, IndexedDB for pack status | Handles large downloads |

### Structure

- One 3D canvas lives in the shared layout and persists between screens. Creating one per page would lose the graphics context and break transitions.
- Real HTML sits above the canvas for all text and buttons, so screen readers, text scaling and search engines keep working.
- Each story gets a typed scene file listing shots, camera, characters, light, sound and verse references. The existing 6 × 5 story texts stay the source of truth, with sentences mapped to shots.
- 3D code loads after the first screen is usable.

Proposed folders:

```text
src/world/        canvas, camera, quality tiers, lighting, weather, water
src/scenes/       one folder per story, plus the home world
src/player/       timeline, narration, captions, controls
src/input/        touch, mouse, keyboard, TV remote, game controller
src/ui/           rebuilt interface components
public/packs/     versioned models, textures and audio per story
```

### Quality levels

Lifelike people are the most expensive thing in the app to draw. Every story therefore ships in two forms made from the same models: a live 3D version and a film version.

| Level | Typical device | How people appear |
|---|---|---|
| Live high | Desktop, strong laptop, recent high-end phone | Live 3D, up to 3 main characters on screen, full faces and shadows, 60 fps target |
| Live medium | Good phones and tablets | Live 3D, up to 2 main characters, lighter models, 30 fps |
| Film | Older phones, most TVs, weak laptops | Pre-rendered video of each shot, with the same captions, controls and touch moments |
| Still | Data saver, or video unavailable | High-quality still frame per shot with gentle motion |

The level is chosen by a short speed test, can drop during a story without losing the child's place, and can be overridden by a grown-up.

### Budgets, checked in CI

| Item | Limit |
|---|---|
| JavaScript before the first screen works | 260 KB compressed (Today currently ships about 258 KB) |
| 3D engine, loaded afterwards | 250 KB compressed |
| Home world | 3 MB |
| One story, live high | 25 MB |
| One story, live medium | 15 MB |
| One story, film | 28 MB at 1080p, 14 MB at 720p (72 seconds of shots) |
| One story, still | 2 MB |
| Largest Contentful Paint, mid-range phone on 4G | 2.5 s |
| Response to a tap | Under 200 ms |

These story sizes are about three times those in the earlier storybook version. The first shot loads before the rest, so a story can start without the full download. All budgets are starting targets, to be confirmed with the test character.

## 6. Devices

| Device | Layout and input |
|---|---|
| Phone | Portrait and landscape, thumb-reach controls, swipe, safe areas for notches |
| Tablet | Split layouts in landscape, touch and pencil |
| Laptop and desktop | Mouse, full keyboard control, wide and ultrawide framing |
| Smart TV | Arrow keys, OK and Back, large focus ring, 5% safe margin, game controller |

**TV limits to know about**

- According to the manufacturers' published tables, 2025 LG and Samsung TVs use Chromium 120; 2024 models use 108; 2023 models use 94.
- Proposed support: film version by default on TVs from 2022 on, live 3D only where a TV passes the speed test, and unsupported before 2022. Phase 3 checks whether Next.js can be built for those older engines.
- Most smart TVs do not install PWAs. They run the app in the TV browser. App-store versions for LG, Samsung and Android TV would each need a thin wrapper, developer account and store review, so they are a separate later project.

## 7. PWA and features

**Offline and install**

- "Save for offline" for each story, each Bible book, and the whole Bible, with sizes shown.
- Core app, today's story and the current Bible book saved automatically, respecting data-saver.
- Updates wait until the child is not in a story, then apply quietly.
- Storage limit, oldest-first cleanup, and a screen for grown-ups to manage it.
- Install guidance for iPhone and iPad, richer manifest with screenshots, resume where you left off.

**For children**

- Word-by-word highlighting during narration where timing data exists, sentence-level elsewhere.
- Progress as lights appearing in the night sky. No streaks, coins or pressure to return.
- "My treasures": saved verses, prayers and finished scenes in one 3D shelf.
- Free-look mode in finished story worlds.

**For families**

- Several child profiles on one device.
- Bedtime mode: dim light, slower voice, stops after one story.
- Watch-together mode for TV, with discussion prompts for grown-ups.
- Daily time limit, sound, motion and 3D quality controls.
- Backup and restore by file, so no account is needed.

**Kept out on purpose:** ads, trackers, public profiles, open-ended AI chat and child-directed notifications. They conflict with the app's existing safety commitments.

## 8. Accessibility

- Target WCAG 2.2 AA.
- Everything works by keyboard, switch and TV remote.
- Captions on by default, with audio descriptions of each shot for screen readers.
- Separate volume for voice, music and effects.
- Reduced motion, high contrast, and a dyslexia-friendly font option.
- Touch targets of at least 48px, or 64px for ages 3–5.

## 9. Commissioning the models

### Cast

| Group | Count | Who |
|---|---|---|
| Main | 7 | Jesus, Peter, David, Goliath, the Samaritan, the injured traveller, Mary Magdalene |
| Supporting | 12 | Saul, priest, Levite, innkeeper, Joanna, Mary the mother of James, one angel in two variations, three more disciples, the man and woman in Genesis |
| Background | 4 | Base people with interchangeable clothing, for armies, crowds and travellers |
| Animals | 7 | Sheep, lamb, donkey, lion, deer, bird, fish |

The Genesis man and woman appear only at a distance or in silhouette. Jesus appears in three stories, so his model is reused.

### What each studio must deliver

| Item | Requirement |
|---|---|
| Main characters | Three detail levels: about 60,000, 25,000 and 10,000 triangles |
| Supporting and background | Two detail levels: about 25,000 and 8,000 triangles |
| Skeleton | One shared skeleton for all people, with no more than 55 bones in the medium version |
| Faces | 52 standard expression shapes plus speech shapes for main characters; a reduced set for supporting |
| Textures | 2K face and body masters, 1K versions for medium, no more than 4 materials each |
| Hair and cloth | Lightweight hair strips, not strand hair; robes rigged with bones |
| Performance | Named animation clips for each shot, with a loopable middle section |
| Files | glTF 2.0 plus editable source files and full-size textures |
| Look | Historically grounded clothing and skin tones, no visible injuries, approved concept art before modelling |

The triangle and bone limits are in line with published web guides ([character models](https://threejsresources.com/guides/character-models), [performance guide](https://goodhandover.co.uk/guides/threejs-webgl-performance-guide/), [avatar guide](https://docs.mint.gg/guides/ready-player-me-avaturn-and-mpfb2-modular-3d-avatar-rigging-and-glb-guide)), but those are rules of thumb. The test character decides the final numbers.

### Rights the contract must include

- Ownership, or a permanent worldwide licence, for web, offline, TV, app stores, video and promotion.
- **Permission to serve the model files publicly.** A web app sends models to the browser, where they can be copied. Many stock licences restrict this.
- The right to edit the models and to have other artists extend them.
- Written confirmation of any scanned people, stock parts, AI tools or third-party software used, with releases.
- If a studio starts from Epic's MetaHuman, written confirmation of its terms. [Epic says](https://www.metahuman.com/ai-info) they may be used outside Unreal Engine, but I found no confirmation covering public model files on a website.

### Indicative cost

These come from vendors' own marketing pages, in US dollars, and are not quotes. Rates used: $5,500–27,500 per main character ([Almighty's guide](https://almighty.you/blog/order-3d-game-character-art-pricing-rigging-poly-budgets-guide): $5,000–25,000 for the model plus $500–2,500 for rig and animations), and $5,500 per supporting and $1,500 per background character ([Cobweb Games](https://www.cobwebgames.com/blog/how-much-does-3d-game-animation-cost)).

| Stage | Contents | Indicative cost |
|---|---|---|
| Test character | Peter | $5,500–27,500 |
| Pilot story | Peter, Jesus, three disciples | $27,500–71,500 (includes the test character) |
| Full cast | 23 people | $110,500–264,500 (includes the pilot) |

Not included: animals, shot-by-shot performances beyond a basic set, detailed facial rigs where priced separately, environment models, voice recording, revisions, tax and contingency.

The same guide quotes 25–48 working days per realistic character from a specialist studio. A studio can work on several at once, so ask for a full schedule with the quote.

**Ways to lower the cost, in order of preference**

1. Commission only the pilot cast, then decide on the rest.
2. Build supporting characters from the four background bases with new heads and clothing.
3. Commission main characters only, and license ready-made models for everyone else if their licence allows public web delivery.

### How to choose a studio

1. Send the same brief to at least three studios. Ask for a fixed price, schedule, revision limit and real-time web samples, not only rendered images.
2. Pay by milestone: concept art, untextured model, textured model, rig and expressions, animation, final files.
3. Order one test character before signing for the rest.
4. Hold the final payment until the files pass the acceptance check in section 11.

## 10. Phases

Nothing is built until you approve this plan. The live site stays as it is until you approve a release.

| Phase | What happens | Done when |
|---|---|---|
| 1. Brief | Style guide, character sheets, shot lists for all six stories, studio brief and contract checklist | You and the theological reviewer approve the brief, including how Jesus is shown |
| 2. Quotes | At least three studios respond to the same brief | You choose a studio and approve a budget |
| 3. Test character | Studio makes Peter. I build a small test page to view him on real devices, and check older TV browsers and the security policy changes. | He looks right to you, parents and children, and runs within budget |
| 4. Pilot story | Studio delivers the storm cast. I build the story player, sea, boat, weather, sound and film version. | One tap plays the full story in all five age versions, with no scrolling |
| 5. App rebuild | 3D world, navigation, every screen, touch, keyboard and TV control | Every target in section 2 is met |
| 6. Remaining stories | Studio delivers the cast in batches, and I build each story as its cast arrives | Every shot has its verse reference and passes content checks |
| 7. PWA and family features | Offline packs, safe updates, profiles, bedtime and watch-together modes | A saved story plays in airplane mode, and old profiles carry over without loss |
| 8. Hardening and release | Real-device testing, accessibility audit, tuning, docs | All budgets and tests pass and you sign off |

**Two stopping points protect the budget.** After phase 3 you will have paid for one character. After phase 4 you will have paid for one story. If the look or performance is wrong at either point, change direction before ordering more.

**Working in parallel.** Phases 5 and 7 do not depend on the models, so they can run while the studio works.

### Time

My own working time is roughly 4–5 hours in total: about 50 minutes writing some 400,000 tokens, and the rest on builds, tests, film capture and visual correction. The visual correction is the least certain part.

The studio's schedule will set the release date. Your reviews, theological and safeguarding approval, voice recording and physical-device testing are also outside that figure.

## 11. Testing

- **Existing tests:** all 32 stay, and profile migration tests are added.
- **Browser tests:** key journeys in Chromium, Firefox and WebKit at phone, tablet, laptop, 1080p and 4K sizes.
- **Automatic checks:** no scrolling on the listed screens, main action always visible, tap counts, offline playback, remote-only navigation.
- **Visual checks:** fixed-time screenshots of every story shot at each quality level.
- **Model acceptance:** an automatic check of every delivered file for size, triangles, bones, textures, expression shapes, clip names and scale, followed by viewing on real devices.
- **Content checks:** the build fails if a shot lacks a verse reference, caption or description.
- **Family viewing:** parents and children, especially ages 3–5, see the test character and the pilot story before more is ordered.
- **Real devices:** at least one iPhone, one mid-range Android phone, one iPad, one LG or Samsung TV, and one Android TV.

## 12. Risks

| Risk | Response |
|---|---|
| Lifelike faces look unsettling, above all to ages 3–5 | Family viewing of the test character. Wider shots, fewer close-ups and softer light for the youngest. |
| Cost grows | Fixed prices, milestone payments, revision limits and two stopping points |
| Studio delivers late | App rebuild and PWA work continue. Stories release one at a time. |
| Models are too heavy for phones and TVs | Three detail levels, film version, and automatic checks before final payment |
| Models are copied from the public site | Contract allows public delivery, and editable source files are never published |
| Characters look inconsistent | One lead studio, one style guide, one shared skeleton |
| Depictions cause offence | Approval of concept art before modelling, and review before release |
| Large downloads on mobile data | First shot loads first, data-saver support, explicit offline downloads |
| Existing progress is lost | The version 1 profile is migrated, tested, and kept as a backup |

The project's own checklist (`docs/CONTENT_AND_SAFETY.md`) already requires named theological and safeguarding reviewers, and illustration rights, before public launch. Lifelike characters make early theological review more important, because changes after modelling cost money.

## 13. Decisions

| # | Decision | Status |
|---|---|---|
| 1 | Visual style | **Decided:** lifelike people from commissioned models |
| 2 | Budget ceiling | Needed before phase 2. Recommendation: approve the test character first, then the pilot. |
| 3 | How Jesus is shown | Needed to finish phase 1. Recommendation: from behind, at a distance or in light, without a detailed face. |
| 4 | Theological reviewer | Needed to finish phase 1. A named person must approve the character sheets. |
| 5 | Narration | Recommendation: device voice for testing, recorded human narration for release. A synthetic voice beside lifelike people would break the realism. |
| 6 | TV scope | Recommendation: browser support now, store apps later |
