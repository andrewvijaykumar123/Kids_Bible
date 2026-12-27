# Commissioned character models

Until a model is listed here, the app draws a simple stand-in figure.

1. Put the delivered `.glb` file in this folder.
2. Add it to `manifest.json`, keyed by character id: `{ "peter": "/models/peter.glb" }`.
3. Animation clips must be named after poses: `stand`, `walk`, `run`, `sit`, `lie`, `kneel`, `raise`.

Character ids: jesus, peter, disciple-a, disciple-b, david, goliath, saul, soldier, traveller,
samaritan, priest, levite, innkeeper, mary-magdalene, joanna, angel, shepherd, adam, eve.

Models must be about 1.7 units tall, with feet at the origin, facing +Z. Uncompressed glTF only:
Draco, Meshopt and KTX2 need decoders that are not yet wired in (see `src/world/actor.tsx`).
