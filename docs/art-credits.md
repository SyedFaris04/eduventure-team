# Art credits

Every picture and 3D shape in the game is our own. Only an invisible animation skeleton and its movements (two files, below) are downloaded.

## Made for EDUVENTURE

All 3D models are sculpted by our own Python scripts in `art/` (decision #85): the heroes, hair, clothes, tools, pets,
monsters, bosses, trees, grass, flowers, rocks, houses, the castle, the gate, furniture, islands, and the arena with its
crowd and training robot. No model, texture or
art pack was downloaded for them. The faces and the ground and water patterns are drawn in code
(`src/world3d/hero/faceTexture.ts`, `src/world3d/groundPaint.ts`), and so are the lights and sparks of the arena's fights
(`src/world3d/arena/FightFx.tsx`).

The pictures in `public/assets/scene/`, `public/assets/regions/`, `site/public/hero-*.webp`, `site/public/arena.webp` and `site/public/stills/` are
rendered from those models by `scripts/story-stills.mjs`. The loading picture is the project owner's own artwork; it is the
style we matched. The scenery around its edges (`eduventure-loading-wide.webp`) was painted by an AI model, DreamShaper 8
Inpainting by Lykon (CreativeML OpenRAIL-M licence), run on our own computer. The model is not part of the game.

The sculpting scripts use three open-source Python libraries: NumPy, scikit-image and fast-simplification. They are tools, and
nothing of theirs is shipped in the game.

## KayKit by Kay Lousberg ([kaylousberg.com](https://www.kaylousberg.com))

Licence: **CC0 1.0** (public domain). From the pack's `LICENSE.txt`:

> This content is free to use in personal, educational and commercial projects.
> Support me by crediting Kay Lousberg, www.kaylousberg.com (this is not mandatory)

| File | Source (GitHub `KayKit-Game-Assets`) | What we use |
|---|---|---|
| `public/assets/models/rig.glb` | `KayKit-Character-Pack-Adventures-1.0` · `Characters/gltf/Knight.glb` | Only the invisible skeleton and 8 movements (idle, walk, run, cheer, hit, interact, swing, jump). Every mesh was removed. `npm run fetch:models` rebuilds the file |
| `public/assets/models/fight.glb` | the same file | 16 more movements for the arena (slashes, spells, shooting, throwing, a dodge, a hit, a fall, jumps). No visible shapes; downloaded only when a duel opens |
