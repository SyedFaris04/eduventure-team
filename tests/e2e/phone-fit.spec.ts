import { expect, test, type Browser, type Page } from '@playwright/test'
import { enterWorld, newPlayer } from './helpers'

// Every screen on the player's path fits a phone held sideways, with no page scroll and nothing off the side
// (spec docs/superpowers/specs/2026-11-21-phone-fit-design.md). 640 × 300 is a phone in Chrome with the address bar.
// 844 × 390 (most iPhones and Pixels sideways) is wide enough for the tablet (md) rules to apply too.
const SIZES = [
  { width: 740, height: 360 },
  { width: 640, height: 300 },
  { width: 844, height: 390 },
]

// The longest question a duel can ask (cy-uni-062).
const LONG_QUESTION = {
  id: 'q1', type: 'mcq', prompt: 'What is the difference between a vulnerability scan and a penetration test?', unit: null, difficulty: 3, subject: 'cybersecurity', status: 'published',
  options: [{ id: 'a', text: 'They are the same thing' }, { id: 'b', text: 'A scan finds known weaknesses automatically; a pentest actively exploits them to show impact' }, { id: 'c', text: 'A pentest is always automated' }, { id: 'd', text: 'A scan requires breaking into systems' }],
}

async function phone(browser: Browser, size: { width: number; height: number }, storageState?: string) {
  const ctx = await browser.newContext({ viewport: size, hasTouch: true, isMobile: true, storageState })
  return ctx.newPage()
}

/** The page does not scroll either way, and no box clips or scrolls its own content (a modal's body may). */
async function expectFits(page: Page, name: string, { boxes = true, root = 'main' } = {}) {
  await page.waitForTimeout(600)
  const m = await page.evaluate(() => ({
    h: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
    w: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    vh: innerHeight,
    vw: innerWidth,
  }))
  expect.soft(m.h, `${name}: ${m.h}px tall on a ${m.vh}px screen`).toBeLessThanOrEqual(m.vh + 1)
  expect.soft(m.w, `${name}: ${m.w}px wide on a ${m.vw}px screen`).toBeLessThanOrEqual(m.vw + 1)
  // Fitting by shrinking must stay readable: a fit box that shrank below half size was a layout bug (the Journal's
  // quest list once collapsed to a tiny box).
  const scales = await page.evaluate(() =>
    [...document.querySelectorAll('[data-fit="content"]')].map((e) => Number(/scale\(([\d.]+)\)/.exec((e as HTMLElement).style.transform)?.[1] ?? 1)),
  )
  expect.soft(Math.min(1, ...scales), `${name}: shrunk to ${Math.min(1, ...scales)} to fit`).toBeGreaterThanOrEqual(0.5)
  if (!boxes) return
  const clipped = await page.evaluate((root) =>
    [...document.querySelectorAll(`${root} *`)]
      .filter((e) => {
        const el = e as HTMLElement
        const css = getComputedStyle(el)
        const oy = css.overflowY
        // A deliberate line clamp (text ending in …) is not a clipped layout.
        if (css.webkitLineClamp && css.webkitLineClamp !== 'none') return false
        if (el.closest('[aria-hidden="true"]')) return false // pure decoration, such as the night city, runs off the screen on purpose
        return oy !== 'visible' && el.clientHeight > 24 && el.scrollHeight > el.clientHeight + 2 && !el.closest('dialog') && !(el instanceof HTMLSelectElement)
      })
      .map((e) => `${e.tagName.toLowerCase()}.${(e as HTMLElement).className.toString().split(' ').slice(0, 4).join('.')} (${(e as HTMLElement).scrollHeight}>${(e as HTMLElement).clientHeight})`),
    root,
  )
  expect.soft(clipped, `${name}: boxes that clip or scroll their content`).toEqual([])
}

/** Thin progress bars still leave room for their gold fill (a thick frame once left them 0 px tall). */
async function expectFillShows(page: Page, name: string) {
  const fills = await page.getByRole('progressbar').evaluateAll((bars) => bars.map((b) => (b.firstElementChild as HTMLElement | null)?.getBoundingClientRect().height ?? 0))
  expect.soft(fills.length, `${name}: no progress bars`).toBeGreaterThan(0)
  expect.soft(Math.min(...fills), `${name}: fill heights ${fills.join(', ')}`).toBeGreaterThanOrEqual(3)
}

async function expectInView(page: Page, name: string, locator: ReturnType<Page['locator']>) {
  const box = await locator.boundingBox()
  const vp = page.viewportSize()!
  expect.soft(box, `${name}: not on screen`).not.toBeNull()
  if (box) expect.soft(box.y + box.height, `${name}: below the screen`).toBeLessThanOrEqual(vp.height + 1)
}

test.describe('phone fit', () => {
  test.describe.configure({ timeout: 900_000 })

  test('signed out: loading, welcome, login, signup, explore', async ({ browser }) => {
    for (const size of SIZES) {
      const page = await phone(browser, size)
      const tag = `${size.width}x${size.height}`
      await page.goto('/welcome')
      await expectFits(page, `${tag} welcome`)
      await expectInView(page, `${tag} welcome start`, page.getByRole('button', { name: /Start Your Adventure/ }))
      await expectInView(page, `${tag} welcome explore`, page.getByRole('link', { name: /Explore the World/ }))
      for (const path of ['/login', '/signup', '/explore']) {
        await page.goto(path)
        await expectFits(page, `${tag} ${path}`)
      }
      // The privacy notice shows one part at a time: every part fits, and Next walks through them all.
      await page.goto('/welcome')
      await page.getByRole('link', { name: 'Privacy' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Privacy' })).toBeVisible()
      for (let part = 1; ; part++) {
        await expectFits(page, `${tag} privacy part ${part}`)
        const next = page.getByRole('button', { name: 'Next page' })
        if (await next.isDisabled()) break
        await next.click()
      }
      await expect(page.getByText(/being set up before the public launch/)).toBeVisible()
      // The sign-in forms use the width of the phone, not a narrow column in the middle.
      await page.goto('/login')
      const form = (await page.locator('form').boundingBox())!
      expect.soft(form.width, `${tag} login form width`).toBeGreaterThanOrEqual(size.width * 0.6)
      await page.context().close()
    }
  })

  // Phones often run a larger font or display size (Android "Font size", Chrome text scaling): the first screens must
  // still fit, and the login and signup forms use the width of wider phones instead of sitting in a narrow column.
  test('welcome, login and signup fit with a 125% font and fill wide phones', async ({ browser }) => {
    for (const size of [...SIZES, { width: 915, height: 412 }]) {
      const tag = `${size.width}x${size.height} big font`
      const page = await phone(browser, size)
      await page.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = '125%'))
      })
      for (const path of ['/welcome', '/login', '/signup']) {
        await page.goto(path)
        await page.waitForTimeout(800)
        await expectFits(page, `${tag} ${path}`)
      }
      await expectInView(page, `${tag} signup button`, page.getByRole('button', { name: 'Create account' }))
      await page.context().close()
    }
  })

  // The owner's phone (2026-11-27): 694 × 296 once the status bar and camera cut-out are taken, with a larger font.
  // A reviewer has an extra Home button, and a hatched pet fills the pet page: Home, the pet page and the world's
  // settings must still fit with nothing cut off.
  test('a reviewer with a hatched pet on a 694x296 phone with a 125% font', async ({ browser }) => {
    const tag = '694x296 big font'
    const page = await phone(browser, { width: 694, height: 296 })
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = '125%')))
    await newPlayer(page)
    await page.route('**/rest/v1/rpc/my_roles*', (route) => route.fulfill({ json: ['admin'] }))
    await page.route('**/rest/v1/player_pets*', (route) =>
      route.fulfill({ json: { species: 'naga', name: 'comel', stage: 'baby', form: null, points: 16, branches: { science: 6, maths: 4, technology: 3, language: 3 }, look: {} } }),
    )
    await page.goto('/home')
    await expect(page.getByRole('link', { name: /Review questions/ })).toBeVisible()
    await expectFits(page, `${tag} home`)
    await expectInView(page, `${tag} review questions`, page.getByRole('link', { name: /Review questions/ }))
    await expectFillShows(page, `${tag} home XP bar`)
    await page.goto('/pet')
    await expect(page.getByText('16 / 100 pet points')).toBeVisible()
    await expectFits(page, `${tag} pet`)
    await expectFillShows(page, `${tag} pet bars`)
    await page.goto('/home')
    await enterWorld(page)
    await expectFillShows(page, `${tag} world HUD XP bar`)
    await page.getByRole('button', { name: 'Settings' }).click()
    await expectFits(page, `${tag} world settings`, { root: '[role=dialog]' }) // the HUD's round picture crops on purpose
    await expectInView(page, `${tag} settings reset`, page.getByRole('button', { name: 'Reset camera' }))
    await page.context().close()
  })

  for (const size of SIZES)
  test(`onboarding, creator, home and the pages off home at ${size.width}x${size.height}`, async ({ browser }) => {
    {
      const tag = `${size.width}x${size.height}`
      const page = await phone(browser, size)
      const next = () => page.getByRole('button', { name: 'Next', exact: true }).click()
      await page.goto('/welcome')
      await page.getByRole('button', { name: /Start Your Adventure/ }).click()
      await expectFits(page, `${tag} onboarding age`)
      await page.getByLabel('Year you were born').selectOption('2000')
      await next()
      await expectFits(page, `${tag} onboarding level`)
      await page.getByRole('button', { name: /Lower Secondary School/ }).click()
      await next()
      await expectFits(page, `${tag} onboarding country`)
      await page.getByPlaceholder('Search countries').fill('Malaysia') // phones page the list: search, as a player would
      await page.getByRole('listbox', { name: 'Where do you study?' }).getByRole('option', { name: /Malaysia/ }).click()
      await next()
      await expectFits(page, `${tag} onboarding curriculum`)
      await page.getByRole('button', { name: /International/ }).click()
      await next()
      await expectFits(page, `${tag} onboarding grade`)
      await page.getByRole('button', { name: 'Not sure / skip' }).click()
      await next()
      await expectFits(page, `${tag} onboarding language`)
      await next()
      await expectFits(page, `${tag} onboarding goals`)
      await next()
      await expectFits(page, `${tag} onboarding difficulty`)
      await expectInView(page, `${tag} onboarding finish`, page.getByRole('button', { name: 'Save and continue' }))
      await page.getByRole('button', { name: 'Save and continue' }).click()

      await expect(page.getByRole('button', { name: 'Save hero' })).toBeVisible()
      for (const tab of ['Body', 'Hair', 'Face', 'Outfit', 'Gear', 'Name']) {
        await page.getByRole('tab', { name: tab }).click()
        for (let part = 1; ; part++) {
          await expectFits(page, `${tag} creator ${tab} page ${part}`)
          const more = page.getByRole('button', { name: 'Next page' })
          if (!(await more.isVisible()) || (await more.isDisabled())) break
          await more.click()
        }
      }
      await expectInView(page, `${tag} creator save`, page.getByRole('button', { name: 'Save hero' }))
      await page.getByLabel('Hero name').fill('Fit Tester')
      await page.getByRole('button', { name: 'Save hero' }).click()
      await expect(page).toHaveURL(/\/home$/)
      await expectFits(page, `${tag} home`)
      await expectInView(page, `${tag} home enter world`, page.getByRole('link', { name: /Enter the World/ }))
      // Send feedback (an adult here, so with the text box: the tallest version) fits without scrolling its sheet.
      await page.getByRole('button', { name: 'More', exact: true }).click()
      await page.getByRole('button', { name: 'Send feedback' }).click()
      const sheet = page.getByRole('dialog', { name: 'Send feedback' })
      await expect(sheet.getByRole('textbox')).toBeVisible()
      await expectInView(page, `${tag} feedback send`, sheet.getByRole('button', { name: 'Send', exact: true }))
      const spill = await sheet.evaluate((d) => { const body = d.lastElementChild as HTMLElement; return body.scrollHeight - body.clientHeight })
      expect.soft(spill, `${tag} feedback sheet scrolls by ${spill}px`).toBeLessThanOrEqual(2)
      await page.keyboard.press('Escape')

      for (const path of ['/shop', '/pet', '/library', '/cyber', '/settings/academic']) {
        await page.goto(path)
        await page.waitForTimeout(1200)
        await expectFits(page, `${tag} ${path}`)
      }

      // My learning with plenty to show (stand-in rows for the player's topic table): both tabs fit.
      const topic = (subject_id: string, t: string, attempts: number, mastery: number, strength_days: number, due_at = '2099-01-01T00:00:00Z') =>
        ({ subject_id, topic: t, attempts, correct: Math.round(attempts * mastery), mastery, strength_days, due_at, last_seen: '2026-11-28T00:00:00Z' })
      await page.route('**/rest/v1/topic_mastery*', (route) => route.fulfill({ json: [
        topic('mathematics', 'Fractions', 12, 0.86, 8), topic('mathematics', 'Decimals', 5, 0.43, 1, '2026-01-01T00:00:00Z'), topic('mathematics', 'Place value', 6, 0.7, 2),
        topic('science', 'Plants', 8, 0.78, 4), topic('science', 'Forces', 2, 0.25, 1, '2026-01-01T00:00:00Z'), topic('english', 'Grammar', 4, 0.66, 1),
        topic('history', 'Melaka Sultanate', 3, 0.6, 1, '2026-01-02T00:00:00Z'), topic('programming', 'Python basics', 9, 0.8, 5),
      ] }))
      await page.goto('/learning')
      await expect(page.getByRole('tab', { name: 'Overview' })).toBeVisible()
      await expectFits(page, `${tag} my learning`)
      await page.getByRole('tab', { name: 'Skill tree' }).click()
      await expectFits(page, `${tag} skill tree`)
      await page.unroute('**/rest/v1/topic_mastery*')

      // The Adventure Journal: quests, missions and every page of achievements fit.
      await page.goto('/journal')
      await expect(page.getByRole('tab', { name: 'Quests' })).toBeVisible()
      await expectFits(page, `${tag} journal quests`)
      await page.getByRole('tab', { name: 'Missions' }).click()
      await expectFits(page, `${tag} journal missions`)
      await page.getByRole('tab', { name: 'Achievements' }).click()
      await expect(page.getByText(/of \d+ earned/)).toBeVisible()
      for (let part = 1; ; part++) {
        await expectFits(page, `${tag} achievements ${part}`)
        const next = page.getByRole('button', { name: 'Next page' })
        if (!(await next.count()) || (await next.isDisabled())) break
        await next.click()
      }

      // Friends: the whole page (code, adding, requests, a page of friends) and a chat fit, from a test stand-in.
      const friend = (n: number, chat = 'typed') => ({ public_id: `00000000-0000-0000-0000-00000000000${n}`, name: ['Aina', 'Ben', 'Chen', 'Dewi', 'Eli'][n], level: 3 + n, online: n % 2 === 0, chat, unread: n === 0 ? 2 : 0 })
      await page.route('**/rest/v1/rpc/my_friends*', (r) => r.fulfill({ json: {
        rights: { can_friend: true, can_chat: true, can_type: true, reason: null }, code: 'K7QW2M',
        friends: [0, 1, 2, 3, 4].map((n) => friend(n, n === 1 ? 'phrases' : 'typed')),
        incoming: [{ public_id: '00000000-0000-0000-0000-000000000009', name: 'Farid', level: 2 }],
        outgoing: [{ public_id: '00000000-0000-0000-0000-000000000008', name: 'Gita', level: 6 }] } }))
      await page.route('**/rest/v1/rpc/friend_chat*', (r) => r.fulfill({ json: [
        { id: 1, mine: false, phrase: null, body: 'Want to study fractions after school?' }] }))
      await page.route('**/chat/*', (r) => r.fulfill({ json: r.request().url().endsWith('/unread') ? {} : [{ id: 2, mine: true, phrase: 'f01', body: null }] }))
      await page.goto('/friends')
      await expect(page.getByText('K7QW2M')).toBeVisible()
      await expectFits(page, `${tag} friends`)
      await page.getByRole('button', { name: 'Chat with Aina' }).click()
      await expect(page.getByText('Want to study fractions after school?')).toBeVisible()
      await expectFits(page, `${tag} friend chat`, { root: 'dialog' })
      await page.unroute('**/rest/v1/rpc/my_friends*')
      await page.unroute('**/rest/v1/rpc/friend_chat*')
      await page.unroute('**/chat/*')

      // The arena with a full leaderboard, and a duel round, fit (test stand-ins).
      await page.route('**/rest/v1/rpc/arena_leaderboard*', (r) => r.fulfill({ json: {
        week: '2026-11-30', ends_at: '2026-12-06T16:00:00Z', can_play: true, reason: null,
        rows: Array.from({ length: 20 }, (_, i) => ({ rank: i + 1, name: `Player ${i + 1}`, title: ['legend', 'master', 'expert', 'advanced', 'intermediate', 'common'][Math.min(5, i)], points: 60 - i * 3, wins: 20 - i, played: 22, me: i === 7 })),
        me: { points: 39, wins: 13, played: 22, rating: 1360, title: 'expert', rank: 8 } } }))
      await page.goto('/arena')
      await expect(page.getByRole('button', { name: 'Find an opponent' })).toBeVisible()
      await expectFits(page, `${tag} arena`)
      await page.route('**/rest/v1/rpc/duel_state*', (r) => r.fulfill({ json: {
        id: 'd1', kind: 'arena', status: 'active', me: { lives: 2, title: 'expert' },
        opponent: { public_id: 'p2', name: 'Aina', lives: 3, title: 'master' },
        round: { round: 4, ends_in_ms: 12000, question: LONG_QUESTION,
          my_answer: null, their_answered: true, won_by: null, ended: false, reveal: null },
        next_in_ms: null, starts_in_ms: null, winner: null, rating: null } }))
      await page.goto('/duel/d1')
      await expect(page.getByText(LONG_QUESTION.prompt)).toBeVisible()
      await expectFits(page, `${tag} duel`)
      await page.unroute('**/rest/v1/rpc/arena_leaderboard*')
      await page.unroute('**/rest/v1/rpc/duel_state*')

      // The egg picker appears at level 2: stand in a level-2 answer for the player's XP row and look at it.
      await page.route('**/rest/v1/player_xp*', (route) => route.fulfill({ json: { xp: 150, level: 2 } }))
      await page.route('**/rest/v1/rpc/my_pets*', (route) => route.fulfill({ json: { may_type: true, resting: [{ species: 'harimau', name: 'Raja Rimba Kecil', stage: 'baby', form: null, look: {}, points: 0 }] } }))
      await page.goto('/pet')
      await expect(page.getByRole('button', { name: /Hatch!/ })).toBeVisible()
      await expectFits(page, `${tag} pet egg picker`)
      await expectInView(page, `${tag} hatch`, page.getByRole('button', { name: /Hatch!/ }))
      // A grown pet with the collection beside it, and the skins on their stage.
      await page.route('**/rest/v1/player_pets*', (route) =>
        route.fulfill({ json: { species: 'naga', name: 'Si Naga Berani 1', stage: 'adult', form: 'technology', points: 316, branches: { science: 6, maths: 4, technology: 303, language: 3 }, look: { skin: 'pet_skin_cyber' } } }),
      )
      await page.goto('/pet')
      await expect(page.getByRole('button', { name: 'Call Raja Rimba Kecil' })).toBeVisible()
      await expectFits(page, `${tag} my pets`)
      await expectInView(page, `${tag} last egg`, page.getByRole('button', { name: /Baby T-rex: a new egg/ }))
      await page.getByRole('link', { name: 'Skins' }).click()
      await expect(page.getByRole('heading', { name: 'Cyber Neon' })).toBeVisible()
      await expectFits(page, `${tag} pet skins`)
      for (const skin of ['Frost Crystal', 'Royal Gold']) await expectInView(page, `${tag} ${skin}`, page.getByRole('button', { name: skin, exact: true }))
      await page.unroute('**/rest/v1/player_pets*')
      await page.unroute('**/rest/v1/player_xp*')

      await page.goto('/home')
      await enterWorld(page)
      await expectFits(page, `${tag} world`, { boxes: false })
      const box = async (name: string) => (await page.getByLabel(name, { exact: true }).first().boundingBox())!
      const hud = await box('Your hero')
      const map = await box('Enlarge map')
      const pad = (await page.getByTestId('stick-pad').boundingBox())! // the pad itself, resting in its corner
      expect.soft(hud.height, `${tag} hero card height`).toBeLessThanOrEqual(56)
      expect.soft(map.width, `${tag} minimap width`).toBeLessThanOrEqual(130)
      expect.soft(map.height, `${tag} minimap height`).toBeLessThanOrEqual(90)
      expect.soft(pad.width, `${tag} joystick size`).toBeLessThanOrEqual(104)
      await page.context().close()
    }
  })
})

