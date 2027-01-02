# EDUVENTURE development tracker

Updated at the end of every development session (owner's standing instruction, 28 Nov 2026). Newest session first.
Planned work is never listed as implemented. Statuses use the audit's words: WORKING, PARTIALLY WORKING,
NOT IMPLEMENTED, BROKEN, NEEDS VERIFICATION.

## Session 2 Jan 2027 (fourth): teacher classes move to Cloudflare

**1. Current phase:** the team project, branch `cf-classes`, decision #94. The plan: `docs/superpowers/specs/2027-01-02-cloudflare-move.md`.

**2. Implemented (WORKING, live since the night of 2 January):** part 3, teacher classes. Classes, members, quests and progress are stored in
Cloudflare D1 through Drizzle ORM (4 new tables, 12 new routes), with the rules of before: teachers are adults with an account, players under 18
need a parent's approval, teachers see hero names and learning only. A student's right answers are still counted in Supabase, as the student,
when they open Home or finish a battle. The pages look the same. The privacy page and the web slides (16 tables, 48 endpoints) say so too.

**3. Checked on this computer:** 777 unit tests, 85 API tests (9 new), a new browser test with a teacher, a student on a phone screen and a
parent in three browsers, the friend chat, Cyber HQ and control room browser tests, and the SQL file on a local Postgres (right project, wrong
project, run twice, an error halfway). The phone-screen,
accessibility and parent page tests passed too (the accessibility test found a hard-to-read error line in the class card: fixed), and the site build.

**4. Online, with the owner's approval:** the owner ran `2027-01-02-teacher-classes.sql` in the team's SQL editor (`ALL DONE`, 0 old classes, 0 old
members: nothing to move); then the D1 tables (`0003_classes.sql`), the Worker (version `415be25d-4a9f-4d56-8aea-c196cb799909`) and the game.
Checked live as a guest: the class card on Home, a wrong class code, the teacher page's text for guests, and the server's refusals. On
3 January all tests ran again on the published version: 777 unit, 85 API and 41 browser tests passed. The slides, documentation and script of the group have the new numbers.

**To go back:** Worker `9832a72e-00c6-455e-bccc-8135b909fa94` and a revert of the merge `c96aa6e`. Classes made since then would not show.

**Not checked (NEEDS VERIFICATION):** a real teacher, student and parent online.

**5. Next:** nothing more before the presentation on 4 January. Parts 4 to 7 are left.

## Session 2 Jan 2027 (third): friend chat moves to Cloudflare

**1. Current phase:** the team project, branch `cf-chat`, decision #93. The plan: `docs/superpowers/specs/2027-01-02-cloudflare-move.md`.

**2. Implemented (WORKING, live):** part 2, friend chat. The messages are stored in Cloudflare D1 through Drizzle
ORM (tables `chats` and `chat_messages`), with the rules of before: friends only, under 13 ready-made phrases, the word filter, 10 a minute and
300 a day, kept 30 days, reports to the moderators. Typed words are stored encrypted with a key for each pair of friends, locked with RSA.
Messages from before stay readable. The privacy page and the web slides (12 tables, 36 endpoints) say so too.

**3. Checked on this computer:** 766 unit tests, 76 API tests (8 new), a new browser test in which two friends chat in two browsers and an admin
reads the reported message, the Cyber HQ and control room browser tests, and the friends page and chat on a phone screen (740 x 360). The real
server program was also run against the team's Supabase with a new guest: its answers were as expected.

**Put online the same evening,** with the owner's approval: the D1 tables, the Worker, then the game. Checked on the live game with a new guest: the
Friends page, the privacy page and Cyber HQ open without errors, and the live server refuses chats with strangers and the staff's list. To go
back: deploy Worker version `2463f7be` again and revert merge `6fe814b` (messages sent since then would not show).

**Not checked (NEEDS VERIFICATION):** two real accounts that are friends chatting online. Guests can't have friends, so the team has to try it.

**4. Found:** reports about players and the camp message board can't be reached in the live team game, so they moved back in the plan
(no room server; no camp whiteboard has been built).

**5. Next:** part 3, teacher classes, after the presentation on 4 January.

## Session 2 Jan 2027 (second): the game starts moving to Cloudflare

**1. Current phase:** the team project, branch `cf-feedback`, decision #92. The plan: `docs/superpowers/specs/2027-01-02-cloudflare-move.md`.

**2. Implemented (WORKING, live):** part 1, player feedback. It is stored in Cloudflare D1 through Drizzle ORM, with the same rules as
before (under 13 choose sentences, no phone numbers or emails, five an hour). Typed words are encrypted with RSA and AES before they leave
the browser. Admins read old and new feedback in the same list. The privacy page and the web slides say so too.

**3. Checked on this computer:** 752 unit tests, 68 API tests (4 new), the browser tests of Cyber HQ and the control room with the real server
program (they now send feedback and read it as an admin), and the site build.

**4. Put online the same evening,** with the owner's approval: the D1 table, the Worker, then the game. Checked on the live game with a new
player: a typed note was sent encrypted and saved as ciphertext; typing without a birth year, a phone number, and reading the inbox as a
player were refused. To go back: deploy Worker version `5ce36f84` again and revert merge `c0c1307`.

**Not checked:** the live inbox in `/admin`, which needs the owner's admin account (one test note is waiting there).

**5. Next:** part 2, reports about players.

## Session 2 Jan 2027: the new demo film

**1. Current phase:** the team project, presentation on 4 January 2027. No change to the game.

**2. Made:** a demo film of 2 minutes 51 seconds (1920 x 1080) with 31 scenes of the real game, a short caption for each, the game's own music and
sound effects, and no voice. Filmed on a laptop with this repository's game, the team database and a local Cyber HQ server, with test players
and a test admin. Kept outside the repository, like the slides, with everything needed to change it. It replaces the 74-second film without sound.

**3. Checked:** every clip and the finished film were looked at as still pictures; sound level -16 LUFS, peak -0.9 dB, no silent gap. Nobody has
listened to it yet, and it has not been played on the classroom computer.

**4. Only named on the end card, not filmed:** friends, player duels, teacher classes, the parent page, the camp message board, learning streaks,
festival events and the Android app.

**5. Noticed (not fixed):** "My learning" can recommend a maths topic (for example Place value) although the game teaches cybersecurity only, and
Explore shows "Opens in Phase 9" on a closed region.

## Session 31 Dec 2026: the presentation and the documentation

**1. Current phase:** the team project, branch `slides`. The presentation is on 4 January 2027.

**2. Implemented (WORKING):**
- **PowerPoint slides,** the file that is handed in: a cover, one slide for each of the eight criteria, and an ending. The owner
  asked for a normal deck, so it has no quiz, buttons or animations: one click is the next slide. Native text and shapes, the game's fonts
  stored inside, speaker notes. It is not in the repository, because the team's names go on its cover; the owner has it, with a separate
  demo film and the first, interactive version.
- **The same slides as a web page** at `/slides/`, playable, with buttons that ask the live server (`site/slides`).
- **The project documentation,** kept as a document outside the repository for the same reason.
- **Fixed:** the buy button on the pet skins page now has the same name for screen readers as on the screen.

**3. Checked:** 752 unit tests, 64 API tests, 39 browser tests (1 skipped: it needs an admin account). The PowerPoint
file passes the format check, and all ten slides were shown in a real slideshow, one step for each slide. The Word file was opened in Word.

**4. Not checked:** the slides in Canva (its upload tool refuses PowerPoint files, so the owner has to import them by hand), and on the
projector or computer of the classroom.

## Session 30 Dec 2026 (sixth): music and sound for every place

**1. Current phase:** the team project, branch `sound-places`, decision #91.

**2. Implemented (WORKING):**
- **The arena:** its own theme in the lobby and for the winner, an orchestral battle tune for the fight, a murmuring crowd, and a real
  cheer and applause after a blow.
- **New music for** the welcome and sign-in screens, Home, the shop and skins, pets, Cyber HQ, its missions, monster battles, bosses, the
  school holidays, Chinese New Year, Raya, Merdeka and Deepavali. The six islands and the study pages keep theirs.
- **The sound of each island:** birds, a river, wind, and rain while it rains.
- An island's music goes on from where it stopped after a battle, instead of starting again.

**3. Checked:** unit tests; the real page with the real duel SQL in memory: a whole fight at 1280 x 720 and 740 x 360 with its sound
recorded and measured (this found the crowd louder than the music, now fixed), every page, all five festivals, a battle and a boss.

**Fixed, found by playing the live game:** the published game has a folder in its address (`/eduventure-team/play/world`), and three things
compared the whole address with `/world`, so they never worked online, only on the developer's computer:
- the music: every page and island of the live game played the study tune;
- the "turn your phone" screen covered the parent, teacher and sign-in pages, which are meant to work upright;
- Android's back button on Home went back a page instead of leaving the app.
`pagePath` in `src/app/base.ts` now reads the page, and `npm run check:pages` checks the first two on the published files.

**4. Not checked:** nobody has listened to the tracks yet; a real phone; a festival in the live game (none but the school holiday is on).

## Session 30 Dec 2026 (fifth): practice, pets and skins are on in the live game

- **The owner ran both migrations** (`20261230090000`, `20261230150000`) in the team's SQL editor; the result was "ALL DONE", 5 skins.
- **Checked in the live game as a new guest:** a practice fight against the robot (questions, cutscene, lives), the skins page with all
  five skins and prices, and the pet page. Not checked live: buying an egg or a skin, and typing a pet name (they were tested on a
  database in memory; a new guest has no gold).
- **Fixed:** after a round, 210 of the 221 explanations were cut off on a 1366 x 650 laptop window. Every screen now shows the right
  answer and the reason, as phones did; all 221 fit at 1366 x 650, 1280 x 720 and 740 x 360. It also drops a line that promised the
  topic would come back as a monster, which duels don't do.
- **Fixed:** the Intermediate and Advanced badges could not be read on the red name tag.
- **Changed:** the last blow's giant sword is now a keris of light. Standing on its point, the straight sword looked like a religious cross.
- **Website:** says there are six pets, five skins and a training robot (English and Malay).

## Session 30 Dec 2026 (fourth): thirty new hero looks

**1. Current phase:** the team project, branch `hero-looks`, decision #90. The last of the three parts the owner asked for (arena, pets,
heroes).

**2. Implemented:**
- **Thirty new free pieces:** 4 hairstyles (one a pinned hijab), 5 tops (baju Melayu and baju kurung among them), 4 bottoms, 3 pairs of
  shoes, 6 accessories (songkok, cap, headphones, cat ears, goggles, sunglasses), 5 weapons and 3 things for the back (cape, jet pack,
  wings). Three new hair or hijab colours.
- **Weapons change how a hero attacks in the arena,** never how strong they are.
- **Pictures zoom in on the part being chosen,** in the hero page, the shop and the festival stall. Things worn on the back are seen from behind.

**3. Tested and passed:** 736 unit tests; 12 browser tests (accessibility, and every page of the hero creator on three phone sizes); the 5
website tests; the production build and its page check. The shop, the hero page and arena attacks with the new weapons were checked by eye.

**4. Implemented but not fully tested:** a real phone.

**5. Existing features modified:** on phones the hero page shows at most 12 choices at a time, with arrows for the rest. The Knight Tabard's
badge is now a star (it was two crossed bars, which looked like a religious symbol).

**6. Bugs discovered and 7. fixed:** skin showed through long sleeves when an elbow bent; cheeks poked through the hijab; big hair stuck out
through hat brims.

**8. Remaining blockers:** none. This part needs no SQL, and the owner ran the arena's and the pets' migrations the same day.

**9. Files:** `art/wardrobe.py`, `art/hero.py`, `src/world3d/hero/buildHero.ts`, `src/world3d/snapshot.ts`,
`src/features/character/`. **10. Database and security changes:** none.

## Session 30 Dec 2026 (third): six pets, five skins, own names

**1. Current phase:** the team project, branch `pets-skins`, decision #89.

**2. Implemented:**
- **Three new pets:** a cat, a Malayan tiger and a baby T-rex, six in all, each growing through three ages. Players buy more eggs
  (250 gold) and call any of their pets.
- **Five skins** on a page of their own (`/pet/skins`), worn by the player's own pet on a stage: a moving coat, armour, and a strike of
  its own in the arena.
- **Own names:** typed by players of 13 and over with an account, from a list for everyone else. Names can be changed at any time.

**3. Tested and passed:** the database rules on a real PostgreSQL in memory (prices, double buying, switching, name rules by age, bad
words, rights); the unit tests; buying, renaming, switching and wearing played in a browser against that database at a laptop
and three phone sizes, as a player with an account and as a guest, plus the pages in Malay and Arabic; arena fights with skins ran without a dropped frame on
the test computer.

**4. Implemented but not fully tested:** a real phone; reduced motion by eye; `tests/rls/pet.test.ts` was updated but not run (it needs the
team's live database).

**5. Existing features modified:** the pet page, the shop's Pet corner (it links to the skins), and form messages, which now have a solid
background.

**6. Bugs discovered and 7. fixed:** green messages were hard to read over the scenery.

**8. Remaining blockers:** the migration `20261230150000_pet_collection.sql` must be run on the team's Supabase by the owner, after
`20261230090000_arena_fight.sql`. Until then the pet page works as before, and the skins page says "Skins open soon".

**9. Files:** `art/skins.py`, `art/creatures.py`, `src/world3d/pet/`, `src/features/pet/`, `src/features/shop/`. **10. Database and security
changes:** that migration.

## Session 30 Dec 2026 (second): the arena becomes a colosseum

**1. Current phase:** the team project, branch `arena-fight`, decision #88. The owner asked for arena fights with cutscenes, more pets
with skins, pet names of the player's own, and more hero looks. This session: the arena.

**2. Implemented:**
- **Duels are fought in a 3D colosseum** with both heroes and their pets. The first right answer attacks: a short cutscene that
  depends on the weapon (blade, bow, magic, ink), with the pet joining in. The last life ends in slow motion with a giant strike
  and a victory pose. No blood; the loser sits down dizzy. A Skip button ends any cutscene.
- **Practice** against a training robot, clearly labelled, for guests too. It never changes the ranking.
- The arena page shows the colosseum; the website has a picture and words about it.

**3. Tested and passed:** the database rules on a real PostgreSQL in memory (robot timing, lives, wins, no ranking in practice, leaving,
expiry, limits, rights); 727 unit tests; whole fights played in a browser at laptop and phone sizes, about 55-60 frames a
second; every one of the 221 published questions fits a 740 × 360 phone.

**4. Implemented but not fully tested:** sound by ear, reduced motion by eye, a real phone.

**5. Existing features modified:** the duel page and the arena page. The rules of a duel are the same, but a round now starts later, to
leave time for the cutscene.

**6. Bugs discovered and 7. fixed:** long questions and explanations were cut off on phones; the first hit of each fight stuttered.

**8. Remaining blockers:** the migration `20261230090000_arena_fight.sql` must be run on the team's Supabase by the owner. Until then
duels work in 3D, but practice is hidden and the opponent has the standard look.

**9. Files:** `src/world3d/arena/`, `src/features/duels/`, `art/arena.py`, `src/audio/`, `site/`. **10. Database and security changes:** that
migration.

## Session 30 Dec 2026: a full-screen loading picture

**1. Current phase:** the team project, branch `loading-full-screen`, decision #87.

**2. Implemented:** the loading picture fills laptops, phones and tablets; before, blurred bars showed at the sides.

**3. Tested and passed:** no gaps and no scrolling at six screen sizes (laptop window, full screen, phone, phone with the browser bar,
tablet, upright phone); the characters, bar and buttons still sit exactly on the picture; start works by touch.
The owner opened the live control room with a real admin account.

**4. Not fully tested:** a real phone.

**5. Existing features modified:** the loading screen only.

**6. Bugs discovered and 7. fixed:** the blurred bars. The rubric report said that all browser tests run on every push; it now says which
ones do.

**8. Remaining blockers:** none. **9. Files:** `src/features/loading/`, `src/app/bootTasks.ts`, `public/assets/loading/`, `docs/`.
**10. Database and security changes:** none.

## Session 29 Dec 2026: our own storybook art, and the rubric check

**1. Current phase:** the team project for SSE3308 (group Fastapper), branch `storybook-art`, decision #85. The owner asked for
characters like the loading picture, made by ourselves, with everything else to match, and for every rubric point to be covered.

**2. Implemented this session:**
- **Our own 3D models** (`art/`, Python): the hero with 11 hairstyles (one a hijab), clothes, tools and bags; 3 pets and the
  egg; the cat and the dinosaur; every monster and boss; trees, grass, flowers, rocks, houses, the castle, the gate and My
  island's furniture. Toon shading, a dark outline and painted faces that blink.
- **The world:** painted ground and water, a daylight sky with clouds and far islands, new light. Cyber HQ is the same gate in
  the evening.
- **The menus and the website** use the same scene and colours: a living 3D scene where there is a graphics chip, pictures
  rendered from the game's own models elsewhere. All gameplay screenshots were retaken.
- **Security:** a Content-Security-Policy on every published page; a password strength meter, and common passwords refused.
- **Error handling:** an error screen with a way back instead of a blank page.
- **Control room:** a normal form for writing questions (before, only JSON).
- **The rubric:** a checklist, new evidence and a "Before the day" list in `docs/project/RUBRIC.md`.
- **Cyber HQ is on Cloudflare** (decision #86): the Worker and its D1 database run on the owner's account at
  https://eduventure-cyber-api.eduventure-game.workers.dev, and the published game is built with that address.
- **The control room lists 20 reports at a time**, open ones first, so opening them stays cheap on the free plan.

**3. Tested and passed:**
- On the live server, from a browser: all four missions, the certificate and a forged one, a report written, changed and deleted,
  devices, and the admin page refused to a player. 56 requests, none failed; the slowest took 19 ms of computing time.
  The test players were deleted afterwards.
- 700 unit tests (1 skipped) and 64 API tests on a real SQLite database.
- 36 browser tests of the game and the website on this computer's graphics card (a 37th is skipped because it needs an admin
  account). Two failed at first because of the tests' own set-up; both were corrected and pass.
- `npm run test:e2e:cyber`: every mission, the certificate and a forged one, a sealed report, devices, and now the control
  room as an admin: a mission and a question added, changed and deleted, a report handled, all of it in the audit log.
- The published build played as a new guest, with the security policy on: nothing was blocked and no errors.
- `npm run build:pages` and `npm run check:pages`, which now also fails when the security policy blocks something.

**4. Implemented but not fully tested:**
- The new look and its speed on a real phone, and the Android app with the new security policy.
- The control room with a real admin account (the browser test signs its own token and runs the real API code).
- The 30-minute sign-out in a browser with a real account.

**5. Existing features modified:** every 3D scene, all page backdrops, the hero creator, Explore, sign-up and new password, the
control room, the festival stall, the website.

**6. Bugs discovered and 7. fixed:**
- Pet items in the shop and the festival stall had no picture for players without a pet.
- The visiting banner covered the tips box.
- The control room said "Loading…" forever to someone signed out.
- The website's 3D picture could freeze a computer without a graphics chip: it now shows a still picture.
- **Not fixed, needs the owner:** Supabase still accepts 6-character passwords, although the form asks for 10.

**8. Remaining blockers:** none. The owner's steps are under "Before the day" in `docs/project/RUBRIC.md`.

**9. Files modified:** `art/`, `src/world3d/`, `src/features/{landing,cyber,authentication,shop,festival,visits,world}/`, `src/app/`,
`site/`, `public/assets/`, `scripts/`, `tests/e2e/`, `vite.csp.ts`, `docs/`. Nine downloaded models were removed.

**10. Database and security changes:**
- The page security policy and the password rules above.
- **Unapproved questions are off in the team's live database.** The owner approved it and ran it in the SQL editor (the same
  change as `20261222090000_cyber_questions_only.sql`, only if every level has published cybersecurity questions). Result: 256
  cybersecurity questions published and none from other subjects. Checked in the live game as a new guest: 30 battle
  questions from 6 kinds of monster, all published cybersecurity questions.

**11. Performance observations:** on this laptop's graphics (Intel UHD, 1280 × 720, High): the village 111 frames a second (108
before), Technology City 129 (95 before), the forest 102; Low quality 199. The 3D models add about 1.7 MB (compressed) to the
first visit, then they are cached.

**12. Next three tasks**
1. **Owner:** put the API online with the team's Cloudflare account.
2. **Team:** read every mission text and correct anything wrong, then rehearse the demo in `docs/project/RUBRIC.md`.
3. **Team:** try the game on real phones and as an admin.

## Session 22 Dec 2026: Cyber HQ, and cybersecurity only

**1. Current phase:** the team project for SSE3308 (group Fastapper), branch `cyber-api`, decision #84. The owner approved
Cloudflare D1 with Drizzle, RSA, four missions, session security, better graphics and hiding the other lessons.

**2. Implemented this session:**
- **The API** (`server/api`): a Cloudflare Worker with D1 and Drizzle ORM. Nine tables, zod checks, rate limits, idle
  timeout, admin role checks and an audit log.
- **Cyber HQ** (`/cyber`): Phishing Inbox, Fortress Login, The RSA Vault and Ransomware Outbreak; a certificate signed with
  RSA-PSS that anyone can check at `/verify`; scam reports sealed with RSA-OAEP and AES; the player's devices; an admin
  control room.
- **Sign-out after 30 idle minutes** for accounts, in the browser and on the Worker.
- **Cybersecurity only:** the Academy and Hall are hidden; sign-up no longer asks for subjects; missions, achievements and
  museum items that need other subjects are left out; boss, board and island wording changed in 7 languages.
- **Graphics:** a firewall around the islands, data cables on the roads, malware bits, dusk light, a night welcome scene.
- **The website:** cybersecurity words, numbers, quiz and new real screenshots, in English and Malay.
- **CI** also type-checks and tests the API.

**3. Tested and passed:**
- 692 unit tests (1 skipped) and 63 API tests on a real SQLite database.
- `npm run test:e2e:cyber`: every mission, the certificate and a forged one, a sealed report, devices, an admin page refused.
- 36 other browser tests (a 37th is skipped because it needs an admin account), run on this computer's graphics card.
- `npm run build:pages` and `npm run check:pages`.

**4. Implemented but not fully tested:**
- The control room as a real admin in a browser (the API tests cover its routes).
- The 30-minute sign-out in a browser with a real account (its timing rule and the server side are tested).
- The new look on a real phone.
- Nothing runs on Cloudflare yet: the API has only run on this computer.

**5. Existing features modified:** Welcome, sign-in, sign-up, Home, Journal missions, world settings, pet page, parent
report, the world's lighting and roads, the website.

**6. Bugs discovered and 7. fixed:**
- Battles still asked other subjects: a development switch let unapproved questions in. The migration
  `20261222090000_cyber_questions_only.sql` turns it off. (Done on 29 Dec 2026, see that session.)
- The battle label showed "cybersecurity" without a name in any language.
- On small phones, settings shrank to a quarter size, and so did missions during a festival. Festival missions now have
  their own page.
- The festival badge's label didn't match its words (screen readers). The website tests used the original's address.

**8. Remaining blockers:** the team's own Cloudflare account, and approval to run the migration.

**9. Files modified:** `server/api/`, `src/features/cyber/`, `src/features/authentication/`, `src/world3d/`, `site/`,
`src/i18n/locales/`, `tests/e2e/`, `.github/workflows/release.yml`, `docs/`.

**10. Database and security changes:** the new D1 database (not deployed) and the migration above (not run).

**11. Performance observations:** on this laptop's graphics (Intel UHD, 1280 × 720), the village went from 124 to 108
frames a second and Technology City from 144 to 95. The slowest frame was 14 ms. Low quality turns the new effects off.

**12. Next three tasks**
1. **Owner:** approve the migration, and create the team's Cloudflare account so the API can go online.
2. **Team:** read every mission text and correct anything wrong, then rehearse the demo in `docs/project/RUBRIC.md`.
3. **Team:** try the game on real phones and as an admin.

## Session 2 Dec 2026: the brand in the game and the Android app

**1. Current phase:** the brand rollout the owner agreed to after the website redesign (branch `game-brand`, decision
#81). The owner chose "new icon and new splash".

**2. Implemented this session:**
- **Android launcher icon:** the compass-and-crystal symbol.
  - An adaptive foreground at every density on the night blue `#0A1640`.
  - Square and round icons for older launchers.
- **Android splash:** the gold logo and "Learn by Playing" on the night sky, at all 11 existing sizes (landscape and
  portrait).
- **The game:**
  - a favicon (SVG, 32 px, 180 px) and the tab title "EDUVENTURE";
  - the symbol beside the name on Welcome and Home.
- **One generator:** `npm run gen:brand` writes the website, game and Android files from `site/brand/art.ts`.

**3. Tested and passed:**
- **Unit tests:** 687 passed, 1 skipped. New brand checks: the game's copies match the website's, the page head links the
  favicon, the Android sizes are right at every density, and the background colour is set.
- **`npm run check:pages`** on the full Pages build. The built game's links carry the `/eduventure/play/` base, and the
  files are in the bundle.
- **`landscape.spec.ts`:** each page's main button fits a sideways phone, including Welcome and Home.
- **Type-check and build.** The Welcome page was checked by eye at 1280 × 720 and 740 × 360.

**4. Implemented but not fully tested:**
- The new icon and splash on a real phone; they need the next APK.
- How the adaptive icon looks under different launcher mask shapes.

**5. Existing features modified:** the Android icon and splash resources, the game's `index.html`, Welcome, Home, and the
brand generator.

**6. Bugs discovered:** none. **7. Bugs fixed:** none.

**8. Remaining blockers:** as before.

**9. Files modified:**
- `android/app/src/main/res/{mipmap-*,drawable*,values/ic_launcher_background.xml}`;
- `public/branding/`, `index.html`;
- `src/features/{landing/WelcomePage,home/HomePage}.tsx`;
- `scripts/gen-brand.mts`, `site/brand/art.test.ts`;
- decision #81, CLAUDE.md, this tracker.

**10. Database and security changes:** none.

**11. Performance observations:** the favicon and symbol are under 5 KB each.

**12. Next three tasks**
1. **Owner:** install the next APK and check the icon and splash on your phone.
2. **Owner (optional):** your own high-resolution art can replace any brand file. Re-run `npm run gen:brand` only for the
   drawn ones.
3. **Phase 4, multiplayer:** a co-op boss on the room server.

## Session 1 Dec 2026: the website redesign and the brand set

**1. Current phase:** the owner's website redesign (decision #80). The owner approved it, and it was merged and
published on 2 Dec 2026 (`b9334e3`); release run: tests, pages and android all passed.

**2. Implemented this session:**
- **The website, rebuilt** in a night-sky fantasy style.
  - Navigation: see-through at the top, blurred after scrolling, with a phone menu.
  - The hero: "Learn. Explore. Level up." with a live 3D night island, four of the game's heroes (one in a hijab),
    the pet, a crystal, books and sparks.
  - Five real numbers that count up once.
  - Six feature cards, the six places, a gameplay gallery (keyboard too), and four subject panels with the question
    demo.
  - Progression: an example XP bar, the real titles and arena titles, and the 3D pet demo.
  - Community: live and coming-soon features. Safety for children.
  - Play anywhere: a laptop and a sideways phone, the APK steps and the QR code.
  - A final call to action, and a footer.
  - English and Malay.
- **The brand set** (`site/brand/art.ts`, then `npm run gen:brand`), 28 SVGs and 3 PNGs in `site/public/branding/`:
  - the full logo, the wordmark, the symbol, and one-colour versions for dark and light backgrounds;
  - the app icon (SVG and 512 px) and the favicon (SVG, 32 px and 180 px);
  - 10 icons and 5 gems;
  - the mascot in 5 moods.
- **13 real gameplay screenshots** (`tests/e2e/site-shots.spec.ts`), the hero still, and the 1200 × 630 sharing image
  (`scripts/site-images.mjs`).

**3. Tested and passed:**
- **Unit tests:** 685 passed, 1 skipped. New: the counter (including scrolling away mid-count), the gallery, the
  navigation, and the brand drawings (valid SVG, and the files match the source).
- **`npm run check:pages`** on the full Pages build:
  - the real Play, APK and Privacy links;
  - in-page links that land;
  - the language switch and the demo answer;
  - every picture loading, and no missing files;
  - the still hero on phones, and phone swipes over 3D;
  - the phone menu;
  - no sideways scrolling at 320/360/768/1024/1440 in both languages;
  - then the game's own checks.
- **`npx playwright test --project site`:** the axe scan (WCAG 2.1 AA) at laptop and phone sizes in both languages,
  plus keyboard reach and visible focus.
- **Build:** type-check, the game's build, and the site's build.
- **Performance, measured** on a 4G-like network:
  - phone: 299 KB, LCP 2.2 s, CLS 0.023;
  - laptop: 847 KB, LCP 0.55 s, CLS 0.001.

**4. Implemented but not fully tested:**
- On real phones and GPUs: the hero's smoothness, and taps through the page.
- The sharing image as social apps show it.
- The live site serves the new page, sharing image, favicon, brand files, screenshots and hero model (checked after
  publishing). Not yet looked at on a real phone.

**5. Existing features modified:**
- the whole website (`site/`);
- the published-site check;
- the device screenshot project (the site shots tool);
- the browser test config (a `site` project);
- the README and CLAUDE.md.

**6. Bugs discovered:**
- The counter froze if the visitor scrolled away mid-count.
- The logo link's spoken name didn't contain its visible words (axe, WCAG 2.5.3).
- Site classes outside Tailwind's layers overrode `lg:hidden`.
- With software 3D, the published-site check timed out. Each first 3D scene takes about 30 s to set up there, and
  several 3D tabs at once starve each other.

**7. Bugs fixed:**
- The counter and the logo name: each has a test that failed first.
- The layering: the site classes moved into the components layer.
- The check now frees the first tab's 3D and uses stills for the width checks, and gives the two 3D-dependent steps
  90 s.

**8. Remaining blockers:** as before. Also: a Terms page and social accounts, before the footer can list them.

**9. Files modified:**
- **New:**
  - `site/{Nav,Footer,ui,useCountUp}.tsx/ts`, `site/brand/`, `site/three/NightIsland.tsx`;
  - `site/sections/{Hero,Stats,Features,Worlds,Gameplay,Learn,Progress,Community,FinalCta}.tsx`;
  - `site/public/{branding,shots}/`, `hero-night.jpg`, `og-image.jpg`;
  - `scripts/{gen-brand.mts,site-images.mjs}`, `tests/e2e/{site,site-shots}.spec.ts`.
- **Changed:** `site/{App,Hero3D,copy,links,site.css,index.html}`, the other sections, `vite.site.config.ts`,
  `scripts/check-pages.mjs`, `playwright.config.ts`, `package.json`, and the docs.
- **Removed:** `HowItWorks`, `Islands` and `Section`, and `hero.webp`.

**10. Database and security changes:** none. Only read-only counts were run on the live database, to check the numbers.

**11. Performance observations:**
- The 3D hero is laptop and tablet only, at 30 frames a second.
- three.js (245 KB gzipped) loads only when a 3D scene is near the screen.
- The screenshots are lazy JPEGs (about 1.2 MB in all, mostly below the first screen).

**12. Next three tasks**
1. **Owner:** look at https://syedfaris04.github.io/eduventure/ on a phone and a laptop, and share the link to check the
   sharing image.
2. **Owner (optional):** generate high-resolution art to replace the SVG mascot, icons and logo, file by file.
3. **The brand in the game:** the app icon (needs a new APK), favicon and logo. This is the second project the owner
   agreed to do later.

## Session 30 Nov 2026, part 6: Customise controls (PUBG-style layout)

**1. Current phase:** the owner's request to let players place their own controls (branch `controls-layout`,
decision #79, spec `docs/superpowers/specs/2026-11-30-controls-layout-design.md`).

**2. Implemented this session:**
- **Settings → Customise controls:**
  - Drag the joystick, action button, emote button, map, Home, Settings and pet buttons anywhere on screen (or use
    the arrow keys).
  - Each has size (50–150%) and transparency (0–70%) sliders.
  - Reset to default, Cancel and Save. The world pauses while editing, and Android's back button cancels.
- **Saved on this device,** as shares of the screen. A player who never opens the editor sees the old layout.
- **Sensitivity:** joystick sensitivity (75–200%) and camera turning speed (50–200%) in Settings.
- **The walking tip** says "on the joystick" once the joystick has moved. No tips show while editing.

**3. Tested and passed:**
- **Unit tests:** 675 passed, 1 skipped (19 new):
  - the saved layout (limits, junk, storage);
  - the editor (outlines, drag within the screen, arrow keys, size, transparency, Save, Cancel, Reset, focus);
  - joystick sensitivity and a moved joystick;
  - the action and emote buttons while editing, and the emote list opening towards the middle;
  - the Settings entries, the back button, and the tips.
- **Browser:** `landscape.spec.ts`, "every world panel fits a sideways phone" (740 × 360): the editor fits, and a
  dragged joystick and map are in the same places after Save and a reload.
- **Browser:** `world.spec.ts`, both tests: the first quest, and the phone controls fitting.
  - The first-quest test needed more than its 4-minute limit on this PC (the end of the test was already on screen
    when time ran out).
  - Its limit is now 8 minutes, and the landscape test's is now 10.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:**
- On a real phone: dragging with a thumb, and the turning speed with a two-finger twist.
- Phones narrower than 640 px: the beginner tip can touch the hero card (it could before too).

**5. Existing features modified:**
- the joystick, action button, map, emote button, and the Home, Settings and pet buttons;
- Settings;
- the camera gestures;
- the beginner tips, which now sit left of the emote button.

**6. Bugs discovered:** the emote button's new place beside Home (part 5) was under the beginner tip box.

**7. Bugs fixed:** the tip box moved left of the emote button and is a little narrower.

**8. Remaining blockers:** as in part 5.

**9. Files modified:**
- **New:** `src/features/world/{controls.ts,ControlsEditor.tsx}` and their tests.
- **Changed:**
  - `TouchControls`, `Minimap`, `WorldPage`, `WorldSettings`, `EmoteBar`, `CoachTips`;
  - `World3D`, the game store, `backButton`;
  - the 7 locales;
  - `landscape.spec.ts`;
  - decisions #79, this tracker.

**10. Database and security changes:** none. The layout lives in the browser's storage, and stored values are
checked and clamped when loaded.

**11. Performance observations:** none expected; only the moved controls get inline positions.

**12. Next three tasks**
1. **Owner's phone:** try Customise controls with a thumb, two players on the same island, and the weather.
2. **Phase 4, multiplayer:** a co-op boss on the room server.
3. **Duel answers towards topic mastery,** if the economy allows.

## Session 30 Nov 2026, part 5: the multiplayer room server goes live

**1. Current phase:** Phase 4, multiplayer. The room server was deployed (branch `rooms-live`, docs only).

**2. Implemented this session:**
- The owner signed in with `wrangler login`, chose the workers.dev subdomain `eduventure-game`, and deployed
  `server/rooms` to `wss://eduventure-rooms.eduventure-game.workers.dev` with the publishable key as its secret.
- The address is the GitHub Actions variable `VITE_ROOMS_URL` and is in `.env.local`. The README explains how to
  redeploy.

**3. Tested and passed:**
- `node server/rooms/smoke.mjs wss://eduventure-rooms.eduventure-game.workers.dev`: two guests joined a room, saw each
  other and saw a move (`smoke ok`). `/health` answers 200.
- Release run 46349659476 passed all three jobs: tests, pages and android. The android job passed on a re-run; the
  first try failed while building the APK, and its log wasn't readable without signing in to GitHub.
- The hosted game's `WorldPage` chunk contains the room server address.

**4. Implemented but not fully tested:** two real players on two devices on the same island (NEEDS VERIFICATION).
The two-player browser test (`npm run test:e2e:mp`) still runs against a local server.

**5. Existing features modified:** none. Multiplayer turns on for the hosted game and the app because the address is
now set.

**6. Bugs discovered:**
- The owner found that on phones the map covered the emote (smile) button. Both used the same spot on the right, and
  no test saw it because the button only shows while connected to a room server.
- The two-player test timed out on a freshly started dev server: Home and the 3D world take over 20 s to compile
  the first time.

**7. Bugs fixed** (branch `emote-overlap`):
- The emote button now sits beside Home in the top row. `multiplayer.spec.ts` checks that it overlaps neither the
  map nor the Home, Settings or pet buttons, at 740 × 360 and 1280 × 720: it failed before the fix and passed after.
- The test helpers wait up to 60 s for Home and the world to load.
- On this PC, the two-player test also stalled twice on the second player's hero creator, with both pages drawing 3D
  in software. One full run passed.

**8. Remaining blockers:** these still need the owner:
- their phone;
- a privacy address and a lawyer;
- SMTP;
- approval to clear the test accounts.

The Cloudflare blocker is gone.

**9. Files modified:** `README.md` (the live address and how to redeploy), this tracker.

**10. Database and security changes:**
- No migrations.
- The room server holds only the public publishable key. Cloudflare sign-in stays on the owner's PC (`wrangler
  login`), and no token is in the repository.

**11. Performance observations:**
- One SQLite Durable Object per island room, hibernating when idle, on Cloudflare's free plan.
- Usage is worth checking in the Cloudflare dashboard once real players arrive.

**12. Next three tasks**
1. **Owner:** two accounts on two devices on the same island; also weather on Normal, the joystick, and a duel
   between two phones.
2. **Phase 4, multiplayer:** a co-op boss on the room server.
3. **Duel answers towards topic mastery,** and a daily first-arena-win bonus, if the economy allows.

## Session 30 Nov 2026, part 4: friends, chat, duels, the arena, titles and a leaderboard

**1. Current phase:** the owner's new list, its last items (branch `friends`). The production-buildings release
(`island-production`) was pushed earlier this session.

**2. Implemented this session** (decisions #77, #78)
- **Friends:**
  - added by a code shared in person (no search, no strangers);
  - requests, a list showing who is online, and unread messages;
  - removing a friend; a Friends button on Home with a badge.
- **Friend chat** follows the camp board's rules:
  - 13 and over type filtered text; under-13s, and anyone writing to them, use 28 ready-made phrases;
  - a new parent switch for friend chat;
  - reporting a message hides it and keeps its text for moderators, shown on the reports page.
- **Duels:**
  - 3 lives each, the same question for both, and the first right answer takes a life;
  - 20 seconds a round, and the answer is shown after each round;
  - a friend can be challenged from Friends; a challenge pops up on Home, Friends, the Arena or in the world.
- **The Arena:** matches two real players waiting, of the same age group and a similar rating. With nobody there it
  says so; it never makes up opponents.
- **Rank titles** from an Elo rating: Common, Intermediate, Advanced, Expert, Master and Legend.
- **A weekly leaderboard** (Monday, Malaysia time) of the top 20 with their titles, and an empty state.

**3. Tested and passed**
- **Server:** on the live project, 34 passed:
  - `tests/rls/friends.test.ts` (6, new): who may have friends, codes, requests, typed versus phrase chat, the filter,
    the parent switch, reports, no direct table access, removing;
  - `tests/rls/duels.test.ts` (5, new): the same hidden question, lock-out after a wrong answer, only the player beaten
    to a right answer loses a life, leaving gives the other the win, arena matching with no made-up opponent, the
    rating, the leaderboard, titles, a stranger's level kept private;
  - `board`, `multiplayer` and `parents` again (23), since `my_children` and `open_reports` were re-created.
- **Unit tests:** 656 passed, 1 skipped. New:
  - the Friends page and chat;
  - the duel page and Arena;
  - rank titles against the migration;
  - the parent switch.
- **Browser tests:**
  - `phone-fit.spec.ts` at 740 × 360, 640 × 300 and 844 × 390: Friends, the chat, the Arena with a full
    leaderboard, and a duel round;
  - `a11y.spec.ts`: Friends and the Arena.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:**
- a live duel between two browsers (the full flow is tested on the server, and each screen with stand-ins);
- challenge pop-ups arriving in the 3D world.

**5. Existing features modified:**
- Home (Friends and Arena buttons, invitations);
- the world (presence, invitations);
- the parents page (a friend-chat switch);
- the moderators' reports (show the reported text);
- the question card (an `answered` option for duels).

**6. Bugs discovered:**
- The chat crashed in Chrome: its scroll effect returned what `scrollIntoView` gives back, and newer Chrome returns a
  promise. Found by the phone-fit test.
- The leaderboard's date was too faint to read (the accessibility check).

**7. Bugs fixed:** both. A unit test now makes `scrollIntoView` return a promise. Other faint text on the new screens
was raised too.

**8. Remaining blockers:** as before. These need the owner:
- their phone;
- a Cloudflare token for multiplayer;
- a privacy address and a lawyer;
- SMTP;
- approval to clear the test accounts.

**9. Files modified:**
- **New:**
  - `supabase/migrations/20261130140000_friends.sql`, `20261130150000_duels.sql`;
  - `src/features/friends/*`, `src/features/duels/*`;
  - `tests/rls/{friends,duels}.test.ts`.
- **Changed:**
  - App routes (`/friends`, `/arena`, `/duel/:id`), Home, the lobby, WorldPage;
  - ParentPage, PlayerReports, QuestionCard;
  - the 7 locales;
  - the phone-fit and accessibility tests;
  - decisions #77 and #78, this tracker.

**10. Database and security changes (pushed):**
- **Friends:** `friend_codes`, `friend_requests`, `friendships`, `friend_messages` and `player_presence`.
- **Duels:** `duels`, `duel_rounds`, `arena_ratings` and `arena_weeks`.
- **Access:** no direct access to any of them; functions only, and internal helpers aren't callable.
- **Changed tables:** `guardianships.friend_chat`, `player_reports.evidence`.
- **Re-created:** `my_children`, `open_reports`.
- **Security advisors:** only the expected warnings. Game functions are callable by signed-in players, guest
  sign-in is on, and leaked-password protection is a dashboard setting.

**11. Performance observations:**
- Polling: the friend list every 20 s, an open chat every 4 s, invitations every 5 s, and a duel about once a second.
- That's fine for today's numbers; Supabase Realtime is the upgrade path.

**12. Next three tasks**
1. **Owner's phone:** weather on Normal, the joystick, a duel between two phones.
2. **Duel answers towards topic mastery,** and a daily first-arena-win bonus, if the economy allows.
3. **Phase 4, multiplayer:** the room server, once the owner provides the Cloudflare token.

## Session 30 Nov 2026, part 3: production buildings on My island

**1. Current phase:** the owner's new list (branch `island-production`). The quick-fixes release (`feel-fixes`)
passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #76)
- **Four production buildings on My island,** one plot in each sand corner:
  - a lumber camp (wood), a stone quarry (stone), a herb garden (herbs) and a gold mine (gold);
  - bought with gold, upgraded through five levels, producing every hour up to a storage cap, then stopping until
    collected;
  - a "ready" bubble from a quarter full;
  - in the level-up list of unlocks;
  - shown read-only to visitors.

**3. Tested and passed**
- **Server:** on the live project, 17 passed:
  - `tests/rls/production.test.ts` (new): the catalogue, buying once at the right level, refusals, no direct writes,
    and the production sum;
  - `tests/rls/visits.test.ts`: the visit now lists the owner's buildings;
  - `tests/rls/unlocks.test.ts`: the server list matches the client's, buildings included.
- **Unit tests:** 633 passed, 1 skipped. New:
  - the catalogue matches the migration;
  - the plots sit outside the build area, block their own tiles, can be reached, and walking up offers them;
  - the models fit their plot and grow each level;
  - the panel: build, locked, collect, full, refused, upgrade cost, visiting;
  - Android back closes the panel.
- **Browser tests:** `landscape.spec.ts` (the panel fits 740 × 360), `island.spec.ts`, `visits.spec.ts`.
- **Build:** type-check and production build.
- **Seen in a browser:** every building at levels 1 and 5, the empty plot, the bubbles.

**4. Implemented but not fully tested:**
- collecting after real time has passed (the sum is tested on the server, and the panel's count-up in unit tests);
- a full upgrade on the live project (needs gold and materials a test guest doesn't have; the refusals are tested).

**5. Existing features modified:**
- the My island map (its four sand corners);
- the level-up unlock list;
- `visit_island` (adds the buildings);
- the world's gold button, Android back and the world pause;
- the dev world page (`?plots=`).

**6. Bugs discovered:** none.

**7. Bugs fixed:** none.

**8. Remaining blockers:** as before. These need the owner:
- their phone;
- a Cloudflare token for multiplayer;
- a privacy address and a lawyer;
- SMTP;
- approval to clear the test accounts.

**9. Files modified:**
- **New:**
  - `supabase/migrations/20261130120000_island_production.sql`, `20261130120001_production_unlocks_visits.sql`;
  - `src/game/buildings.ts`, `src/features/production/*`;
  - `src/world3d/ProductionBuildings.tsx`, `src/world3d/props/productionModels.ts`;
  - their tests, `tests/rls/production.test.ts`.
- **Changed:** the map, sim, store, unlocks, back button, GameCanvas, World3D, WorldLab, TouchControls, WorldPage, the
  7 locales, the landscape and visits tests, decision #76, the economy review and this tracker.

**10. Database and security changes (pushed):**
- **New tables:** `production_buildings`, `production_levels` and `player_buildings`, readable only (own rows);
- **New functions:** `my_buildings`, `buy_building`, `upgrade_building`, `collect_building` and
  `production_pending`, plus two internal ones the client can't call;
- **Changed:** a new `level_unlocks` kind, and `visit_island` re-created.

**11. Performance observations:** each building is 10–40 small meshes; four at most, on My island only.

**12. Next three tasks**
1. **Friends:** add by code, filtered chat by age band, and challenges.
2. **Duels:** the same question for both players; the first right answer takes a life.
3. **An arena with a rating,** rank titles (Common to Legend) and a weekly leaderboard.

## Session 30 Nov 2026, part 2: weather, the cutscene, moving and music

**1. Current phase:** the owner's new list (branch `feel-fixes`). This slice is the quick fixes. Next come island
production buildings, friends and chat, duels with an arena and a weekly season, and rank titles with a leaderboard.

**2. Implemented this session** (decisions #73–#75)
- **Weather** on every island: rain, snow, mist, petals, leaves and sparks, on a shared clock.
- **A more dramatic defeat cutscene:** a power-up, a slash arc, a hit-stop, a camera punch, a pillar of light,
  shockwaves, a VICTORY slam with a sunburst, confetti, and a "Flawless!" or streak tag.
- **A floating joystick** that appears where the thumb lands in the bottom-left corner.
- **Settings → Moving:** the joystick or tapping, one at a time.
- **Music stops while the game is minimised** or hidden, and comes back on return.

**3. Tested and passed**
- **Unit tests:** 618 passed, 1 skipped. New:
  - weather spells, particle counts per setting, the falling box;
  - the cutscene beats;
  - the overlay's tags;
  - the floating joystick (two fingers, hidden mid-press) and the move setting;
  - audio pausing when hidden and on the app's pause.
- **Browser tests:** `landscape.spec.ts`, `phone-fit.spec.ts` and `world.spec.ts` (9 tests, including a full
  battle with the cutscene). Three checks were updated for the floating joystick and the new tip.
- **Build:** type-check and production build.
- **Seen in a browser** (software WebGL): every weather, the cutscene's 3D beats frozen at set moments, and the
  overlay.

**4. Implemented but not fully tested:**
- weather's frame cost on a real phone;
- the app's pause and resume on a real Android device (unit-tested with stand-ins).

**5. Existing features modified:**
- the joystick;
- tapping the ground (only in "Tap to move" on touch screens);
- the first coach tip's touch text, in 7 languages;
- the cutscene's timing (2.6 s to 3 s; the monster now goes 140 ms after the blow);
- the dev world page now shows the cutscene overlay.

**6. Bugs discovered:** music kept playing after the game was minimised on a phone (reported by the owner).

**7. Bugs fixed:** that one.

**8. Remaining blockers:** as before. These need the owner:
- their phone;
- a Cloudflare token for multiplayer;
- a privacy address and a lawyer;
- SMTP;
- approval to clear the test accounts.

**9. Files modified:**
- **New:** `src/world3d/{weather,WeatherFx}.ts(x)`, `src/features/world/moveMode.ts`.
- **Changed:**
  - `src/world3d/{finisher,DefeatBurst,World3D,WorldLab}.ts(x)`;
  - `src/features/battle/{FinisherOverlay,BattlePanel}.tsx`;
  - `src/features/world/{TouchControls,WorldSettings}.tsx`, `src/features/tutorial/CoachTips.tsx`;
  - `src/audio/{engine,sfx}.ts`, `src/app/native.ts`, `src/game/store.ts`, `src/styles/index.css`;
  - the 7 locales;
  - their tests, three browser tests, decisions #73–#75 and this tracker.

**10. Database and security changes:** none.

**11. Performance observations:**
- Weather draws up to 1,000 particles on High, a third on Normal, and none on Low.
- The cutscene adds about 50 small meshes while it plays.
- Neither has been measured on a phone.

**12. Next three tasks**
1. **Island production buildings:** a gold mine, lumber camp, stone quarry and herb garden, bought, upgraded and
   collected on the server.
2. **Friends:** add by code, filtered chat by age band, and challenges.
3. **Duels:** an arena with a rating, rank titles and a weekly leaderboard.

## Session 30 Nov 2026: missions, the economy review

**1. Current phase:** the brief's parts 11 and 12, missions and the reward economy (branch `economy-missions`,
merged). The treasure release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #72)
- **A weekly story mission:** finish 3 story quests, counted on the server.
- **An economy review** from live numbers (`docs/ECONOMY-REVIEW-2026-11-30.md`): no inflation, no payments, farming
  closed, and no new currency. One step to watch: level 5 before chapter two's boss.

**3. Tested and passed**
- **Server:**
  - `tests/rls/missions.test.ts`, 6 passed: 3 weekly missions now, and a finished story quest counts towards the
    new one;
  - `tests/rls/story.test.ts`, 6 passed (`story_sync` was re-created).
- **Unit tests:** 597 passed, 1 skipped.
- **Phone fit:** 640 × 300, including the Journal's missions.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** nothing new.

**5. Existing features modified:** `story_sync` (bumps the mission), the mission kinds, mission text in 7 languages.
Also: Nori's everyday lines no longer say her shop "isn't open yet" (it has been open since Phase 4); she now points to
the shop on Home and introduces crafting at the camp workbench, in all 7 languages (the brief, part 13).

**6. Bugs discovered:** none.

**7. Bugs fixed:** none.

**8. Remaining blockers:** as before. These need the owner:
- their phone;
- a Cloudflare token for multiplayer;
- a privacy address and a lawyer;
- SMTP;
- approval to clear the test accounts.

**9. Files modified:**
- `supabase/migrations/20261130090000_story_missions.sql`, `tests/rls/missions.test.ts`, `src/i18n/locales/*`;
- `docs/ECONOMY-REVIEW-2026-11-30.md`, decision #72, this tracker.

**10. Database and security changes (pushed):** the mission kind `story_quest`, the `w_story_3` template, and
`story_sync` re-created.

**11. Performance observations:** none new.

**12. Next three tasks**
1. **Owner's phone:** frame rates on Low, Normal and High, and the new world features on a real device.
2. **Phase 4, multiplayer:** deploy the room server with the owner's Cloudflare token, then a co-op boss.
3. **Phase 7, public beta:** a privacy address, a lawyer's check, custom SMTP, and clearing the test accounts.

## Session 29 Nov 2026, part 13: Phase 3 (hidden treasure chests)

**1. Current phase:** the brief's part 13, the game world (branch `treasure`, merged). The polish and accessibility
releases passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #71)
- **Hidden treasure chests:** 15 in all, three per island; a one-time discovery reward, chests stay open, and a
  "Treasure Hunter" achievement.

**3. Tested and passed**
- **Server:** `tests/rls/treasure.test.ts`, 2 passed on the live project:
  - the reward is paid once;
  - a second try and a made-up chest are refused;
  - players can read their opened chests but not write them;
  - the achievement counts.
- **Unit tests:** 597 passed, 1 skipped:
  - the chests on the maps match the server's list, three per island;
  - every chest is reachable;
  - the sim offers a closed chest before the tree beside it;
  - the opener and its messages.
- **Browser tests:**
  - new `treasure.spec.ts`: the Greenhaven corner chest opens for +20 gold and +10 XP, then is no longer offered;
    the screenshot was checked by eye;
  - harvesting, and every world panel on a phone, still pass.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** chests on islands other than Greenhaven in the browser (the map test and the
server list cover their places).

**5. Existing features modified:**
- **Game:** the five island maps, the world sim (chest prompts), the game store.
- **World:** the Interact button, the 3D world, the canvas, the world page.
- **Achievements:** the achievement counts.

**6. Bugs discovered:** none in the game. The canvas test needed the new data hook stood in.

**7. Bugs fixed:** that.

**8. Remaining blockers:** as before.

**9. Files modified**
- **New:**
  - `supabase/migrations/20261129210000_treasure.sql`;
  - `src/features/treasure/*`, `src/world3d/TreasureChests.tsx`, `src/game/treasure.test.ts`;
  - `tests/rls/treasure.test.ts`, `tests/e2e/treasure.spec.ts`.
- **Changed:**
  - `src/game/{sim,store,map}.ts`, the five maps;
  - `src/world3d/{World3D,world3d.test}.tsx`, `src/features/world/{GameCanvas,WorldPage,TouchControls}.tsx`;
  - `src/features/journal/*`, `src/i18n/locales/*`, `playwright.config.ts`.
- **Docs:** decision #71, the audit, this tracker.

**10. Database and security changes (pushed):**
- **Tables:** `treasure_chests` (content) and `player_chests` (own rows, read-only).
- **Functions:** `open_chest`; the Treasure Hunter achievement.

**11. Performance observations:** three small chest groups per island, with one twinkle each.

**12. Next three tasks**
1. **Owner's phone:** frame rates and a look at the new world features on a real device.
2. **Phase 4, multiplayer:** deploy the room server (the owner's Cloudflare token), then a co-op boss.
3. **Phase 7, public beta:** a privacy contact address, a lawyer's check, custom SMTP, and clearing the test accounts.

## Session 29 Nov 2026, part 12: Phase 6 (accessibility, bundle sizes)

**1. Current phase:** Phase 6 of the improvement roadmap, security and performance (branch `a11y`, merged).

**2. Implemented this session** (decision #70)
- **Accessibility test:** axe runs on every main page and the world HUD.
- **Link colour:** fixed to pass contrast.

**3. Tested and passed**
- **Accessibility:** the new test passes, with no serious or critical WCAG 2.1 A or AA problems on:
  - welcome, login, sign-up, explore and privacy;
  - home, library, my learning, journal, academy, hall, shop, pet and academic settings;
  - the world's HUD.
- **Unit tests:** 592 passed, 1 skipped.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** a real screen reader on a phone; keyboard-only play through a quest.

**5. Existing features modified:** the link-blue colour token (links, focus outlines and blue icons are darker).

**6. Bugs discovered:** the link blue failed contrast (about 2.7:1) on four pages.

**7. Bugs fixed:** that one.

**8. Remaining blockers:** as before.

**9. Files modified:** `src/styles/index.css`, `tests/e2e/a11y.spec.ts` (new), `playwright.config.ts`,
`package.json` and `package-lock.json` (`@axe-core/playwright` 4.14.0, test only; `npm audit`: 0), decision #70,
this tracker.

**10. Database and security changes:** none.

**11. Performance observations (production build, gzipped):**
- **First load:** about 110 KB of app code plus 55 KB for Supabase.
- **On demand:** the 3D engine (about 239 KB) loads only for the world, and the code editor (about 216 KB) only in
  lessons.
- **Not measured:** frame rates on a real low-end phone (needs the owner's phone).

**12. Next three tasks**
1. **Owner's phone:** frame rates in the world on Low, Normal and High, and the new tips, crystal and pet motion seen
   on a real device.
2. **Phase 4, multiplayer:** deploy the room server (the owner's Cloudflare token), then a co-op boss.
3. **Phase 7, public beta:** a contact address for privacy requests, a lawyer's check, custom SMTP, and clearing the
   test accounts from the live database.

## Session 29 Nov 2026, part 11: Phase 5 (code lessons on phones, battle feedback)

**1. Current phase:** Phase 5 of the improvement roadmap, polish (branch `phone-lessons`, merged). The chapters
release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #69)
- **Code lessons fit a sideways phone:** editor on the left, output and buttons on the right, no page scroll.
- **Battle feedback:** damage numbers float off the monster or you, and a growing combo pulses.

**3. Tested and passed**
- **Unit tests:** 592 passed, 1 skipped (new: right and wrong answers pop the right number in the right place).
- **Browser tests:**
  - a whole Python lesson at 740 × 360, every step;
  - phone fit at 740 × 360, 640 × 300 and 844 × 390, with a code lesson added;
  - the desktop Python and C++ lessons;
  - the English Hall lesson;
  - the battle buttons for every question type at 740 × 360 and 667 × 320;
  - the first-quest world test.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** the damage animation seen by eye.

**5. Existing features modified:**
- **Lessons:** the lesson player's layout, the code editor, the terminal.
- **Battles:** the battle panel's header.
- **Tests:** the shared test helper (misses multi-select and ordering questions too), the academy and phone-fit
  tests.

**6. Bugs discovered**
- **Code lessons on phones:** they were 432 px tall on a 360 px phone.
- **Damage pop:** my first version broke when an answer came back without its state (seen only with a test's stand-in
  server answer), and is now robust.
- **Flaky world test:** it failed when the server served no question type its helper could answer wrongly.

**7. Bugs fixed:** all three.

**8. Remaining blockers:** as before.

**9. Files modified**
- **Code:**
  - `src/features/academy/{LessonPlayer,CodeEditor,Terminal}.tsx`;
  - `src/features/battle/BattlePanel.tsx` (and a new feedback test);
  - `src/styles/index.css`.
- **Tests:** `tests/e2e/{academy,phone-fit}.spec.ts`, `tests/e2e/helpers.ts`.
- **Docs:** decision #69, the audit, this tracker.

**10. Database and security changes:** none.

**11. Performance observations:** none new.

**12. Next three tasks**
1. **Phase 6, accessibility:** keyboard paths through the world panels, screen-reader names, colour contrast.
2. **Phase 6, performance:** a measured run on a low-end Android phone (needs the owner's phone) and a check of the
   main bundle sizes.
3. **Phase 4, multiplayer:** a co-op boss once the room server is deployed (needs the owner's Cloudflare account).

## Session 29 Nov 2026, part 10: Phase 2 (chapters three to five)

**1. Current phase:** Phase 2 of the improvement roadmap, learning quests on each island: done (branch
`story-ch3-5`, merged). The visits release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #68)
- **Chapters three to five:** Sifu Mei (the Mathematics Mountains), Dr. Arjun (Technology City) and Tok Pujangga
  (the Language Kingdom); 15 quests, three boss titles, and the voyage home that ends the story. Text in all 7
  languages.

**3. Tested and passed**
- **Server:** `tests/rls/story.test.ts`, 6 passed on the live project. New checks: chapters three to five follow in
  order, each ends with a voyage, and the last sails home.
- **Unit tests:** 590 passed, 1 skipped:
  - all five chapters match the migrations;
  - every quest has its text;
  - the map checks, with the three new NPCs placed.
- **Browser tests:** `story.spec.ts`, 4 passed. Each chapter NPC stands by its jetty path, tells their part, and the
  talk reaches the server (chapter state stood in).
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** one player playing from chapter one to the end in the browser (it needs all
five bosses).

**5. Existing features modified:** three island maps (an NPC each), the NPC list.

**6. Bugs discovered:** none in the game. I wrote Dr. Arjun's Chinese name as a woman's name (阿珍) and corrected it
to 阿俊.

**7. Bugs fixed:** that.

**8. Remaining blockers:** as before.

**9. Files modified**
- **New:** `supabase/migrations/20261129200000_story_chapters_3_5.sql`.
- **Changed:**
  - `src/features/story/chapters.ts`, `src/game/{map,npcs}.ts`,
    `src/game/maps/{mathematics_mountains,technology_city,language_kingdom}.ts`;
  - `src/i18n/locales/*`, `tests/rls/story.test.ts`, `tests/e2e/story.spec.ts`.
- **Docs:** decision #68, the audit, this tracker.

**10. Database and security changes:** chapter rows only (pushed).

**11. Performance observations:** none new.

**12. Next three tasks**
1. **Phase 5, polish:** code lessons that fit a phone without scrolling; battle feedback (damage numbers, combo
   flashes).
2. **Phase 6, security and performance:** an accessibility pass (keyboard, screen reader, contrast) and a measured
   run on a low-end Android phone (needs the owner's phone).
3. **Phase 4, multiplayer:** a co-op boss once the room server is deployed (needs the owner's Cloudflare account).

## Session 29 Nov 2026, part 9: Phase 3 (island visits)

**1. Current phase:** Phase 3 of the improvement roadmap, RPG progression (branch `island-visits`, merged). The
museum release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #67)
- **Island visits by code:**
  - the owner opens visits ("Visitors" beside Build on My island), shares a 6-character code and sees a visitor
    board;
  - visitors enter the code at Pak Hamid's jetty, sail over, look around read-only and leave one ready-made
    compliment a day;
  - the multiplayer visibility rules and blocks apply.

**3. Tested and passed**
- **Server:** `tests/rls/visits.test.ts`, 5 passed on the live project:
  - closed by default, and the code format;
  - visiting once open;
  - one compliment a day, ready-made only, not on your own island;
  - counts without names;
  - a child without a linked parent can't open or visit;
  - a block closes the island;
  - no direct table access.
  The security advisors found no issues.
- **Unit tests:** 590 passed, 1 skipped (the visitors panel, visiting by code, the visit banner).
- **Browser tests:**
  - new `visits.spec.ts`: two players in two browsers. The owner opens visits; the visitor sails over by code,
    can't build, and compliments; the owner's board shows it.
  - island building, and every world panel on a 740 × 360 phone, pass.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** the Visitors panel on a phone held sideways (it sits in the house modal,
which may scroll inside itself).

**5. Existing features modified:**
- **World:** the jetty (a "Visit a friend's island" row; sailing anywhere ends a visit), the world page (visit
  banner, no build tools while visiting).
- **Island:** the build panel (the Visitors button), the island items in the 3D canvas, the place store.

**6. Bugs discovered:** the jetty list overflowed a 740 × 360 phone by 3 px with the new row.

**7. Bugs fixed:** the row sits on one line on phones.

**8. Remaining blockers:** as before.

**9. Files modified**
- **New:** `src/features/visits/*`, `supabase/migrations/20261129190000_island_visits.sql`,
  `tests/rls/visits.test.ts`, `tests/e2e/visits.spec.ts`.
- **Changed:**
  - `src/features/world/{WorldPage,GameCanvas,JettyPanel}.tsx`, `src/features/island/BuildPanel.tsx`;
  - `src/game/placeStore.ts`, `src/i18n/locales/*`, `playwright.config.ts`.
- **Docs:** decision #67, the audit, this tracker.

**10. Database and security changes (pushed):**
- **Tables:** `island_visit_settings` and `island_compliments`, closed to direct access.
- **Functions:** `island_code`, `set_island_visits`, `visit_island`, `compliment_island`, `my_island_compliments`;
  `visit_refusal` and `island_visit_owner` are internal.

**11. Performance observations:** a visit loads the owner's items once.

**12. Next three tasks**
1. **The other three island chapters** (the Mathematics Mountains first): more story, the same system.
2. **Phase 5, polish:** code lessons that fit a phone without scrolling, battle feedback (damage numbers, combo
   flashes).
3. **Phase 4, multiplayer:** a co-op boss once the room server is deployed (needs the owner's Cloudflare account).

## Session 29 Nov 2026, part 8: Phase 3 (the Knowledge Museum)

**1. Current phase:** Phase 3 of the improvement roadmap, RPG progression (branch `museum`, merged). The pet release
passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #66)
- **The Knowledge Museum:** four exhibits on My island, each earned by a new field achievement (5 topics at
  Improving), free and placed once.

**3. Tested and passed**
- **Server:** `tests/rls/trophies.test.ts` passed on the live project, with the four exhibits and their milestones,
  an exhibit refused before its milestone, and the milestone in achievements. `tests/rls/achievements.test.ts`
  passed (3), and counting every achievement took under 2 seconds.
- **Unit tests:** 587 passed, 1 skipped:
  - the build panel's museum lock;
  - the new error messages;
  - the achievement list read from both migrations;
  - a model and a name for every exhibit.
- **Browser tests:** island building, and phone fit at 740 × 360 (the Journal with 23 achievements).
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** placing an exhibit after earning its milestone (the server path is the same
as trophies, which is tested; a test player can't reach five Improving topics quickly).

**5. Existing features modified:**
- **Server functions:** `achievement_progress` (four more counts), `place_island_item` (exhibit checks); the island
  catalogue (`museum` category, `achievement` column).
- **Island:** the generator, the build panel.
- **Achievements:** the achievement list; the "already placed" message is now about any once-only piece.

**6. Bugs discovered:** the first push of the migration failed (a subquery read as a set of arrays). Nothing was
applied; fixed and pushed.

**7. Bugs fixed:** that one.

**8. Remaining blockers:** as before.

**9. Files modified**
- **New:** `supabase/migrations/20261129180000_museum.sql`, `20261129180001_island_items.sql` (generated).
- **Changed:**
  - `content/island-items.json`, `scripts/gen-island-items.mjs`;
  - `src/features/island/*`, `src/features/journal/{achievements,journal.test}.ts(x)`;
  - `src/world3d/props/islandProps.ts`, `src/i18n/locales/*`;
  - `tests/rls/{trophies,achievements}.test.ts`, `tests/e2e/phone-fit.spec.ts`.
- **Docs:** decision #66, the audit, this tracker.

**10. Database and security changes (pushed):** four achievements, `field_topics_improving` (internal), the
catalogue column and category, and both functions. No new grants.

**11. Performance observations:** `my_achievements` under 2 seconds in the live test.

**12. Next three tasks**
1. **Island visits** with a privacy design: owner opt-in, a code to share, predefined compliments, nobody can change
   another player's island, and rules for under 13s.
2. **The other three island chapters** (the Mathematics Mountains first).
3. **Phase 5, polish:** code lessons that fit a phone, battle feedback.

## Session 29 Nov 2026, part 7: Phase 3 (the pet)

**1. Current phase:** Phase 3 of the improvement roadmap, RPG progression (branch `pet-life`, merged). The boss
trophies release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #65)
- **The pet's personality:** its lines when you play, and how it idles in the world.
- **The pet page:** a Play button and a Memories panel.
- **Learning hints in battle** from the young stage: how to approach the question, never the answer.
- **The evolution moment:** glow, flash, reveal, plus achievements on the pet page.

**3. Tested and passed**
- **Unit tests:** 586 passed, 1 skipped:
  - the personality is stable, and all five turn up across the real species and names;
  - hints by format and subject, with every text present;
  - play and memories on the pet page;
  - the evolution moment, including the adult form;
  - idle motion, each personality different and gentle.
- **Browser tests:**
  - the pet test;
  - phone fit (your 694 × 296 phone with a hatched pet, and 740 × 360);
  - landscape: every world panel, and the battle at 740 × 360 and 667 × 320 with a young pet's hint opened.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** the idle motions and the evolution animation seen by eye (tests check
values and phases, not the look); a real evolution in the browser (needs 100 pet points).

**5. Existing features modified:**
- **Pet:** the pet page, the pet's data query (hatched and evolved dates), the pet following the hero.
- **Battles:** the battle helper row (now takes extra helpers).
- **Tests:** the landscape test.

**6. Bugs discovered:** my text script overwrote three existing pet keys (`pet.souvenirs`, `pet.hatched`,
`pet.fullyGrown`) in all 7 languages.

**7. Bugs fixed:** all three restored from git, with the new lines under new keys, checked for every language. The
earlier keys added on the boss-trophy branch were checked too: no clashes.

**8. Remaining blockers:** as before.

**9. Files modified**
- **New:**
  - `src/features/pet/{personality,PetHint,EvolutionScene}.tsx?` and their tests;
  - `src/world3d/pet/idle(.test).ts`.
- **Changed:**
  - `src/features/pet/{PetPage,petRules,usePet}.ts(x)`, `src/features/battle/{HelperBar,BattlePanel}.tsx`;
  - `src/world3d/pet/PetFollower.tsx`, `src/styles/index.css`, `src/i18n/locales/*`;
  - `tests/e2e/landscape.spec.ts`.
- **Docs:** decision #65, the audit, this tracker.

**10. Database and security changes:** none.

**11. Performance observations:** the idle motion is a few sines per frame for one pet; no measurement needed.

**12. Next three tasks**
1. **My island museum:** trophies and achievements on display, and visits (brief, part 9).
2. **The other three island chapters** (the Mathematics Mountains first).
3. **Phase 5, polish:** code lessons that fit a phone, battle feedback (damage numbers, combo flashes).

## Session 29 Nov 2026, part 6: Phase 3 (boss phases and trophies)

**1. Current phase:** Phase 3 of the improvement roadmap, RPG progression (branch `boss-rewards`, merged). The
achievements release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #64)
- **Boss phases:** named Warm-up, Harder, Challenge and Final; round 3 serves matching, ordering and multi-select
  questions first.
- **Boss trophies:** five exclusive trophies for My island (new "Trophies" category). They're free, but each needs its
  boss beaten and stands once. The build panel shows "Beat <boss>" or "On your island", and the victory screen says
  where the trophy is.

**3. Tested and passed**
- **Server:** `tests/rls/trophies.test.ts`, 2 passed on the live project. The five trophies are in the catalogue
  for free; a trophy is refused before the win, placed free after it, refused a second time, and another boss's
  trophy is refused.
- **Live check:** round 3 served 40 of 40 special-format questions, against 0 of 40 in round 1.
- **Unit tests:** 575 passed, 1 skipped:
  - trophy locks in the build panel;
  - the new error messages;
  - a 3D model and a name in 7 languages for every trophy.
- **Browser tests:** island building and landscape (the boss panel) pass.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** the trophy models seen in the world (only checked in unit tests and the
build panel's thumbnails).

**5. Existing features modified:**
- **Server functions:** `place_island_item`, `pick_boss_question`; the island catalogue (a `boss` column and the
  Trophies category).
- **Island:** the island generator, the build panel.
- **Battles:** the boss panel's victory text.

**6. Bugs discovered:** none.

**7. Bugs fixed:** none.

**8. Remaining blockers:** as before.

**9. Files modified**
- **New:** `supabase/migrations/20261129170000_boss_rewards.sql`, `20261129170001_island_items.sql` (generated),
  `tests/rls/trophies.test.ts`.
- **Changed:**
  - `content/island-items.json`, `scripts/gen-island-items.mjs`;
  - `src/features/island/{BuildPanel,islandApi,rules}.ts(x)` and their tests;
  - `src/world3d/props/islandProps.ts`, `src/features/battle/BossPanel.tsx`, `src/i18n/locales/*`.
- **Docs:** decision #64, the audit, this tracker.

**10. Database and security changes (pushed):**
- **Catalogue:** the island catalogue's category check and `boss` column.
- **Functions:** `place_island_item` (trophy checks), `pick_boss_question` (round-3 order).
- **Advisors:** no new grants; they reported no issues at the last check (part 5).

**11. Performance observations:** none new.

**12. Next three tasks**
1. **Phase 3, pet:** personalities, play and learning hints (brief, part 7).
2. **The other three island chapters** (the Mathematics Mountains first).
3. **Phase 5, polish:** code lessons that fit a phone without scrolling, and an animation pass on battles (damage
   numbers, combo feedback).

## Session 29 Nov 2026, part 5: Phase 3 (achievements and journal)

**1. Current phase:** Phase 3 of the improvement roadmap, RPG progression (branch `achievements`, merged). Chapter
two was released: GitHub's tests, the website and the APK all passed.

**2. Implemented this session** (decision #63)
- **19 achievements** in six categories, counted by the server, earned once, celebrated once in the world and on
  Home.
- **The Adventure Journal** (`/journal`, linked from both Home layouts): story quests, missions and achievements.

**3. Tested and passed**
- **Server:** `tests/rls/achievements.test.ts`, 3 passed on the live project:
  - real progress for a new player;
  - "new" only the first time;
  - the first quest earns "First Adventure";
  - no writing achievements, and nobody else can read them.
  The security advisors found no issues.
- **Unit tests:** 573 passed, 1 skipped:
  - the list matches the migration;
  - every achievement has a name and a how-to;
  - the cards, and the unlock toast.
- **Browser tests:**
  - the world test sees "Achievement unlocked! First Adventure" after the first quest;
  - phone fit passes at every size, with the Journal's three tabs and every achievements page.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** the long achievements (100 monsters, all bosses, adult pet, mastered topics)
are counted by the same queries the server test runs, but no test reaches their goals.

**5. Existing features modified:**
- **Missions:** the missions panel (a columns option).
- **Story:** the story reward refresh.
- **Battles:** the battle refresh (achievements too).
- **Pages:** Home (both layouts), the world page, My learning (fit box height).
- **Tests:** the phone-fit test (a readable-size guard).

**6. Bugs discovered**
- **Quests tab:** the Journal's Quests tab collapsed to a tiny box on phones. The fit box had no height of its own,
  so a shrink fed back into itself; My learning had the same latent bug.
- **Missions tab:** the Journal's Missions tab shrank to 46% at 640 × 300.

**7. Bugs fixed:** both, with the new phone-fit guard (fails anything shrunk below half size) catching the second.

**8. Remaining blockers:** as before (privacy address, lawyer, SMTP, room server, clearing test accounts).

**9. Files modified**
- **New:** `src/features/journal/*`, `supabase/migrations/20261129160000_achievements.sql`,
  `tests/rls/achievements.test.ts`.
- **Changed:**
  - `src/features/{world/WorldPage,home/HomePage,home/HomeLobby,missions/MissionsPanel,story/QuestReward,story/QuestTracker,battle/BattlePanel,learning/LearningView}.tsx`;
  - `src/app/App.tsx`, `src/styles/index.css`, `src/i18n/locales/*`;
  - `tests/e2e/{phone-fit,world}.spec.ts`.
- **Docs:** decision #63, the audit, this tracker.

**10. Database and security changes (pushed):**
- **Tables:** `achievements` (content) and `player_achievements` (own rows, read-only to players).
- **Functions:** `achievement_progress` (internal) and `my_achievements` (`security definer`).

**11. Performance observations:** `my_achievements` runs one query per achievement on each refresh, after battles
and on Home. That's fine at today's numbers; if it ever shows up, cache it per player and run it only after
something countable changes.

**12. Next three tasks**
1. **Phase 3, bosses:** distinct boss phases and exclusive boss rewards.
2. **Phase 3, pet and island:** pet personalities and learning hints; a museum on My island for trophies and
   achievements.
3. **The other three island chapters,** like Science Island.

## Session 29 Nov 2026, part 4: Phase 2 (Science Island chapter)

**1. Current phase:** Phase 2 of the improvement roadmap, learning quests on each island (branch `story-ch2`, merged).
The mastery release passed on GitHub (tests, website, APK).

**2. Implemented this session** (decision #62)
- **Chapter two, "The Withering Forest":** Dr. Aisyah (a new NPC at Science Island's research station) and five
  quests:
  1. observe (2 wins);
  2. samples (3 herbs, 2 stone);
  3. experiment (4 wins);
  4. Raja Rafflesia (the "Forest Guardian" title);
  5. sail to the Mathematics Mountains.
  Story text in 7 languages.
- **The quest list shows the chapter under way.**

**3. Tested and passed**
- **Server:** `tests/rls/story.test.ts`, 6 passed on the live project; new: chapter two follows the first voyage,
  with its boss and title.
- **Unit tests:** 569 passed, 1 skipped:
  - every chapter matches the migrations;
  - each chapter ends with a voyage;
  - every quest starts with a talk;
  - all story text exists.
- **Browser tests:**
  - new `story.spec.ts`: Dr. Aisyah on Science Island tells her part and the talk reaches the server (the chapter-two
    state is a stand-in);
  - islands (sail and fight) and landscape pass with the new map tile.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** a real player playing from chapter one into chapter two in the browser (no
test plays the Guardian boss through to the voyage).

**5. Existing features modified:**
- **Story:** the quest list, the "every chapter done" wording.
- **Map:** Science Island (Dr. Aisyah at 24, 51).
- **NPC list:** the NPC types and appearances.

**6. Bugs discovered:** none.

**7. Bugs fixed:** none.

**8. Remaining blockers:** as in part 2.

**9. Files modified**
- **New:** `supabase/migrations/20261129140000_story_science.sql`, `tests/e2e/story.spec.ts`.
- **Changed:**
  - `src/features/story/{chapters,QuestTracker}.ts(x)` and their tests;
  - `src/game/{map,npcs}.ts`, `src/game/maps/science_island.ts`;
  - `src/i18n/locales/*`, `tests/rls/story.test.ts`, `playwright.config.ts`.
- **Docs:** decision #62, the audit, this tracker.

**10. Database and security changes:** chapter two's quest and step rows (pushed). No new functions or grants.

**11. Performance observations:** none new.

**12. Next three tasks**
1. **Phase 3, progression:** achievements and an Adventure Journal (quests and missions in one place).
2. **Phase 3, bosses:** distinct boss phases and exclusive rewards.
3. **The other three island chapters,** the same way as Science Island.

## Session 29 Nov 2026, part 3: Phase 2 (mastery and skill trees)

**1. Current phase:** Phase 2 of the improvement roadmap, learning (branch `learning-dashboard`, merged). Phase 1
was released: GitHub's tests, the website and the APK all passed.

**2. Implemented this session** (decision #61)
- **Six mastery levels**, from tries, accuracy and how long a topic has been remembered.
- **"My learning" page** (`/learning`, linked from both Home layouts):
  - topics by level;
  - this week against last week;
  - topics due for review;
  - subjects strongest first;
  - mastered topics;
  - a recommended next topic.
- **Skill trees** for mathematics, science, biology, programming and English (15 paths of real topics); later topics
  open as earlier ones reach Improving.

**3. Tested and passed**
- **Unit tests:** 567 passed, 1 skipped:
  - the level rules (one lucky answer can't reach Confident);
  - the summary and the weekly comparison;
  - every skill-tree topic has questions;
  - the dashboard and tree views.
- **Phone fit:** My learning and the skill tree at 740 × 360, 640 × 300 and 844 × 390, with a full set of stand-in
  topics; screenshots checked by eye at 740 × 360.
- **Build:** type-check and production build.

**4. Implemented but not fully tested:** the page with a real player's answers on a real phone (the tests use
stand-in topic rows).

**5. Existing features modified:** Home (a "My learning" tile and link), the router.

**6. Bugs discovered:** none. On phones the skill tree was shrunk to about 75% by its subject picker; the picker
moved into the tab row.

**7. Bugs fixed:** none needed.

**8. Remaining blockers:** as in part 2 (privacy address, lawyer, SMTP, room server, clearing test accounts).

**9. Files modified**
- **New:** `src/features/learning/*`.
- **Changed:** `src/app/App.tsx`, `src/features/home/{HomePage,HomeLobby}.tsx`, `src/i18n/locales/*`,
  `tests/e2e/phone-fit.spec.ts`.
- **Docs:** decision #61, the audit, this tracker.

**10. Database and security changes:** none. The page reads only the player's own rows.

**11. Performance observations:** the page loads on demand. The last two weeks of answers are fetched only on this
page.

**12. Next three tasks**
1. **Science Island chapter:** a scientist NPC, quests that use the island's monsters and Raja Rafflesia, on the
   same quest system (Phase 2, learning quests on each island).
2. **Phase 3:** achievements and an Adventure Journal; boss phases and rewards.
3. **A browser run of quests 2 to 5,** ending with the voyage into the Science Island chapter.

## Session 29 Nov 2026, part 2: Phase 1 (story and first adventure)

**1. Current phase:** Phase 1 of the improvement roadmap, core experience (branch `story-ch1`, merged). The owner
dropped the separate test project (decision #59).

**2. Implemented this session** (decision #60)
- **Quest system on the server:** `story_sync` checks each step against what really happened and pays each reward once.
- **Chapter one, "The Lost Knowledge", in Greenhaven:** five quests with story conversations in 7 languages:
  1. meet Elder Rowan and win a first battle (Leaf Crown);
  2. Nori's supplies;
  3. confused monsters;
  4. restore the Knowledge Crystal by beating the Guardian (the "Knowledge Guardian" title);
  5. sail to Science Island.
- **In the world:**
  - a quest card and quest list;
  - a gold marker over whoever is next;
  - "Quest complete!" with the next quest;
  - the Knowledge Crystal, dim until its quest is won.
- **Guided first adventure:** one tip at a time (walk, camera, talk, battle, harvest), worded for keys or touch, done
  by doing, skippable, remembered on the device.
- **Home:** shows the next quest; story titles appear in the title picker.

**3. Tested and passed**
- **Server:** `tests/rls/story.test.ts`, 5 passed on the live project:
  - steps only move for the right event;
  - wins from before a step don't count;
  - the reward pays once (the Leaf Crown included);
  - materials are really taken;
  - progress can't be written, and nobody else can read it.
- **Unit tests:** 558 passed, 1 skipped (the C++ compile).
- **Browser tests:**
  - the world test now plays the whole first quest: tips, story talk, the tracker, a battle, the reward, the Leaf
    Crown in the shop;
  - every browser test has now run this week: world, landscape, phone fit at every size, first-run, islands,
    harvest, board, pet, island, parents, hall and offline. All pass.
- **Build:** type-check and production build.

**4. Implemented but not fully tested**
- **Later quests in the browser:** quests 2 to 5 are checked by the server test and unit tests, but no browser test
  plays them through to the voyage.
- **Real phone:** the tips and the crystal haven't been seen on the owner's phone.

**5. Existing features modified**
- **World:** the dialogue box (story conversations), the world's talk routing, the HUD, the battle refresh.
- **Shared:** the modal (always takes taps), the title picker and `set_title` (story titles), Home (both layouts).
- **Map:** the Greenhaven map (the crystal at 14, 31).
- **Tests:** the world test.

**6. Bugs discovered**
- **Modals in the world:** modals inside the world's overlay ignored taps, so the reward and quest list couldn't be
  closed.
- **Walking tip:** loading into the world counted as walking, so the walking tip vanished before the player moved.
- **Hidden goal count:** the goal line hid the count on the HUD card, and didn't say only Greenhaven's monsters
  count.
- **Stale story:** a second player on the same device briefly saw the first one's story.

**7. Bugs fixed:** all four in item 6, each with a test that failed first.

**8. Remaining blockers**
- **Owner choices:** a privacy-request address, and a lawyer's check of the privacy page.
- **Owner setup:** custom SMTP, and deploying the room server (needed for Phase 4, multiplayer).
- **Before the public beta:** clear the test accounts from the live database (decision #59).

**9. Files modified**
- **New:**
  - `src/features/story/*`, `src/features/tutorial/*`;
  - `src/world3d/{QuestMarker,KnowledgeCrystal}.tsx`, `src/world3d/crystalLook(.test).ts`;
  - `supabase/migrations/20261129100000_story.sql`, `tests/rls/story.test.ts`.
- **Changed:**
  - `src/features/world/{WorldPage,DialogueBox}.tsx`, `src/world3d/World3D.tsx`,
    `src/features/battle/BattlePanel.tsx`;
  - `src/features/home/{HomePage,HomeLobby}.tsx`, `src/features/character/TitlePicker(.test).tsx`;
  - `src/components/ui/Modal.tsx`, `src/game/{store,map}.ts`, `src/game/maps/greenhaven.ts`;
  - `src/i18n/locales/*`, `src/test-setup.ts`, `tests/e2e/world.spec.ts`.
- **Docs:** `docs/decisions.md` (#59, #60), the audit, this tracker.

**10. Database and security changes**
- **Story migration (pushed):** three tables. Players can only read their own progress and the quest content.
- **`story_sync`:** `security definer`, a per-player lock, events used once, rewards once.
- **`set_title`:** also accepts titles earned in the story.

**11. Performance observations:** one small extra 3D group per island (the marker) and in Greenhaven (the crystal).
No new frame-rate measurements.

**12. Next three tasks**
1. **Phase 2, learning:** the six-level mastery dashboard and skill tree, and a chapter on each island using the same
   quest system (Science Island first).
2. **Phase 3, progression:** achievements and an Adventure Journal (quests and missions together), boss phases and
   rewards.
3. **A full browser run of quests 2 to 5:** add it once the Science Island chapter exists, so the voyage is tested
   end to end.

## Session 29 Nov 2026

**1. Current phase:** Phase 0.5, beta readiness (branch `beta-basics`, merged).

**2. Implemented this session**
- **Beta tag:** unreviewed lessons show "Beta" (with a "still being checked" tooltip) in all 7 languages; the owner
  chose to keep showing them.
- **Send feedback** (decision #58): a form with a type, 1 to 5 stars and 12 ready-made sentences, plus a text box for
  13 and over. It is on desktop Home, the phone Home "More" sheet and the world's settings, in all 7 languages.
  Admins and moderators read it in `/admin` ("Player feedback") and mark items done. The server rules are in the
  migration `20261128163202_feedback.sql`.
- **Privacy page** (`/privacy`): what the game keeps, never does, who sees it, where it is stored and how long, in
  English and Malay. It is linked from the welcome screen, sign-up, desktop Home and the More sheet.
- **Build number:** the Pages build passes the commit as `VITE_APP_VERSION`, so each feedback item names its build.

**3. Tested and passed**
- **Server tests:** all 26 files pass on a clean run (three batches of 24, 46 and 42 tests, plus the 11 files that
  passed on 28 Nov).
- **Unit tests:** 533 passed, 1 skipped (the C++ compile). New: the feedback form (under 13s get no text box; Send
  waits for a type and something to send; a refusal is explained and the text stays), the inbox, the privacy page
  (English, Malay, the two kept in step) and the settings button.
- **Phone fit:** 640 × 300, 740 × 360 and 844 × 390; the owner's 694 × 296 phone; the landscape test (4 passed). New
  checks: every part of the privacy page fits, and the feedback sheet (the adult version, the tallest) doesn't scroll.
- **Build:** type-check and production build.
- **Feedback on the server:** `tests/rls/feedback.test.ts`, 4 passed on the live project after the push (age rules,
  contact details, 500 characters, 5 an hour, players can't read the table, the inbox hides who sent it). The
  database linter and security advisors report no issues.

**4. Implemented but not fully tested**
- **A real phone:** sending feedback hasn't been tried on the owner's phone.
- **Privacy wording:** not checked by a lawyer, and the privacy-request address is empty (the page says it is being
  set up).

**5. Existing features modified**
- **Screens:** Home (desktop and phone), world settings, welcome, sign-up and `/admin`.
- **Lessons:** the lesson list now loads each lesson's status.
- **Release workflow:** `release.yml` passes the build number.

**6. Bugs discovered**
- **Home "More" sheet:** opening another sheet from it closed both, because the dialog's late close event cleared the
  new sheet. The phone test caught it with Send feedback.
- **Smallest phones:** the feedback sheet scrolled by 12 to 14 px at 640 × 300.
- **Stuck tests:** a browser test waits its full 15 minutes when the hourly guest sign-in limit refuses "Start Your
  Adventure", because clicks have no time limit of their own.

**7. Bugs fixed:** the first two in item 6. The teacher-class and pet-dressing failures from 28 Nov were not bugs:
they were the hourly guest sign-in limit.

**8. Remaining blockers**
- **Owner choice:** an address for privacy requests (the owner chose to leave it for now), and a lawyer's check of the
  privacy page.
- **Test project:** a separate Supabase test project (the owner sets it up in the other account); until then, tests
  use the live database in small batches.
- **Owner setup:** custom SMTP, and deploying the room server.

**9. Files modified**
- **New:** `src/features/feedback/*`, `src/features/privacy/*`, `src/features/admin/FeedbackInbox.tsx`,
  `supabase/migrations/20261128163202_feedback.sql`, `tests/rls/feedback.test.ts`.
- **Changed:**
  - `src/app/App.tsx`, `src/features/home/{HomePage,HomeLobby}.tsx`, `src/features/world/WorldSettings(.test).tsx`;
  - `src/features/landing/WelcomePage.tsx`, `src/features/authentication/SignupPage.tsx`;
  - `src/features/admin/AdminPage.tsx`, `src/features/academy/{AcademyPages,academyApi,language.test}.tsx?`;
  - `src/i18n/locales/*`, `tests/e2e/phone-fit.spec.ts`, `.github/workflows/release.yml`.
- **Docs:** `docs/decisions.md` (#58), the audit's status lines, this tracker.

**10. Database and security changes**
- **Feedback migration (pushed 29 Nov, with the owner's approval):** a `feedback` table closed to players (RLS on, no grants); three
  `security definer` functions. `send_feedback` checks the age band on the server, blocks phone numbers and emails,
  caps text at 500 characters and allows 5 an hour. `feedback_inbox` and `close_feedback` are for admins and
  moderators only and never return who sent an item.
- **Device detail:** feedback stores only the system name and screen size.

**11. Performance observations:** none new. The new pages load on demand (their own chunks).

**12. Next three tasks**
1. **Browser tests:** run the ones not run this week (parents, harvest, board, island, first-run, offline), in small
   batches; give the shared helpers a time limit, so a refused guest sign-in fails in seconds instead of 15 minutes.
2. **Test database:** the separate Supabase test project, once the owner has made it; then point the server and
   browser tests at it.
3. **Guided first adventure:** design it with the owner (Phase 1).

## Session 26–28 Nov 2026

**1. Current phase:** Phase 0 (audit) of the improvement roadmap in `docs/AUDIT-2026-11-28.md`; next is Phase 0.5,
beta readiness.

**2. Implemented this session**
- **Easier monsters:** normal monsters have 55–65 health, about three right answers (decision #51).
- **Phone proportions:** a closer phone camera and a compact battle (#52); full-screen app, the sky to the screen edge,
  and Home, Settings and the pet page fit the owner's phone (#55).
- **Defeat cutscene** (#53).
- **High graphics level;** Auto starts on Normal and no longer drops after battles (#54).
- **Arabic fixes and pausing:** Arabic battle-panel corners and text direction; the game pauses while the phone is
  upright.
- **Thin progress bars:** the Home and HUD XP bars, course bars and pet bars showed no fill; fixed.
- **Language Hall:** Arabic, Japanese, Korean and Mandarin courses, 12 lessons each (#56).
- **Code Academy:** Data Structures, AI basics, Machine Learning and C++ courses, 12 lessons each (#57), plus a
  "Lessons" GitHub workflow that compiles C++.
- **Paging on phones:** the Hall and the Academy page six courses to a screen; lesson word cards fit.
- **Owner documents:** a Malay Threads post, a feature list (`Downloads/EDUVENTURE-features.md`), this audit and tracker.

**3. Tested and passed**
- **Unit tests:** 524 passed, 1 skipped. The skip is the C++ compile, which needs g++; it passed on GitHub.
- **Browser tests:** world, landscape, phone fit and the Academy (including a full C++ lesson): 16 passed on 27 Nov.
- **Server tests:**
  - academy, language and battles/islands passed on 27 Nov;
  - on 28 Nov, 11 of 26 files passed: board, curriculum, difficulty, islands, marking, mastery, parents, returning,
    rls, slash and streaks.
- **Database:** advisors report no errors; `npm audit` finds 0 vulnerabilities.

**4. Implemented but not fully tested**
- **Language voices:** the Arabic, Japanese and Korean voices haven't been heard on a phone.
- **Real phone:** full screen and High graphics haven't been seen on the owner's real phone.
- **Language review:** the language courses haven't been checked by native speakers.

**5. Existing features modified**
- **Battles and world:** battle panel, world camera and quality settings, pet page layout, Home lobby, world settings.
- **App shell:** the progress bar component, the sky backdrop, and the native app start-up.
- **Lessons:** the lesson player (C++ mode) and the lesson rules (an id prefix per course).
- **Answer checking:** the answer normaliser (Japanese, Chinese and Arabic punctuation).

**6. Bugs discovered**
- **Auto graphics:** it dropped a level after every battle or tab switch.
- **Thin progress bars:** their gold fill was 0 px tall.
- **Arabic layout:** the battle header's corner was wrong and English punctuation sat at the wrong end.
- **Android build:** two APK builds failed on 27 Nov; the next build passed.
- **Unreviewed lessons are live:** `allow_draft_questions` is on, so all 144 "in review" lessons are shown to players.
- **Teacher classes:** the server test timed out creating a class on two runs.
- **Pet dressing:** the server test failed on two runs (the `look` field came back empty).

**7. Bugs fixed:** the first three in item 6.

**8. Remaining blockers**
- **Owner decision:** the lesson switch (publish reviewed lessons, or keep drafts visible for a known-tester beta).
- **Shared database:** server tests share the live database and its hourly guest sign-in limit, so a full run can't
  finish in one go.
- **Owner setup:**
  - custom SMTP for sign-up emails;
  - a Cloudflare deployment of the room server (for multiplayer);
  - a lawyer's check of the consent and privacy wording.

**9. Files modified (main ones)**
- **Battles and world:**
  - `src/features/battle/*` (BattlePanel, FinisherOverlay, QuestionCard, WhyNot);
  - `src/world3d/*` (World3D, Actors, DefeatBurst, finisher, Lively, livelyMotion, quality, qualityStore, wind, Ground);
  - `src/features/world/WorldSettings.tsx`, `src/features/home/HomeLobby.tsx`, `src/features/pet/PetPage.tsx`.
- **App shell:**
  - `src/components/ui/{FitToScreen,ProgressBar}.tsx`;
  - `src/app/{native,RotatePrompt}.ts(x)`;
  - `src/game/store.ts`, `src/features/parents/usePlayClock.ts`.
- **Lessons:** `src/features/academy/*` (LessonPlayer, LanguageStep, lessonSchema, speech, CodeEditor, KeyRow, AcademyPages).
- **Content and data:** `content/courses/*` (8 new courses), `src/i18n/locales/*`.
- **Workflow and docs:** `.github/workflows/content.yml`, `docs/decisions.md` (#51–#57), `docs/ROADMAP.md`.
- **Tests:** `tests/e2e/{phone-fit,world,academy}.spec.ts`, `tests/rls/{battles,islands,academy,language}.test.ts`.

**10. Database and security changes**
- **Migrations:**
  - `easier_monsters`;
  - `more_course_languages` (Arabic, Japanese, Korean and Mandarin; `norm_answer` ignores 。！？؟);
  - `cpp_courses`;
  - 8 generated lesson migrations.
- **Security check (28 Nov):**
  - no secrets anywhere in the git history;
  - the repository is public, so question answers are readable on GitHub (the owner keeps it public for now);
  - the database's guest sign-in limit is active.

**11. Performance observations**
- **Software 3D in tests:** Low runs at about 6.9 fps, Normal at 5 and High at 3.4. Auto settles at Low.
- **Laptop GPU:** Auto reaches High about 7 seconds after the world opens.
- **Not measured:** a real phone.

**12. Next three tasks**
1. **Finish verification:** rerun the teacher, pet, island and other rate-limited server tests in small hourly
   batches; run the browser tests not run this week; fix anything really broken (teacher classes, pet dressing).
2. **Beta readiness:** the owner's lesson-switch decision, then a privacy page and an in-game "Send feedback" button.
3. **Test database:** a separate Supabase project for automated tests (needs the owner to create it), then the design
   of the guided first adventure.
