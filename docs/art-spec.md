# Art spec: how the 3D art is made and changed

The style is the loading picture (`public/assets/loading/eduventure-loading.png`): a sunny anime storybook. Big heads, large
eyes, round chunky shapes, bright grass, pink-roofed castle, soft two-step shadows and a thin dark outline.

## From script to game

1. **Sculpt.** `art/sculpt.py` is the toolkit: simple shapes are blended like clay, turned into a mesh and thinned out.
   `art/hero.py` (with the newer looks from `art/wardrobe.py`), `art/creatures.py` (with the pet skins' armour from `art/skins.py`), `art/world.py` and `art/arena.py` describe the
   models with it.
2. **Pack.** Each script writes one "kit" in `src/world3d/art/` (`hero-kit.json`, `creature-kit.json`, `world-kit.json`, `arena-kit.json`).
3. **Draw.** `kit.ts` unpacks a model, `toon.ts` gives it the shaded look and the outline.

To rebuild a kit, from the repository root (needs `pip install numpy scikit-image fast-simplification`):

```
PYTHONPATH=art python art/hero.py
PYTHONPATH=art python art/creatures.py
PYTHONPATH=art python art/world.py
PYTHONPATH=art python art/arena.py
```

Then run `npx vitest run src/world3d` (it checks that every model the game asks for exists and stays inside its triangle
budget), look at the result on `/dev/hero` and `/dev/world?place=greenhaven`, and retake the pictures with
`DEV_URL=http://localhost:5273 node scripts/story-stills.mjs`.

## Rules

- 1 unit = 1 tile, Y up, feet or base on y = 0, facing +z.
- Colours that the player can change (hair, clothes, skin) are named slots, not fixed colours.
- Heroes and villagers share the skeleton in `public/assets/models/rig.glb`; every shape on it is ours.
- Ready fruit trees keep their fruit and herb bushes their flowers, so players can tell what can be harvested.
- Original work only: nothing traced or copied from other games. New downloads go in `docs/art-credits.md`.
