# Cyber Defender API

The backend of Cyber HQ: a **Cloudflare Worker** (Hono) with a **Cloudflare D1** database, reached only through
**Drizzle ORM**. It marks the four missions, signs certificates with RSA, keeps encrypted scam reports, friend chat, teacher
classes and player feedback, and enforces sessions and roles. More of the game is [moving here part by part](../../docs/superpowers/specs/2027-01-02-cloudflare-move.md). Players sign in with the game's own Supabase account.

## Run it on your computer (no Cloudflare account needed)

```bash
cd server/api
npm ci
npm run gen:keys     # writes .dev.vars with two new RSA-3072 private keys; then paste the Supabase publishable key into it
npm run db:local     # creates the local D1 database and loads the missions
npm run dev          # http://localhost:8790/health should answer {"ok":true}
```

In the repository's main folder, put `VITE_CYBER_API_URL=http://localhost:8790` in `.env.local` and run `npm run dev`.

- `npm test`: rules and API tests on a real SQLite database. `npm run typecheck`: types.
- `npm run test:e2e:cyber` (main folder): a browser plays every mission against this Worker.

## The live server

Online since 29 December 2026 on the owner's free Cloudflare account: https://eduventure-cyber-api.eduventure-game.workers.dev
([is it alive?](https://eduventure-cyber-api.eduventure-game.workers.dev/health), [public keys](https://eduventure-cyber-api.eduventure-game.workers.dev/keys)).
In the [Cloudflare dashboard](https://dash.cloudflare.com), the Worker is under **Workers & Pages → `eduventure-cyber-api`** and the
database under **Storage & Databases → D1 → `eduventure-cyber`**. That account also runs a different project's room server and
databases: leave those alone.

Only someone signed in to that account can change it (`npx wrangler login`, then in `server/api`):

- **New code:** `npm test`, then `npx wrangler deploy`. Pushing to GitHub does not update the Worker.
- **New tables or missions:** `npm run db:remote`, before the deploy.
- **Erasing a player** (after deleting their account in Supabase): delete their row in the `players` table. Their reports,
  feedback, chat messages, classes, attempts, certificate and devices go with it.
- **What is it doing?** `npx wrangler tail` shows each request as it happens.
- **The RSA keys** exist only as Worker secrets and in the owner's private backup. **If they are lost or replaced, old
  certificates stop verifying and old reports can't be opened.** Never commit them or paste them in a chat.

The free plan allows 100,000 requests a day for the whole account and about 10 ms of computing per request. Most of ours
take less; opening several RSA-sealed reports takes about 20 ms, which Cloudflare has let through. That is why the control room
lists only 20 reports at a time.

### Setting it up again on another account

1. `npx wrangler login`
2. `npx wrangler d1 create eduventure-cyber`, then put the printed `database_id` in `wrangler.toml`.
3. `npm run db:remote` creates the tables and loads the missions.
4. `npx wrangler deploy`. It prints the address.
5. Add the three secrets with `npx wrangler secret put <NAME>`: `SUPABASE_PUBLISHABLE_KEY` (the publishable key the game uses),
   `RSA_SIGN_PRIVATE_JWK` and `RSA_BOX_PRIVATE_JWK` (from the backup, or new ones from `node scripts/gen-keys.mjs --print`).
6. Check `<address>/health` and `<address>/keys`.
7. On GitHub: **Settings → Secrets and variables → Actions → Variables**, add `VITE_CYBER_API_URL` with the new address, then
   run **Actions → Release** again.

An **admin** is a player with the `admin` role in the game's `admin_roles` table (SETUP-YOUR-COPY.md, step 2.8). Admins
get a gear button in Cyber HQ that opens the control room (`/cyber/control`).

## Changing the database or the missions

- Tables: edit `src/db/schema.ts`, then `npm run db:generate` writes the migration. Commit both.
- Missions: edit them in the control room, or edit `content/missions.ts` and run `npm run gen:seed`. The seed only adds
  rows that are missing, so it never undoes an admin's edits.

## Where things are

| Path | What |
|---|---|
| `src/app.ts` | Security headers, CORS, size limit, error handler, routes |
| `src/http/auth.ts` | Token check, idle timeout, role check, rate limits |
| `src/http/*.ts` | One file per resource: missions, reports, certificates, feedback, chat, classes, sessions, admin |
| `src/game/schemas.ts` | Every accepted input, as zod schemas |
| `src/game/marking.ts`, `rules.ts` | Scoring, RSA arithmetic, the ransomware simulation |
| `src/game/sealing.ts` | Browser side of the encryption: verify a signature, seal a report |
| `src/crypto.ts` | Server side: sign, open; each chat's own key |
| `src/db/schema.ts` | Tables and relations |

## Routes

| Route | Who | What |
|---|---|---|
| `GET /health`, `/keys`, `/verify/:code` | anyone | Alive; the two public keys; one certificate |
| `GET /missions`, `POST /missions/:id/attempts`, `POST /attempts/:id/answers` | player | Play. The answer key is sent only after an answer |
| `GET POST /reports`, `PUT DELETE /reports/:id` | player, own rows only | Scam reports |
| `GET /certificates/mine`, `POST /certificates` | player | The signed certificate |
| `POST /feedback` | player | Stars, a ready-made sentence and, from 13 up, sealed words. Five an hour |
| `GET /feedback`, `POST /feedback/:id/done` | admin, moderator | The newest 20 new notes, without who sent them |
| `GET /chat/unread`, `GET POST /chat/:friend`, `POST /chat/messages/:id/report` | player, own friends only | Friend chat. Supabase says who is a friend and who may type |
| `GET /chat/reported` | admin, moderator | The newest 20 reported messages |
| `GET POST /classes`, `DELETE /classes/:id`, `GET /classes/:id/report`, `POST /classes/:id/quests`, `DELETE /classes/:id/quests/:quest`, `DELETE /classes/:id/students/:student` | teacher (18 or over, not a guest), own classes only | Classes, their quests and how each student is doing |
| `GET POST /classes/joined`, `DELETE /classes/joined/:id` | player | My classes. Loading them counts my progress. Under 18 only with a parent's approval |
| `GET DELETE /classes/child/:child`, `DELETE /classes/child/:child/:id` | that child's parent | See the child's classes and take the child out |
| `GET /sessions`, `POST /sessions/touch`, `DELETE /sessions/others`, `DELETE /sessions/:id` | player | Devices |
| `/admin/*` | admin | Missions and items, report status, revoke, statistics, audit log |
