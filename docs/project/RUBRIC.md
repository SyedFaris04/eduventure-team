# Cyber Defender: project report and evidence

**Slides:** <https://syedfaris04.github.io/eduventure-team/slides/> (one slide for each criterion; keys below).

SSE3308 K1, group **Fastapper**. Topic: *Cybersecurity Awareness Game: develop an interactive game that teaches users to
identify and respond to cybersecurity threats.*

EDUVENTURE Team Edition is a 3D browser game. Players explore islands, battle monsters by answering cybersecurity
questions, and train in **Cyber HQ**: four hands-on missions that end in a certificate signed with RSA.

The 3D characters, pets, monsters, houses, trees and islands are our own models, sculpted by the Python scripts in `art/` to
match our loading picture. Only the invisible skeleton that moves the heroes was downloaded (public domain).

## Checklist

✅ = built and tested.

| Asked for | Status | How |
|---|---|---|
| **Frontend:** HTML, CSS, JavaScript | ✅ | React and TypeScript, Tailwind CSS, Three.js |
| **Backend:** Node.js, PHP, Python or similar | ✅ | TypeScript API, live on Cloudflare Workers (`server/api`): <https://eduventure-cyber-api.eduventure-game.workers.dev/health> |
| **Database** | ✅ | Cloudflare D1 (SQLite), sixteen related tables, for Cyber HQ, friend chat, teacher classes and player feedback; PostgreSQL (Supabase) for the game world, [moving part by part](../superpowers/specs/2027-01-02-cloudflare-move.md) |
| **ORM** (lecturer) | ✅ | Drizzle ORM: every query, relation and migration |
| **Cloudflare** (lecturer) | ✅ | Live Worker, D1 database and rate limits |
| **RSA** (lecturer) | ✅ | RSA-PSS signatures and RSA-OAEP encryption, 3072-bit keys |
| **CRUD** | ✅ | Players: reports. Teachers: classes and quests. Admins: missions and questions |
| **Interactivity:** dynamic content, interaction, animation | ✅ | 3D world, battles, six kinds of mission play |
| **Authentication:** registration, login, email and password | ✅ | Supabase Auth, email confirmation, password reset |
| **Authorization:** admin and user roles | ✅ | Checked by the API on every admin request |
| **Password security:** hashing | ✅ | bcrypt (Supabase Auth), a strength meter, common passwords refused |
| **Input validation:** client and server | ✅ | zod in the forms and again in the API |
| **SQL injection prevention** | ✅ | Bound parameters in every query |
| **XSS prevention** | ✅ | React escapes output; a Content-Security-Policy on the pages and the API |
| **Session security:** timeout, logout | ✅ | 30 idle minutes, sign out, sign out other devices |
| **Secure storage and access control** | ✅ | Reports stored encrypted; each query limited to its owner; row-level security |
| **Testing and error handling** | ✅ | Unit and API tests and a website check on every push; browser tests that play the game, run before a release; an error screen instead of a blank page |
| **Documentation** | ✅ | The project documentation, this evidence list, README files, decision log, demo script |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React game<br/>Three.js world] --> HQ[Cyber HQ]
    HQ --> WC[WebCrypto<br/>seal reports, verify signatures]
  end
  subgraph Cloudflare
    W[Worker API<br/>Hono + zod] --> O[Drizzle ORM] --> D[(D1 database)]
    W --> K[RSA-3072<br/>private keys]
  end
  subgraph Supabase
    A[Auth<br/>bcrypt, signed tokens]
    P[(PostgreSQL<br/>hero, world, questions)]
  end
  UI -->|sign in| A
  UI --> P
  HQ -->|HTTPS + token| W
  W -->|public keys, my_roles| A
```

## Database (D1, through Drizzle ORM)

```mermaid
erDiagram
  PLAYERS ||--o{ SESSIONS : "signs in on"
  PLAYERS ||--o{ ATTEMPTS : plays
  PLAYERS ||--o{ REPORTS : writes
  PLAYERS ||--o{ FEEDBACK : sends
  PLAYERS ||--o{ CHAT_MESSAGES : writes
  CHATS ||--o{ CHAT_MESSAGES : holds
  PLAYERS ||--o| CERTIFICATES : earns
  MISSIONS ||--|{ MISSION_ITEMS : has
  MISSIONS ||--o{ ATTEMPTS : "is played in"
  ATTEMPTS ||--o{ ATTEMPT_ANSWERS : records
  MISSION_ITEMS ||--o{ ATTEMPT_ANSWERS : "is answered by"
```

`audit_logs` stands alone, so the history survives when a player or mission is deleted.

| CRUD | Player | Admin |
|---|---|---|
| Create | report, feedback, message to a friend, attempt, answer, certificate | mission, item |
| Read | own missions, reports, devices, chats | every report, feedback, reported messages, statistics, audit log |
| Update | own report while it is new | mission, item, report status, feedback status |
| Delete | own report, other devices' sign-ins | mission, item |

## Evidence for each criterion

| Criterion (marks) | What we built | Where to look |
|---|---|---|
| **Immersive and interactive experience (20)** | A storybook 3D world of our own models, with battles, bosses and pets. Player duels fought in a 3D colosseum, where the first right answer attacks in a short cutscene. Heroes with 15 hairstyles, 11 tops and 9 weapons to choose from, all free. Six pets to raise, with five skins that change their coat, armour and arena strike. Four missions with six kinds of play: inspect an email, forge a passphrase, put steps in order, choose, turn an RSA key, stop ransomware on a live network map. Every island, page, fight and festival has its own music, over birds, rain or a cheering crowd. Every answer gets sound, movement and an explanation | `src/world3d`, `src/world3d/arena`, `art/`, `src/features/cyber/play` |
| **Frontend and UI/UX (15)** | One storybook style from the website to the world; works on laptops and on phones held sideways with no scrolling; 7 languages; keyboard control; automatic accessibility checks; reduced-motion support | `CyberFrame.tsx`, `tests/e2e/cyber.spec.ts`, `a11y.spec.ts` |
| **Backend and server logic (15)** | A REST API that marks every answer on the server, never sends an answer key early, decides passes, and issues certificates | `server/api/src/http`, `src/game/marking.ts` |
| **Database design and integration (15)** | Sixteen related tables with foreign keys, indexes and unique rules; migrations; full CRUD through Drizzle ORM, with an admin form for missions and questions | `server/api/src/db/schema.ts`, `migrations/`, `ControlRoomPage.tsx` |
| **Web application security (15)** | See the next section | `server/api/src/http/auth.ts`, `sealing.ts` |
| **System functionality and integration (10)** | One sign-in for the game and the API. Browser tests play the whole path: sign in, four missions, certificate, forgery check, report, devices, and the admin's control room | `npm run test:e2e:cyber` |
| **Code quality and testing (5)** | Strict TypeScript, small files, unit, API and browser tests, automatic tests on every push | `server/api/test`, `.github/workflows/release.yml` |
| **Documentation and demonstration (5)** | This report, `server/api/README.md`, `docs/decisions.md`, the demo script below | `docs/`, `site/slides` |

## Security

| Threat | Defence | Show it |
|---|---|---|
| Stolen or weak passwords | Supabase Auth stores only **bcrypt** hashes. The forms ask for 10–72 characters, show a strength meter and refuse common passwords. We never see or store a password | Sign up with `Password123!`: refused. `authentication/password.ts` |
| Fake sign-in | The Worker checks the token's ES256 signature, issuer, audience and expiry | `requirePlayer` in `auth.ts` |
| Doing an admin's work as a player | **Role-based access control**: every `/admin` request asks the database for the role again | Open `/cyber/control` as a player: "Admins only." |
| Reading someone else's data | Each query also filters by the signed-in player; another player's report answers "not found" | `reports.ts`, API tests |
| SQL injection | Every query is built by Drizzle with **bound parameters**; no SQL is joined from text | API test "can’t be found by an injected id" |
| Cross-site scripting | React shows text as text. A **Content-Security-Policy** on the pages lets only our own scripts run, and the API sends a stricter one | Report `<img src=x onerror=alert(1)>`: it appears as plain words. `vite.csp.ts` |
| Bad input | **zod** checks everything again on the server, after the browser's own checks; 64 KB limit | `schemas.ts` |
| Unattended or stolen session | Accounts are signed out after **30 idle minutes**, in the browser *and* on the server; "Sign out all other devices" | Cyber HQ → My devices |
| Flooding | 60 requests a minute per player, 10 for writing | `wrangler.toml` |
| Forged certificate | **RSA-PSS** signature, 3072-bit key, checked in the visitor's browser | Change one letter of the name on the certificate page |
| A leaked database | **RSA-OAEP + AES-256-GCM**: reports and feedback are encrypted in the browser, and friend chat by the server with a key for each pair of friends, itself locked with RSA; the database holds only ciphertext | Browser network tab, or the row in D1 |
| Unnoticed admin changes | Audit log of every change | Control room → audit |

**Why RSA is used with AES.** RSA can only encrypt a few hundred bytes. As in HTTPS and secure email, a new random AES
key encrypts the report, and RSA encrypts that key. The reports are encrypted between the player and the server and
while stored; an admin in the control room can read them, so this is not end-to-end encryption. Friend chat isn't either: the
server has to read a message to check it for phone numbers and bad words, which a game for children needs.

**Limits we know about.** A guest is not signed out when idle, because a guest who is signed out can never get their hero
back. The RSA mission uses tiny primes so the sums can be followed; real keys are 3072 bits. GitHub Pages can't send
security headers, so the pages carry their policy in a `<meta>` tag, which can't stop another site from framing them.

## The slides

The deck runs in the browser, beside the game: a cover, one slide for each criterion, and a closing slide. The arena fight, the
server's replies and the RSA check on the slides are real; anything recorded says so.

| Key | Does |
|---|---|
| → or a clicker | next slide |
| ← | previous slide |
| 1 to 8 | that criterion |
| P | presenter window: what to say, what to press, likely questions, a clock |
| N | the notes on the slide itself |
| M, F | sound, full screen |

Members' names are typed on the cover of the computer that presents; they are kept only in that browser. Without a network the
live buttons show the reply recorded on 31 December and say so. The words are in `site/slides/content.ts`, and
`content.test.ts` checks its numbers against the code.

## Demonstration (about 9 minutes)

1. **The problem (30 s).** Open the welcome page. One sentence: people lose money to scams they could have spotted.
2. **The world (60 s).** Enter the world, battle a monster, get one answer wrong on purpose and read the explanation.
3. **Phishing Inbox (90 s).** Tap the clues in the bank email and report it.
4. **The RSA Vault (90 s).** Move the key machine's slider until the message opens. Explain *n*, *e* and *d*.
5. **Ransomware (60 s).** Unplug the wrong computer first and watch it spread, start again, then save the backup.
6. **Certificate (60 s).** Claim it, then change one letter of the name: the signature fails.
7. **Security (90 s).** Send a scam report with the browser's network tab open: only ciphertext leaves. Open `/cyber/control`
   as a player (refused), then as an admin; change a report's status and show the audit log.
8. **Code and Cloudflare (60 s).** The Drizzle schema, `npm test`, then the `reports` table in the Cloudflare dashboard (D1):
   only ciphertext.

### Before the day

- [ ] Supabase → Authentication → Sign In / Providers → Email: set **Minimum password length** to 10. The server still accepts
      6, so only the form asks for 10.
- [ ] Give one team member the `admin` role (`SETUP-YOUR-COPY.md`, step 2.8), then handle a report in `/cyber/control` in the published
      game. (Done 30 December: a real admin opens the control room there. Not tried there yet: handling a report.)
- [ ] Register the demo accounts early: each needs its confirmation email opened, and the free plan sends only a few an hour.

Use an account that has already passed three missions, have an admin account ready in a second browser,
and record a backup video in case the network fails.

## Who should be able to explain what

Every member should be able to answer these without notes:

- Why does changing one letter break the signature? (The hash changes, and only the private key can sign the new hash.)
- What is the difference between signing and encrypting with RSA? (Private key signs, public key checks; public key
  encrypts, private key opens.)
- Why is a password hashed and not encrypted? (Nobody, including us, should be able to turn it back.)
- How does an ORM help against SQL injection? (Values travel separately from the query, so they are never run as SQL.)
- What is checked in the browser, and why is it checked again on the server? (Anyone can change what a browser sends.)

## Credits and tools

Built on the EDUVENTURE project with AI assistance (Claude Code). Art and library credits: `docs/art-credits.md`. All
companies, people and addresses in the missions are invented.
