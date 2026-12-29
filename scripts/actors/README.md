# 3D figures

These Blender 5.3 scripts build the models in `public/actors/`.

1. Make a workspace folder with `pack/ubc/` (Quaternius's free Universal Base Characters, CC0) and an empty `work/`, and set `ACTORS_WORKSPACE` to it.
2. Build a model: `blender -b -P scripts/actors/figure.py -- woman`. Use `figure.py` for people, `beast.py` for the lion, donkey, horse, bull and camel, `sheep.py` for the sheep, and `house.py` for `house1` to `house3`. Each run saves previews in `work/`.
3. Shrink the results into the app: `python scripts/actors/pack.py public/actors woman lion house1`.
4. Redraw the posters: `node scripts/build-posters.mjs`.
