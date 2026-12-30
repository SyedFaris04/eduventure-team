import { mkdirSync } from 'node:fs'
import { test, type Page } from '@playwright/test'
import { enterWorld, newPlayer } from './helpers'

// Real game screenshots for the website (decision #80): a tool, not a check. Every picture the site calls
// "gameplay" comes from here. Run: SITE_SHOTS=site/public/shots npx playwright test site-shots --project devices
const OUT = process.env.SITE_SHOTS
test.skip(!OUT, 'set SITE_SHOTS to a folder')

type Store = { getState: () => { monsters: { id: string; kind: string }[] }; setState: (s: object) => void }
const set = (page: Page, s: object) => page.evaluate((st) => (window as unknown as { __game: Store }).__game.setState(st), s)
const shot = (page: Page, name: string) => page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 78 })
const skipTips = (page: Page) => page.getByRole('button', { name: 'Skip tips' }).click({ timeout: 5000 }).catch(() => undefined)

const PLACES = [
  ['greenhaven', 'greenhaven'],
  ['science_island', 'science'],
  ['mathematics_mountains', 'maths'],
  ['technology_city', 'tech'],
  ['language_kingdom', 'language'],
  // My island with things from its catalogue on it, as a player who has built them sees it.
  ['my_island&showcase&at=10,9', 'my-island'],
] as const

test('website screenshots', async ({ browser }) => {
  test.setTimeout(900_000)
  mkdirSync(OUT!, { recursive: true })
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const page = await ctx.newPage()
  await newPlayer(page, { year: '2008', name: 'Aina Explorer' })

  // Each island, as the world preview draws it, with the camera pulled back to show more of it.
  await page.evaluate(() => localStorage.setItem('eduventure-team.camera', JSON.stringify({ tilt: 46, distance: 24, fov: 30, yaw: 0 })))
  for (const [place, name] of PLACES) {
    await page.goto(`/dev/world?place=${place}`)
    await page.locator('canvas').first().waitFor({ timeout: 60_000 })
    await page.waitForTimeout(9000)
    await shot(page, `world-${name}`)
  }

  // Playing: the world with its HUD, and a battle question.
  await page.goto('/home')
  await enterWorld(page)
  await skipTips(page)
  await page.waitForTimeout(6000)
  await shot(page, 'play-explore')
  // A Technology City monster, whose island asks cybersecurity first. Runs away from any other subject.
  for (let i = 0; i < 12; i++) {
    await set(page, { battle: { monsterId: 'bugsy', monster: 'bugsy' } })
    await page.getByRole('dialog').getByRole('button').nth(2).waitFor({ timeout: 30_000 })
    await page.waitForTimeout(2500)
    if (await page.getByRole('dialog').getByText('Cybersecurity', { exact: true }).isVisible()) break
    await page.getByRole('dialog').getByRole('button', { name: 'Run away' }).click()
    await page.getByRole('dialog').waitFor({ state: 'hidden', timeout: 15_000 }).catch(() => undefined)
    await set(page, { battle: null })
  }
  await shot(page, 'play-battle')
  await set(page, { battle: null })

  // The hero creator and Cyber HQ (the pet has its own live 3D section).
  await page.evaluate(() => localStorage.removeItem('eduventure-team.camera'))
  for (const [path, name] of [['/character', 'play-creator'], ['/cyber', 'play-cyber']] as const) {
    await page.goto(path)
    if (path === '/character') await page.getByRole('tab', { name: 'Outfit' }).click()
    await page.waitForTimeout(6000)
    await shot(page, name)
  }
  await ctx.close()

  // A phone held sideways, for the phone picture.
  const phone = await browser.newContext({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, storageState: undefined })
  const p = await phone.newPage()
  await newPlayer(p, { year: '2008', name: 'Hana Rider' })
  await enterWorld(p)
  await skipTips(p)
  await p.waitForTimeout(6000)
  await shot(p, 'phone-explore')
  await phone.close()
})
