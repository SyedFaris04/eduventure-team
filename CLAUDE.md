# EDUVENTURE (team copy)

Cybersecurity awareness game (SSE3308 K1, group Fastapper): a multiplayer RPG for primary-school to university learners. Web (React + a 3D world in React Three Fiber) first, Android and iOS via Capacitor later, Supabase for sign-in and the world, and a Cloudflare Worker + D1 + Drizzle ORM API for Cyber HQ (`server/api`).

- **Only cybersecurity content is shown** (decision #84). The Code Academy and Language Hall are hidden, not deleted; don't link to them.
- Marking rubric and where each point is covered: `docs/project/RUBRIC.md`. Keep it true when something changes.

**This repository is a separate copy** (`SyedFaris04/eduventure-team`, decision #82); see `SETUP-YOUR-COPY.md`.
- It uses its own Supabase project, GitHub Pages address (`/eduventure-team/`), Android app ID (`com.eduventureteam.app`) and signing key.
- Cyber HQ's API is live at `https://eduventure-cyber-api.eduventure-game.workers.dev`, on the owner's own Cloudflare account (decision #86). The same account runs the original's `eduventure-rooms` and the databases `student-db` and `carris-public`: never touch those. Pushing to GitHub doesn't deploy the API; `npx wrangler deploy` in `server/api` does, with the owner's approval.
- Never connect it to the original project's services (`SyedFaris04/eduventure`, Supabase project `itythivrujbfcucbxbxa`, `eduventure-rooms.eduventure-game.workers.dev`), and never push to the original repository.
- Older notes below and in `docs/` that name those services are history.

- Roadmap and phase order: `docs/ROADMAP.md`. Current phase task list: `docs/phases/phase-N.md`.
- Architecture decisions: `docs/decisions.md`. Add an entry when a decision is hard to reverse.
- Improvement roadmap and feature status: `docs/AUDIT-2026-11-28.md`. **Development tracker: `docs/TRACKER.md`** — update it at the end of every session (owner's standing instruction, 2026-11-28): phase, implemented, tested, implemented-but-untested, modified features, bugs found and fixed, blockers, files, database/security changes, performance, and the three most important next tasks. Never list planned work as implemented.
- Visual reference: `docs/reference/isometric-style.jpg` (mood only, never ship or copy it). Loading art: `public/assets/loading/eduventure-loading.png` (owner's own artwork); the game shows `eduventure-loading-wide.webp`, the same picture with scenery painted around it (decision #87).

## Workflow

Each phase: design chat, then build in small slices that each run before the next starts, then tests plus the phase's "done when" list, then a report, then the owner approves before the next phase. A phase is done when its checklist passes.

Branching (owner's standing instruction, 2026-11-16): build each phase on its own branch. When all checks pass with no errors, merge it into `main`, push `main` to GitHub (`origin`) and delete the local phase branch, without asking. If anything fails, do not merge; report instead.

## Standing rules

- XP, gold, items and rankings change only through database functions (`security definer`). The client never writes them; RLS makes those tables read-only to users.
- No fake players, fake chat or fake leaderboard rows. Show empty states instead.
- Every visible button works or is labelled as planned.
- A question is published only after a person approves it. Every question has a source, licence and learning objective. Answer keys are never readable by the client before answering.
- Age-band rules (under 13 / 13-17 / 18+) are enforced on the server, not only in the UI.
- No secret keys in the frontend. Only the Supabase publishable/anon key goes in `VITE_` vars. `.env.local` is never committed.
- Every database change is a migration file in `supabase/migrations/`.
- Nothing is reported as working (external service, APK, test) unless it was actually run.
- Add dependencies only when a phase first needs them.

## Commands

- `npm run dev` — dev server, also reachable from a phone on the same Wi-Fi
- `npm run build` — type-check (TypeScript 7) and production build
- `npm run build:pages` / `npm run check:pages` — the GitHub Pages site (game at `/eduventure/play/`) and its browser check; `.github/workflows/release.yml` runs both and builds the signed APK on every push to `main`. Never hard-code a root path (`'/assets/…'`, `location.origin + '/…'`): use `withBase` / `appUrl` from `src/app/base.ts`, and `pagePath` to read which page an address is.
- Website (`site/`, served at `/eduventure/`): `npm run dev:site`, `npm run build:site`; every word is in `site/copy.ts` (English and Malay, kept in step by a test). It reuses the game's 3D code, so a change to `HeroModel`, `buildMonster` or `buildPet` shows on the website too.
  - Its numbers and features must stay true to the game (decision #80).
  - Presentation (`site/slides/`, served at `/eduventure-team/slides/`): one slide for each rubric criterion. Words, notes and numbers are in `site/slides/content.ts`; `content.test.ts` checks the numbers against the code and `npm run check:pages` opens every slide. After a new test run, update `TESTS`.
  - Brand drawings live in `site/brand/art.ts`; run `npm run gen:brand` after changing them.
  - Gameplay pictures come only from `tests/e2e/site-shots.spec.ts` (and the certificate from `cyber.spec.ts` with `CYBER_SHOTS`), so nothing on the site is a mock-up.
  - Run `npx playwright test --project site` for the accessibility scan.
- Our own 3D art (decision #85, `docs/art-spec.md`): `PYTHONPATH=art python art/hero.py` (or `creatures.py`, `world.py`, `arena.py`) rebuilds the models in `src/world3d/art/*.json`; then `DEV_URL=http://localhost:5273 node scripts/story-stills.mjs` retakes the rendered pictures for the game and the website. Style reference: the loading picture. Never add a downloaded model.
- The arena's fights (decision #88): `src/world3d/arena/cuts.ts` says when everything in a cutscene happens; look at any moment on `/dev/arena?cut=ko&by=me&at=3100&weapon=quill&pet=naga&robot`. A new weapon needs a line in `WEAPON_STYLE` there (a test checks).
- Hero looks (decision #90): newer pieces are in `art/wardrobe.py` (rebuild with `hero.py`). A free piece needs its id in `src/features/character/appearance.ts` and names in the 7 locales, no SQL; long sleeves, long hems and hats are listed at the top of `buildHero.ts`. See pieces on `/dev/hero?part=top&only=baju_melayu,cyber_jacket&turn=0.6`.
- Music and sound (decision #91): which tune plays where is `musicFor` in `src/audio/director.ts`; the files are in `public/assets/audio/` (list each in `manifest.json` and `CREDITS.md`; CC0 or our own only, levelled to -16 LUFS). The festival tunes are ours: `python art/music.py raya` renders one (needs ffmpeg; set `FFMPEG` to its path).
- Pet skins (decision #89): the armour is in `art/skins.py` (rebuild with `creatures.py`), the coat's shader and colours in `src/world3d/pet/petSkins.ts`. A new skin also needs a shop item in a migration, a line in `src/features/shop/catalogue.ts` and names in the 7 locales. See them all on `/dev/hero?kit=skins`. A new column in `player_pets` must be added to `resting_pets` too.
- Published pages carry a Content-Security-Policy (`vite.csp.ts`): a new outside address or inline script must be added there, and `npm run check:pages` fails when something is blocked.
- Phones are landscape-only (decision #46): compact layouts use the `short:` variant, and `tests/e2e/landscape.spec.ts` must pass (every world panel and main button fits 740 × 360). New panels: no page scrolling at that size.
- My island catalogue: edit `content/island-items.json`, then `npm run gen:island` (writes a new migration; push it). Every item needs a model in `src/world3d/props/islandProps.ts` and a name in the 7 locales (tests check both).
- Android: `npx cap sync android` after changing `capacitor.config.json` or a Capacitor plugin. The release key is never in the repository (GitHub secrets; the owner keeps the backup).
  - The launcher icon and splash, the game's favicon and the website's brand files all come from `npm run gen:brand` (decision #81).
  - Don't edit those PNGs by hand.
- Cyber HQ's API (`server/api`, its README has every step): `npm run dev --prefix server/api` serves http://localhost:8790 (needs `server/api/.dev.vars`, from `npm run gen:keys`); set `VITE_CYBER_API_URL` to use it. `npm test --prefix server/api` runs its tests; `npm run test:e2e:cyber` plays every mission in a browser and runs the control room as an admin.
  - All database access goes through Drizzle (`src/db/schema.ts`; `npm run db:generate` writes the migration). Every input has a zod schema in `src/game/schemas.ts`.
  - RSA private keys live only in `.dev.vars` and Worker secrets, never in the repository. An answer key is sent only after an answer.
- Multiplayer room server (`server/rooms`, Cloudflare): `npm run dev --prefix server/rooms` serves ws://localhost:8787 (needs `server/rooms/.dev.vars` with `SUPABASE_PUBLISHABLE_KEY`); `node server/rooms/smoke.mjs` checks it; `npm run test:e2e:mp` runs the two-player test. The app connects only when `VITE_ROOMS_URL` is set. Deploy: `npm run deploy --prefix server/rooms` with `CLOUDFLARE_API_TOKEN`.
- `npm run gen:questions` / `npm run gen:lessons` — turn edited `content/questions` or `content/courses` files into migrations (the tests check, and run, the content first)
- After moving or adding harvest nodes (`t`, `o`, `c`, `v`) in a map, run `python scripts/gen-nodes.py`: it writes a migration listing every node, so the server only lets players harvest real ones.
- Festival dates live in the `festivals` table (Malaysia time). Confirm provisional dates and add next year's festivals as new rows (a migration, or the owner in the Supabase table editor). Check a festival before it starts with the admin preview in `/admin`, or `/dev/world?festival=cny` for the decorations.
- After editing `content/blocked-words.txt` (words a typed character name or camp-board note may not contain), run `python scripts/gen-blocked-words.py` (it writes a new, later migration each time) and push it, then `npx supabase db query --remote --yes -f tests/sql/names-ok.sql` and `-f tests/sql/text-ok.sql` must both report `wrong: 0`. Prefix short words with `=` (whole word only) so names like Nazim or Wan Kamal still pass.
- After adding questions with a KSSR/KSSM alignment, run `node scripts/tag-curriculum.mjs` (adds the curriculum tag), then `npm run gen:questions`.
