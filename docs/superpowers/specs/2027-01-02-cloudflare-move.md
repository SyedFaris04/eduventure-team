# Moving the game to Cloudflare D1 and Drizzle, one part at a time

**Why:** the lecturer asked for Cloudflare and an ORM, and the owner wants more of the game on them than Cyber HQ alone
(2 January 2027). The game must play the same after every step.

**How big it is:** the Supabase side has 92 tables and 247 database functions. Most of the functions hold the game's rules
(gold, XP, battles), and D1 can't run them: each one has to become TypeScript in `server/api` with its own tests. So the
parts that stand alone move first, and gold and XP, which everything touches, move last.

## The rules for every part

1. The same behaviour and the same limits, written as tests in `server/api/test` before the code.
2. Tables in `server/api/src/db/schema.ts`, reached only through Drizzle. No hand-written queries.
3. Who the player is comes from the Supabase token; age and roles are asked from Supabase, never taken from the browser.
4. RSA only where words must stay secret or a result must be provable (sealed words, signed certificates). Passwords stay
   hashed, and all traffic stays on HTTPS. RSA is not used to store ordinary game data.
5. Nobody loses anything: what is already in Supabase stays readable until it is moved or finished with.
6. Order when going live: the D1 table, then the Worker, then the game. The other way round breaks the live game.
7. The old Supabase functions stay until the part has run well for a while, so a part can be undone with one revert.

## The parts

| Part | Supabase tables | Tied to | Status |
|---|---|---|---|
| 0. Cyber HQ: missions, reports, certificates, devices, log | none (made for D1) | nothing | Live |
| 1. Player feedback and the admin's inbox | `feedback` | the age band | Live since 2 January 2027 |
| 2. Friend chat, and reported messages | `friend_messages` | friends, parents' settings, player reports (all three stay in Supabase for now) | Live since 2 January 2027 |
| 3. Teacher classes | 3 tables | learning records, parents (both stay in Supabase for now) | Built and tested on 2 January 2027; not online yet |
| 4. Friends, requests and blocks | 5 tables | duels, island visits, parents' settings, the room server | Planned |
| 5. Reports about players; the camp message board | `player_reports`, `board_notes`, `note_reports`, `blocked_words` | bans, the shared world, camp projects | Planned, once players can reach them (below) |
| 6. Questions, battles and learning records | about 20 tables | almost everything | Planned, a project of its own |
| 7. Gold, XP, items, pets, islands, missions and duels | the rest | almost everything | Planned, last |

**Why reports and the camp board moved back** (found on 2 January 2027): the live team game has no room server, so nobody meets another
player in the world to report them, and the whiteboard isn't built at any of the five camps (100 wood and 60 stone each, none given yet),
so the message board is closed. Friend chat works today between any two players who are friends.

**Stays on Supabase:** sign-up, sign-in, email confirmation and password reset (Supabase Auth). Cloudflare has no ready-made
service for players' passwords, and writing our own would be less safe.
