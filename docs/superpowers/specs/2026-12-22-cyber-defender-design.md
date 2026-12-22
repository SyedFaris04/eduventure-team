# Cyber Defender: design (approved 2026-12-22)

**Why:** this copy is group Fastapper's SSE3308 project, "Cybersecurity Awareness Game: teach users to identify and
respond to cybersecurity threats" (presentation 4 Jan 2027). The lecturer asked for Cloudflare, an ORM for the database,
and RSA. The rubric is mapped in `docs/project/RUBRIC.md`.

**Goals:** cyber missions that are played, not only answered; a server API with real CRUD; RSA used for something that
needs it; a session timeout; a cyber look that runs at least as smoothly as before; evidence a marker can check.
**Not goals:** moving the existing game off Supabase; rewriting its economy; real-money or real-malware anything.
**It fails if:** the live game breaks, an answer key reaches the browser early, or a claim in the documents isn't true.

## Approaches
1. **Cloudflare Worker + D1 through Drizzle ORM for the new cyber features; Supabase keeps login and the world (chosen).**
   The live game can't be broken by it, and no database password is needed.
2. Drizzle on the Supabase database: one database, but the Worker would hold its password and bypass every RLS rule.
3. Move everything to D1: 90 migrations of database functions to rewrite before 4 January. Too risky.

## Parts
- **`server/api`**: Hono routes → services → Drizzle → D1. Zod checks every input.
- **Who you are:** the Supabase access token, verified in the Worker against Supabase's public ES256 key. Roles come from
  the game's own `admin_roles` through `my_roles()`, so there is one list of admins.
- **Tables:** `players`, `sessions`, `missions`, `mission_items`, `attempts`, `attempt_answers`, `reports`,
  `certificates`, `audit_logs`.
- **Missions:** phishing inbox, strong login, RSA vault, ransomware outbreak. The browser gets items without answers;
  the server marks each answer once and then reveals it. The RSA and network rules are one shared file, so the browser
  can animate a move and the server can replay it.
- **RSA:** two separate 3072-bit keys, private halves only in Worker secrets.
  - *RSA-PSS* signs certificates. Anyone can check one at `/verify/:code`, in the browser, with the public key.
  - *RSA-OAEP* wraps a fresh AES-256-GCM key for each scam report, so D1 only ever stores ciphertext.
- **Sessions:** accounts are signed out after 30 idle minutes, in the browser and refused by the Worker. Players see
  their devices and can sign the others out. Guests are exempt: signing one out would delete their hero for good.
- **Without the server** (`VITE_CYBER_API_URL` not set) the game works as before and Cyber HQ says it isn't connected.
- **Cyber only:** Language Hall and non-cyber Code Academy links are hidden, nothing is deleted.
- **Look:** a dark neon theme for Welcome and Cyber HQ, a Cyber HQ building in the world, malware monsters, better light
  and water, measured before and after.

## Left to the builder
File layout, copy, exact colours, mission content (reviewed by the team before 4 January).
