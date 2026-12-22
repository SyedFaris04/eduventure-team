# Cyber Defender: project report and evidence

SSE3308 K1, group **Fastapper**. Topic: *Cybersecurity Awareness Game: develop an interactive game that teaches users to
identify and respond to cybersecurity threats.*

EDUVENTURE Team Edition is a 3D browser game. Players explore islands, battle monsters by answering cybersecurity
questions, and train in **Cyber HQ**: four hands-on missions that end in a certificate signed with RSA.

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
  PLAYERS ||--o| CERTIFICATES : earns
  MISSIONS ||--|{ MISSION_ITEMS : has
  MISSIONS ||--o{ ATTEMPTS : "is played in"
  ATTEMPTS ||--o{ ATTEMPT_ANSWERS : records
  MISSION_ITEMS ||--o{ ATTEMPT_ANSWERS : "is answered by"
```

`audit_logs` stands alone, so the history survives when a player or mission is deleted.

| CRUD | Player | Admin |
|---|---|---|
| Create | report, attempt, answer, certificate | mission, item |
| Read | own missions, reports, devices | every report, statistics, audit log |
| Update | own report while it is new | mission, item, report status |
| Delete | own report, other devices' sign-ins | mission, item |

## Evidence for each criterion

| Criterion (marks) | What we built | Where to look |
|---|---|---|
| **Immersive and interactive experience (20)** | A 3D world with battles, bosses and pets. Four missions with six kinds of play: inspect an email, forge a passphrase, put steps in order, choose, turn an RSA key, stop ransomware on a live network map. Every answer gets sound, movement and an explanation | `src/world3d`, `src/features/cyber/play` |
| **Frontend and UI/UX (15)** | Works on laptops and on phones held sideways with no scrolling; 7 languages; keyboard control; automatic accessibility checks; reduced-motion support | `CyberFrame.tsx`, `tests/e2e/cyber.spec.ts`, `a11y.spec.ts` |
| **Backend and server logic (15)** | A REST API that marks every answer on the server, never sends an answer key early, decides passes, and issues certificates | `server/api/src/http`, `src/game/marking.ts` |
| **Database design and integration (15)** | Nine related tables with foreign keys, indexes and unique rules; migrations; full CRUD through Drizzle ORM | `server/api/src/db/schema.ts`, `migrations/` |
| **Web application security (15)** | See the next section | `server/api/src/http/auth.ts`, `sealing.ts` |
| **System functionality and integration (10)** | One sign-in for the game and the API. A browser test plays the whole path: sign in, four missions, certificate, forgery check, report, devices | `npm run test:e2e:cyber` |
| **Code quality and testing (5)** | Strict TypeScript, small files, unit, API and browser tests, automatic tests on every push | `server/api/test`, `.github/workflows/release.yml` |
| **Documentation and demonstration (5)** | This report, `server/api/README.md`, `docs/decisions.md`, the demo script below | `docs/` |

## Security

| Threat | Defence | Show it |
|---|---|---|
| Stolen or weak passwords | Supabase Auth stores only **bcrypt** hashes. Passwords need 10–72 characters. We never see or store a password | Supabase dashboard; `authentication/schemas.ts` |
| Fake sign-in | The Worker checks the token's ES256 signature, issuer, audience and expiry | `requirePlayer` in `auth.ts` |
| Doing an admin's work as a player | **Role-based access control**: every `/admin` request asks the database for the role again | Open `/cyber/control` as a player: "Admins only." |
| Reading someone else's data | Each query also filters by the signed-in player; another player's report answers "not found" | `reports.ts`, API tests |
| SQL injection | Every query is built by Drizzle with **bound parameters**; no SQL is joined from text | API test "can’t be found by an injected id" |
| Cross-site scripting | React shows text as text; the API sends a strict Content-Security-Policy | Report `<img src=x onerror=alert(1)>`: it appears as plain words |
| Bad input | **zod** checks everything again on the server, after the browser's own checks; 64 KB limit | `schemas.ts` |
| Unattended or stolen session | Accounts are signed out after **30 idle minutes**, in the browser *and* on the server; "Sign out all other devices" | Cyber HQ → My devices |
| Flooding | 60 requests a minute per player, 10 for writing | `wrangler.toml` |
| Forged certificate | **RSA-PSS** signature, 3072-bit key, checked in the visitor's browser | Change one letter of the name on the certificate page |
| Leaked reports | **RSA-OAEP + AES-256-GCM**: encrypted in the browser; the database holds only ciphertext | Browser network tab, or the row in D1 |
| Unnoticed admin changes | Audit log of every change | Control room → audit |

**Why RSA is used with AES.** RSA can only encrypt a few hundred bytes. As in HTTPS and secure email, a new random AES
key encrypts the report, and RSA encrypts that key. The reports are encrypted between the player and the server and
while stored; an admin in the control room can read them, so this is not end-to-end encryption.

**Limits we know about.** A guest is not signed out when idle, because a guest who is signed out can never get their hero
back. The RSA mission uses tiny primes so the sums can be followed; real keys are 3072 bits.

## Demonstration (about 8 minutes)

1. **The problem (30 s).** Open the welcome page. One sentence: people lose money to scams they could have spotted.
2. **The world (60 s).** Enter the world, battle a monster, get one answer wrong on purpose and read the explanation.
3. **Phishing Inbox (90 s).** Tap the clues in the bank email and report it.
4. **The RSA Vault (90 s).** Move the key machine's slider until the message opens. Explain *n*, *e* and *d*.
5. **Ransomware (60 s).** Unplug the wrong computer first and watch it spread, start again, then save the backup.
6. **Certificate (60 s).** Claim it, then change one letter of the name: the signature fails.
7. **Security (90 s).** Send a scam report with the browser's network tab open: only ciphertext leaves. Open `/cyber/control`
   as a player (refused), then as an admin; change a report's status and show the audit log.
8. **Code (30 s).** The Drizzle schema, then `npm test`.

Before the day: use an account that has already passed three missions, have an admin account ready in a second browser,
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
