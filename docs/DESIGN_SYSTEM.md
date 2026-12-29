# Kids Bible experience system

**North star:** a living illustrated storybook. Light, path, and layered paper connect the journey from wonder to Scripture to a faithful next step.

## Design principles

1. **One focal moment per screen.** Illustration and type lead; supporting cards stay quiet.
2. **Motion explains place.** Shared artwork means continuity. Directional page turns mean movement. A single completion light means progress.
3. **Calm is part of safety.** Companion, safeguarding, parent, offline, and error surfaces never use theatrical motion.
4. **Age changes intensity, not the brand.** The same world becomes softer for little explorers and more restrained for older teens.
5. **Motion is optional.** Every interaction remains usable and understandable with reduced motion, keyboard input, or no View Transition support.

## Tokens

Motion tokens live in `src/lib/motion.ts` and are mirrored as CSS custom properties in `src/styles/experience.css`.

| Token | CSS | Use |
|---|---|---|
| Instant | `--motion-instant` | Press and icon feedback |
| Fast | `--motion-fast` | Hover, selection, small panels |
| Standard | `--motion-standard` | Cards, accordions, local state |
| Scene | `--motion-scene` | Routes and shared artwork |
| Celebration | `MOTION.celebration` | One-time completion light |

Use transform and opacity. Do not animate layout dimensions, filters, or large shadows on long-running scenes.

## Shared primitives

`src/components/motion.tsx` provides:

- `MotionProvider`: reduced-motion defaults and shared easing.
- `PageTransition`: stable route entrance beneath the application shell.
- `Reveal`: one-time section entrance.
- `Stagger` / `StaggerItem`: short grouped entrances.
- `ScrollProgress`: the thin gold reading-progress line.

`src/components/story-artwork.tsx` adds pointer depth only on fine-pointer devices and only for priority scenes. It does not run on touch or reduced motion.

## Signature interactions

- **Story World Portal:** `ViewTransition` shares the artwork name between story cards and the reader. The name comes from `storyTransitionName()`.
- **Living page turn:** the reader tracks forward/back direction and applies a short paper rotation through Motion.
- **Living navigation:** active rail and mobile navigation surfaces use shared layout motion.
- **Light the path:** story completion reveals a single expanding light ring.
- **Scripture illumination:** selected promises crossfade while theme filtering keeps spatial continuity.
- **Age worlds:** onboarding copy and mini-landscape transition as the age path changes.
- **Time-aware Today:** presentation follows local morning, afternoon, or evening without changing reading contrast.

## Responsive expectations

- Mobile: one-column reading, full-width artwork, floating bottom navigation from 600px, 44–48px targets.
- Tablet: two columns where content remains readable; floating pill navigation.
- Desktop: persistent rail, balanced illustration/read split.
- Wide and TV: additional whitespace and larger controls, never an unbounded text measure.
- Short landscape: compact header, shorter illustration frames, controls kept in view.

Validate 320, 390, 768, 1024, 1440, 1920, and 2560px; mobile landscape; 200% zoom; large text; reduced motion; keyboard and coarse pointer.

## Accessibility guardrails

- Keep essential information outside motion.
- Respect `prefers-reduced-motion`; CSS disables ambient and View Transition movement.
- Do not use typewriter output for Scripture or Companion guidance.
- Keep focus visible on every themed surface.
- Never require a swipe; buttons and keyboard navigation are always present.
- Do not add flashing, repeated confetti, autoplaying sound, or motion that blocks reading.

## Themes

`profile.theme` (`system | day | night | bedtime`) sets `data-theme` on `<html>` from `MotionRoot`. Day tokens live in `base.css`; `src/styles/theme.css` remaps them for night and bedtime (warm, dimmed, slower motion). Never hard-code a light surface: use `--glass-rgb`, `--tint-rgb`, `--gold-rgb` (translucent surfaces) and `--ink-fill` (dark filled controls) so every theme stays legible.

## Worlds, readers and preferences

- `data-world` (the reader's age path) changes corner radii, accent and press feel in `src/styles/worlds.css`. 3 to 5 is rounder and bouncier; 16 to 18 is quieter and hides the mascot.
- `data-reading="easy"` adds letter, word and line spacing; `data-contrast="high"` removes texture and uses solid borders. Both are set from the profile in `MotionRoot`.
- Interface strings live in `src/lib/i18n.ts` (English with a Spanish catalog). Add keys to `EN` first; a test fails if an offered locale is missing a key. Story, Bible and companion text are not translated yet.
- Several readers share a device through `src/lib/family.ts`: the active reader stays in normal profile storage, and the rest are parked and swapped in, so every screen works unchanged.

## Progress and memory verses

- `src/lib/gamify.ts`: forgiving streaks (one grace day, re-earned weekly) and badges. Activity is recorded when a story, topic, or verse is completed. Nothing ranks or shames.
- `src/lib/games.ts`: pure rules for the Bible games. Content lives in `src/content/games/`, one file per game so each route loads only its own. The wrong answers in `src/content/stories/story-quiz.ts` are handwritten because every child sees them; keep them gentle.
- `src/lib/memory.ts`: Leitner-box spaced repetition. Higher boxes hide more words; the `/memory` route hosts the trainer.
- All of it is local-first profile data, parsed defensively in `parseProfile`, so profiles saved earlier upgrade automatically.

## Adding a new animated surface

1. Start with CSS tokens for hover, press, and simple entrances.
2. Use `Reveal` for one section entrance, not every child.
3. Use `ViewTransition` only where the same object genuinely continues across routes.
4. Add a reduced-motion fallback and keyboard path.
5. Test mobile overflow, 200% zoom, and a mid-range device before merging.

## Validation

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Motion tests cover token ordering, easing validity, safe transition names, and directional page offsets.

## 3D cinema

- `src/cinema/` holds one shared 3D stage that sits behind every page. Pages choose what it shows with `setFeature`; other pages use `backdropFor`.
- Each story's set comes from its `SceneSpec`. Who appears is set in `src/components/scene/cast.ts`; stories not listed there are cast from keywords.
- The stage needs real graphics hardware and the `full` motion tier (`lite` is enough on TVs). Everyone else gets the story posters.
- Posters live in `public/posters/`. After changing a scene, run `node scripts/build-posters.mjs [slug ...]`.
- Jesus is shown from behind or in profile, never with a detailed face.
- The look is hand-painted: flat washes of warm light and cool shade, coloured ink outlines, brushed skies with standing cumulus, wild flowers, and soft, expressive faces. Keep it original: never copy a film studio's characters, scenes or name.
- People, animals and village houses are modelled and animated in Blender and stored in `public/actors/`. `actors.ts` loads only the ones a story needs, then recolours robes, hair and skin so no two look alike. If a file cannot load, the simpler figures in `people.ts` and `props.ts` stand in.
- The Blender scripts that make them are in `scripts/actors/`. Bodies, hair and face paint are adapted from Quaternius's Universal Base Characters (CC0); everything else is our own. Textures load separately from the models because the security policy blocks pictures packed inside them.
- `paint.ts` turns every `MeshStandardMaterial` in a finished set into gouache, so props are still modelled with ordinary materials. Set `material.userData.finish` to `leaf`, `ground`, `skin`, `cloth` or `water` when the default does not suit. Each sky's shade colour and brightness live in `LIGHTS` in `nature.ts`.
- `lens.ts` draws the ink outlines (high and medium quality) and the brush strokes and soft focus (high only). Low quality keeps the painted surfaces without either. Painted surfaces store how strongly to ink them in alpha, so anything transparent must not write alpha; `paintAll` takes care of that.
- `score.ts` plays the music and natural sounds, generated on the device.
- A storm calms from the first line that matches `PEACE` in `film.ts`.
- Film collections live in `src/content/sagas.ts`. The next film never starts by itself: the child chooses it.
- The stage sets `data-sky` on `<html>`. Accents use `--scene`, which always takes dark text.
