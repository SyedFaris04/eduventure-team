# Setting up your copy of EDUVENTURE

This repository (`SyedFaris04/eduventure-team`) is a **separate copy** of EDUVENTURE, taken on 2 Dec 2026 with its full
history. It shares nothing with the original project (`SyedFaris04/eduventure`), and changes here can never affect it.

What makes it separate:

| | The original | This copy |
|---|---|---|
| Website and game | `syedfaris04.github.io/eduventure/` | `syedfaris04.github.io/eduventure-team/` |
| Database (Supabase) | the original's project | **your own project** (step 2); there is no built-in fallback |
| Android app ID | `com.eduventure.app` | `com.eduventureteam.app` (installs beside the original, never replaces it) |
| App download | the original's releases | this repository's releases |
| Saved settings in the browser | `eduventure.*` | `eduventure-team.*` (the two sites never mix them) |
| Multiplayer server (Cloudflare) | the original's | your own (step 5, optional) |

Until step 2 is done, every push runs the tests but **publishes nothing**.

## 1. On your computer

1. Install Node.js 22 and Git, clone this repository, then run `npm ci`.
2. Copy `.env.example` to `.env.local` (never commit it). You will fill it in during step 2.
3. Run `npm run dev` for the game and `npm run dev:site` for the website.

## 2. Your own database (Supabase, free)

1. At supabase.com, create a project, then open **Project Settings → API** (or **Connect**). Copy the **Project URL** and
   the **publishable** key. Never use the `service_role` or secret key in the app.
2. Put both in `.env.local` as `VITE_SUPABASE_URL=` and `VITE_SUPABASE_PUBLISHABLE_KEY=`.
3. Load the whole database (tables, rules, functions and all 630 questions) into your project.
   **Already done** for the team's project `ffatluwsbeakgnsdfyvn` on 2 Dec 2026. These steps are for another fresh database:
   - `npx supabase login` (your own Supabase account);
   - `npx supabase link --project-ref <your-project-ref>`;
   - `npx supabase db push`. On a fresh database this stops at the 4th file, because the questions need the subject
     list first;
   - `npx supabase db query --linked --yes -f supabase/seed.sql` loads the reference lists (levels, countries,
     curricula, grades, subjects and safe names);
   - `npx supabase db push` again loads the rest.
4. The questions and lessons load as **in review**: a person has to approve them before players see them (step 8).
5. In Supabase, go to **Authentication → Sign In / Providers**. Turn on **Anonymous sign-ins** (the game's "Start Your
   Adventure" uses them) and **Email**.
6. Go to **Authentication → URL Configuration** and add `https://syedfaris04.github.io/eduventure-team/play/**` to the
   **Redirect URLs**.
7. On GitHub, the repository owner opens **Settings → Secrets and variables → Actions → Variables** and adds
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` with the same values. Only the owner can open Settings.

8. Make yourself an admin, then publish the questions:
   - In the game, use **Create Account** with an email (an admin needs a real account, not a guest).
   - In Supabase, open **SQL Editor** and run this, with your email:
     ```sql
     insert into public.admin_roles (user_id, role) select id, 'admin' from auth.users where email = 'you@example.com';
     ```
   - In the game, open `/admin` and set **Subject: Cybersecurity**. Select all of them and click **Approve + Publish**.
     This copy's battles ask **only cybersecurity** (decision #83). Leave the other subjects unpublished, or they come back into battles.
   - Leave the **Lessons** page alone: this copy hides the language and coding lessons (decision #84).

## 3. Publishing the website and game (GitHub Pages)

1. As owner, go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to `main`, or run **Actions → Release → Run workflow**. The website appears at
   https://syedfaris04.github.io/eduventure-team/ and the game at `/eduventure-team/play/`.

## 4. The Android app (optional)

The app is signed with **your own** key. The original's key is not in this repository and must never be.
1. Make a key once, and keep it and its password somewhere safe outside the repository:
   `keytool -genkeypair -v -keystore eduventure-team.jks -alias eduventure -keyalg RSA -keysize 2048 -validity 10000`
2. As owner, add two **Secrets** under **Settings → Secrets and variables → Actions**:
   - `ANDROID_KEYSTORE_BASE64`: the `.jks` file in base64;
   - `ANDROID_KEYSTORE_PASSWORD`: its password.
3. The next push builds the APK, which appears at
   https://github.com/SyedFaris04/eduventure-team/releases/latest/download/eduventure.apk.

## 5. Multiplayer (optional)

Players see each other through a small Cloudflare room server in `server/rooms`.
1. Create a free Cloudflare account, then in `server/rooms` run `npx wrangler login`.
2. In `server/rooms/wrangler.toml`, set `SUPABASE_URL` to your Supabase project's address.
3. Run `npm install`, then `npm run deploy`, then `npx wrangler secret put SUPABASE_PUBLISHABLE_KEY` and paste your
   publishable key.
4. As owner, add the printed `wss://…workers.dev` address as the repository variable `VITE_ROOMS_URL` (and in
   `.env.local`).

## 6. Cyber HQ (Cloudflare Worker, D1 and RSA)

The four missions, the signed certificate and the encrypted reports need the team's own free Cloudflare account. The
steps are in [`server/api/README.md`](server/api/README.md): log in, create the D1 database, deploy, add three secrets, then add the
printed address as the repository variable `VITE_CYBER_API_URL`. Until then, Cyber HQ says that it isn't connected and the
rest of the game works as usual. You can run all of it on your own computer without an account.

## Good to know

- `CLAUDE.md`, `docs/ROADMAP.md`, `docs/decisions.md` and `docs/TRACKER.md` describe how the project was built. Older entries
  name the original's services: they are history, not settings.
- Tests that use a database (`npm run test:rls`, `npm run test:e2e`) need your own project in `.env.local`, and
  `.env.test.local` for an admin account (see `.env.example`).
