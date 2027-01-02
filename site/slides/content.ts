/**
 * The words of the presentation (SSE3308 K1, group Fastapper): one slide for each criterion of the lecturer's rubric,
 * with what to say, what to press and what may be asked. content.test.ts checks the numbers against the code.
 */
export type SlideInfo = {
  id: string
  title: string
  /** The rubric's marks; none on the cover and the last slide. */
  marks?: number
  icon: string
  say: string
  press?: string
  ask?: [string, string][]
}

export const SLIDES: SlideInfo[] = [
  {
    id: 'start',
    title: 'EDUVENTURE',
    icon: 'compass',
    say: 'Good day. We are group Fastapper. Every day people lose money to messages they could have spotted. Reading a list of rules is boring, so we made the lesson an adventure: EDUVENTURE, a 3D game in the browser that trains you to recognise and stop online threats. Our slides are part of the game, so everything you see here is real and live.',
    press: 'Turn the sound on (speaker, bottom right), then the right arrow.',
  },
  {
    id: 'immersive',
    title: 'Immersive & Interactive Experience',
    marks: 20,
    icon: 'swords',
    say: 'This is our real arena, running live in the slide. Class, help us beat the hacker bot: which answer is right? In the game two players see the same question, and the first right answer attacks. Every model here is our own, made by our own scripts to match one storybook style. You raise pets, change your hero, and every place has its own music. A wrong answer is never just “wrong”: the game explains why.',
    press: 'Let the class shout an answer and click it. Three right answers end the fight.',
    ask: [
      ['Did you download the 3D models?', 'No. Heroes, pets, monsters and houses are sculpted by the Python scripts in our art folder. Only the invisible skeleton that moves the heroes is a free one.'],
      ['How does this teach?', 'You answer, you see the result at once, and you read why. That loop is how people remember.'],
    ],
  },
  {
    id: 'frontend',
    title: 'Frontend Development & UI/UX',
    marks: 15,
    icon: 'island',
    say: 'The frontend is React and TypeScript, styled with Tailwind, and the world is drawn with Three.js. One design runs from the website to the world: parchment, wood and gold. These are real screenshots. On a phone held sideways everything fits with no scrolling, and the player can switch between seven languages. Arabic even turns the whole layout around.',
    press: 'Switch laptop and phone, then tap a few languages.',
    ask: [
      ['How do you know it is accessible?', 'Automatic browser tests check contrast, labels and keyboard use on our main pages. Players who turn motion off get a calmer game.'],
      ['Is it only a website?', 'It is also an Android app that opens the same game.'],
    ],
  },
  {
    id: 'backend',
    title: 'Backend Development & Server-side Logic',
    marks: 15,
    icon: 'crystal',
    say: 'Our API runs on Cloudflare Workers. Follow one request: the server checks who you are, how often you ask, and what you sent. Only then does it mark your answer and save it through Drizzle ORM. The browser is never trusted: it gets the answer key only after you have answered. Now watch the real server reply.',
    press: '“Is it alive?”, then “No sign-in”: the parcel stops at the token check with a real 401.',
    ask: [
      ['Why mark on the server?', 'Anyone can change what their own browser does. If the browser decided, everyone could give themselves full marks.'],
      ['Why Cloudflare Workers?', 'It runs close to the player, needs no server to look after, and the database sits beside it.'],
    ],
  },
  {
    id: 'database',
    title: 'Database Design & Integration',
    marks: 15,
    icon: 'chest',
    say: 'Sixteen related tables in Cloudflare D1. One mission has many items; one attempt has many answers. Foreign keys keep them together, and a unique rule means a question can be answered only once. We never write SQL by hand: Drizzle, our ORM, turns typed code into SQL. Here are all four operations on a scam report: create, read, update and delete.',
    press: 'C, R, U, D: the code and the SQL it becomes. Click any table to see its columns.',
    ask: [
      ['Why is audit_logs on its own?', 'So the history survives when a player or a mission is deleted.'],
      ['Why two databases?', 'Supabase PostgreSQL keeps the game world and the sign-in. D1 keeps Cyber HQ, friend chat, teacher classes and feedback, right beside our API.'],
    ],
  },
  {
    id: 'security',
    title: 'Web Application Security Methods',
    marks: 15,
    icon: 'shield',
    say: 'A security game has to be secure itself. Here is a certificate signed with RSA. I change one letter of the name, and the signature fails, because only our server has the private key. The other shields cover everything in the rubric: authentication, roles, hashed passwords, input checks, SQL injection, XSS and sessions. Pick any attack and we will show the defence.',
    press: 'Change one letter of the name. Then “SQL injection”: it attacks our live server for real.',
    ask: [
      ['Signing or encrypting?', 'Signing: the private key signs, the public key checks. Encrypting: the public key locks, the private key opens. We use one key pair for each.'],
      ['Why hash a password and not encrypt it?', 'Nobody, including us, should be able to turn it back.'],
      ['Why use AES as well as RSA?', 'RSA can lock only a few hundred bytes. So a new AES key locks the report, and RSA locks that key, as HTTPS does.'],
    ],
  },
  {
    id: 'integration',
    title: 'System Functionality & Integration',
    marks: 10,
    icon: 'compass',
    say: 'One journey through the whole system. The player signs in once and that sign-in works everywhere. They battle, pass four missions, earn a signed certificate and report a scam, and an admin handles the report. The lights below show which systems each step uses. A browser test plays this whole journey for us, so we know that the parts work together.',
    press: 'Play the journey, or click any stop.',
    ask: [
      ['How do the two servers trust each other?', 'Supabase signs the sign-in token. Cloudflare checks that signature with Supabase’s public key.'],
      ['What if one part is down?', 'The rest of the game still works, and Cyber HQ says that it is not connected instead of breaking.'],
    ],
  },
  {
    id: 'quality',
    title: 'Code Quality & Testing',
    marks: 5,
    icon: 'trophy',
    say: 'We do not only click around and hope. More than eight hundred automatic tests check the game and the API, and browser tests play it like a person. Every push to GitHub runs the tests first: if one fails, nothing is published. The code is strict TypeScript in small files, and a player sees an error screen with a way back, never a blank page.',
    press: '“Run the tests” replays the real result of our last run.',
    ask: [
      ['What is the difference between the kinds of test?', 'A unit test checks one rule. An API test sends real requests to the server on a real database. A browser test clicks through the pages.'],
      ['Tell us about a bug the tests found.', 'Testing the published game found that every page played the same music, because the address has a folder in front online. Now a check runs on every release.'],
    ],
  },
  {
    id: 'demo',
    title: 'Documentation & Project Demonstration',
    marks: 5,
    icon: 'book',
    say: 'Everything is written down: the project documentation, a guide for the server, a set-up guide, and a log that says why we made each big decision. Now the best part, the live demo. Each stop on this map opens the real game.',
    press: 'Open the stops from top to bottom. Each opens in a new tab.',
    ask: [
      ['Did you use AI tools?', 'Yes, with Claude Code, and the report says so. We can explain every part of the system.'],
    ],
  },
  {
    id: 'end',
    title: 'Quest complete!',
    icon: 'trophy',
    say: 'Eight quests, one goal: spot the threat, stop it, and help others do the same. Scan the code and play it yourself. Thank you. We are happy to take questions.',
  },
]

export type Fact = [icon: string, big: string, small?: string]
export const FACTS: Record<string, Fact[]> = {
  immersive: [
    ['Boxes', 'Our own 3D art'],
    ['Swords', 'Live duels'],
    ['Gamepad2', '6 kinds of play'],
    ['PawPrint', '6 pets, 5 skins'],
    ['Music', 'Music everywhere'],
  ],
  frontend: [
    ['Palette', 'One storybook style', 'website, menus and world'],
    ['Smartphone', 'Fits every screen', 'no scrolling on a phone'],
    ['Languages', '7 languages', 'right-to-left too'],
    ['Accessibility', 'For everyone', 'keyboard, contrast, less motion'],
  ],
  backend: [
    ['Route', '48 REST endpoints'],
    ['ShieldCheck', 'Marked on the server'],
    ['EyeOff', 'No answer key sent early'],
    ['Gauge', 'Rate limits, clear errors'],
  ],
  quality: [
    ['Braces', 'Strict TypeScript', 'no guessing about types'],
    ['FolderTree', 'Small files', 'one job each'],
    ['LifeBuoy', 'Errors are handled', 'never a blank page'],
  ],
}

/** The results of the real runs: unit and API tests on 2 January 2027, browser tests on 31 December 2026. */
export const TESTS = { unit: 777, api: 85, browser: 39 }

export type Column = [name: string, key?: 'PK' | 'FK']
/** The sixteen tables of server/api/src/db/schema.ts, and their place in the drawing (column, row). */
export const TABLES: { name: string; at: [number, number]; note: string; columns: Column[] }[] = [
  { name: 'sessions', at: [0, 0], note: 'One row per signed-in device', columns: [['id', 'PK'], ['player_id', 'FK'], ['device'], ['created_at'], ['last_seen_at'], ['ended_at'], ['ended_reason']] },
  { name: 'feedback', at: [0, 3], note: 'Typed words are stored only encrypted', columns: [['id', 'PK'], ['player_id', 'FK'], ['category'], ['rating'], ['preset'], ['sealed'], ['screen'], ['device'], ['app_version'], ['age_band'], ['status'], ['created_at']] },
  { name: 'chat_messages', at: [2, 0], note: 'Typed words are stored only encrypted', columns: [['id', 'PK'], ['chat_id', 'FK'], ['sender_id', 'FK'], ['phrase'], ['sealed'], ['created_at'], ['read_at'], ['reported']] },
  { name: 'chats', at: [3, 0], note: 'Two friends, and their own key, locked with RSA', columns: [['id', 'PK'], ['member_a'], ['member_b'], ['key_id'], ['wrapped_key'], ['created_at']] },
  { name: 'certificates', at: [0, 1], note: 'The signed text and its RSA signature', columns: [['code', 'PK'], ['player_id', 'FK'], ['payload'], ['signature'], ['key_id'], ['created_at'], ['revoked_at']] },
  { name: 'reports', at: [0, 2], note: 'Scam reports, stored only encrypted', columns: [['id', 'PK'], ['player_id', 'FK'], ['category'], ['status'], ['key_id'], ['wrapped_key'], ['iv'], ['ciphertext'], ['created_at'], ['updated_at']] },
  { name: 'players', at: [1, 1], note: 'Hero name only, never a real name', columns: [['id', 'PK'], ['name'], ['public_id'], ['created_at']] },
  { name: 'attempts', at: [2, 1], note: 'One try at a mission', columns: [['id', 'PK'], ['player_id', 'FK'], ['mission_id', 'FK'], ['started_at'], ['finished_at'], ['percent'], ['passed']] },
  { name: 'attempt_answers', at: [3, 3], note: 'Unique: one answer per question', columns: [['id', 'PK'], ['attempt_id', 'FK'], ['item_id', 'FK'], ['answer'], ['points'], ['answered_at']] },
  { name: 'missions', at: [3, 1], note: 'Written by admins', columns: [['id', 'PK'], ['title'], ['summary'], ['position'], ['pass_percent'], ['active'], ['updated_at']] },
  { name: 'mission_items', at: [3, 2], note: 'Questions; the key stays on the server', columns: [['id', 'PK'], ['mission_id', 'FK'], ['position'], ['kind'], ['payload'], ['answer_key'], ['explanation']] },
  { name: 'classes', at: [1, 2], note: 'A teacher, and the code to join', columns: [['id', 'PK'], ['teacher_id', 'FK'], ['name'], ['school'], ['code'], ['created_at'], ['archived_at']] },
  { name: 'class_members', at: [2, 2], note: 'One student in one class, and this week', columns: [['class_id', 'FK'], ['student_id', 'FK'], ['joined_at'], ['week'], ['days'], ['questions'], ['correct']] },
  { name: 'class_quests', at: [1, 3], note: 'A topic, a target and a last day', columns: [['id', 'PK'], ['class_id', 'FK'], ['subject'], ['topic'], ['tp'], ['target'], ['due_on'], ['created_at']] },
  { name: 'quest_progress', at: [2, 3], note: 'Gone when the student leaves the class', columns: [['quest_id', 'FK'], ['class_id', 'FK'], ['student_id', 'FK'], ['progress']] },
  { name: 'audit_logs', at: [1, 0], note: 'Who changed what; stands alone', columns: [['id', 'PK'], ['actor_id'], ['action'], ['target'], ['created_at']] },
]
/** One → many (or one → one, marked). */
export const LINKS: [from: string, to: string][] = [
  ['players', 'sessions'], ['players', 'certificates'], ['players', 'reports'], ['players', 'feedback'], ['players', 'attempts'], ['players', 'chat_messages'], ['chats', 'chat_messages'],
  ['missions', 'attempts'], ['missions', 'mission_items'], ['attempts', 'attempt_answers'], ['mission_items', 'attempt_answers'],
  ['players', 'classes'], ['players', 'class_members'], ['classes', 'class_members'], ['classes', 'class_quests'], ['class_quests', 'quest_progress'], ['class_members', 'quest_progress'],
]

export const CRUD = [
  { op: 'Create', who: 'A player sends a scam report', tables: ['reports'], code: 'db.insert(reports)\n  .values({ id, playerId, ...sealed })', sql: 'insert into "reports" ("id", "player_id", …)\nvalues (?, ?, …)' },
  { op: 'Read', who: 'A player reads only their own', tables: ['reports'], code: 'db.query.reports.findMany({\n  where: eq(reports.playerId, me),\n})', sql: 'select … from "reports"\nwhere "reports"."player_id" = ?' },
  { op: 'Update', who: 'An admin moves a report along', tables: ['reports', 'audit_logs'], code: "db.update(reports)\n  .set({ status: 'reviewing' })\n  .where(eq(reports.id, id))", sql: 'update "reports" set "status" = ?\nwhere "reports"."id" = ?' },
  { op: 'Delete', who: 'A player removes their own', tables: ['reports'], code: 'db.delete(reports).where(and(\n  eq(reports.id, id),\n  eq(reports.playerId, me)))', sql: 'delete from "reports" where ("reports"."id" = ?\nand "reports"."player_id" = ?)' },
] as const

export const SYSTEMS = ['Supabase sign-in', 'PostgreSQL', 'Cloudflare API', 'D1 database', 'RSA keys'] as const
export const JOURNEY: { name: string; shot: string; line: string; uses: number[] }[] = [
  { name: 'Sign in', shot: 'signin', line: 'One account for the whole game', uses: [0] },
  { name: 'Battle', shot: 'battle', line: 'Right answers win XP and gold', uses: [0, 1] },
  { name: 'Mission', shot: 'mission', line: 'Marked on the server, explained at once', uses: [0, 2, 3] },
  { name: 'Certificate', shot: 'certificate', line: 'Signed once all four are passed', uses: [0, 1, 2, 3, 4] },
  { name: 'Report', shot: 'report', line: 'Encrypted before it leaves the browser', uses: [0, 2, 3, 4] },
  { name: 'Admin', shot: 'admin', line: 'The role is checked every time', uses: [0, 1, 2, 3, 4] },
]

export const DOCS: [icon: string, name: string, what: string][] = [
  ['BookOpen', 'Project documentation', 'design, security, tests, user guide'],
  ['Server', 'API guide', 'routes, set-up, keys'],
  ['Wrench', 'Set-up guide', 'run your own copy'],
  ['Signpost', 'Decision log', '94 choices, each with its reason'],
  ['ScrollText', 'Credits', 'art, music, libraries, AI help'],
]
/** The demo's stops: what to show, for how long, and the page of the live game it opens. */
export const DEMO: [name: string, show: string, time: string, path: string][] = [
  ['The world', 'Walk, battle, answer wrong once', '90 s', 'world'],
  ['Phishing Inbox', 'Tap the clues, report the email', '90 s', 'cyber/phishing'],
  ['The RSA Vault', 'Turn the key: n, e and d', '90 s', 'cyber/rsa'],
  ['Ransomware', 'Unplug, contain, restore', '60 s', 'cyber/incident'],
  ['Cyber HQ', 'Claim and forge the certificate; send a report', '90 s', 'cyber'],
  ['Control room', 'Player refused, admin in, audit log', '60 s', 'cyber/control'],
]
