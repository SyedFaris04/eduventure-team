// Serves pages/ under /eduventure-team/ the way GitHub Pages does (a missing file gets the site's root 404.html, never one in a
// subfolder) and checks
// the download page, the presentation, the game, a cold deep link and an unknown game path in Chromium. Run after npm run build:pages.
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { chromium } from 'playwright'

const ROOT = 'pages'
const PREFIX = '/eduventure-team'
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' }

const server = createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (!url.startsWith(PREFIX)) return res.writeHead(404).end()
  let file = normalize(join(ROOT, url.slice(PREFIX.length)))
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (existsSync(file)) return res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
  res.writeHead(404, { 'content-type': 'text/html' }).end(readFileSync(join(ROOT, '404.html')))
})
await new Promise((r) => server.listen(5180, r))
const base = 'http://localhost:5180'

const missing = []
const errors = []
/** A browser of its own for each part: software 3D can leave one up to minutes of unfinished drawing. */
async function open() {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await browser.newPage()
  page.on('response', (r) => r.status() === 404 && r.url().includes('/assets/') && missing.push(r.url()))
  page.on('pageerror', (e) => errors.push(e.message))
  // Anything the page's Content-Security-Policy stops is something the site itself needs, or something that shouldn't be there.
  page.on('console', (m) => /Content Security Policy/i.test(m.text()) && errors.push(m.text()))
  return { browser, page }
}
let { browser, page } = await open()
const fail = (msg) => {
  console.error('pages check failed:', msg)
  if (process.env.GITHUB_ACTIONS) console.log(`::error title=check-pages::${msg}`) // shows on the run's summary page
  process.exitCode = 1
}
try {
  // The website (decision #80): the real Play, APK and Privacy links, section links that land, the language switch,
  // a demo answer, every image loading, and no sideways scrolling.
  const APK = 'https://github.com/SyedFaris04/eduventure-team/releases/latest/download/eduventure.apk'
  const siteMissing = []
  page.on('response', (r) => r.status() >= 400 && r.url().startsWith(`${base}/eduventure-team/`) && !r.url().includes('/play/') && siteMissing.push(`${r.status()} ${r.url()}`))
  await page.goto(`${base}/eduventure-team/`)
  await page.evaluate(() => localStorage.removeItem('eduventure.site.lang'))
  await page.reload()
  const play = page.getByRole('link', { name: 'Play for free' })
  if (!(await play.isVisible())) fail('website has no play link')
  if ((await play.getAttribute('href')) !== 'play/') fail('the play link does not go to the game')
  const apk = page.getByRole('link', { name: 'Download Android APK' })
  if (!(await apk.isVisible()) || (await apk.getAttribute('href')) !== APK) fail('website has no working APK link')
  for (const name of ['Play now', 'Play on web', 'Play EDUVENTURE']) if ((await page.getByRole('link', { name, exact: true }).first().getAttribute('href')) !== 'play/') fail(`"${name}" does not open the game`)
  for (const name of ['Download APK', 'Download for Android']) if ((await page.getByRole('link', { name, exact: true }).first().getAttribute('href')) !== APK) fail(`"${name}" does not download the app`)
  if ((await page.getByRole('link', { name: 'Privacy' }).getAttribute('href')) !== 'play/privacy') fail('the privacy link does not go to the privacy page of the game')
  // Every in-page link lands on a section, and no link is an empty "#".
  const dead = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')).filter((h) => h === '#' || !document.getElementById(h.slice(1))))
  if (dead.length) fail(`in-page links that land nowhere: ${[...new Set(dead)].join(', ')}`)
  await page.getByRole('button', { name: /Bahasa Melayu|BM/ }).first().click()
  if (!(await page.getByRole('link', { name: 'Muat turun APK Android' }).isVisible())) fail('the language switch did not change the page to Malay')
  await page.getByRole('button', { name: /English|EN/ }).first().click()
  await page.getByRole('button', { name: /courier/ }).click()
  if (!(await page.getByText('Right! The Sproutling takes a hit.').isVisible())) fail('the demo question did not answer')
  // Scroll the whole page so every lazy picture loads, then check they all did.
  for (let y = 0, h = await page.evaluate(() => document.documentElement.scrollHeight); y < h; y += 600) {
    await page.evaluate((v) => window.scrollTo(0, v), y)
    await page.waitForTimeout(150)
  }
  await page.waitForTimeout(1500)
  const broken = await page.evaluate(() => [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src')))
  if (broken.length) fail(`pictures that did not load: ${broken.join(', ')}`)
  if (siteMissing.length) fail(`website files missing: ${siteMissing.join(', ')}`)
  const qrOk = await page.getByRole('img', { name: /QR code/ }).evaluate((img) => img.complete && img.naturalWidth > 0)
  if (!qrOk) fail('the QR code did not load')
  await browser.close()
  // On a phone, a vertical swipe over a 3D scene scrolls the page (only sideways drags would turn it).
  const phoneBrowser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const phone = await phoneBrowser.newPage({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true })
  await phone.goto(`${base}/eduventure-team/`)
  // Phones show the hero as a still picture (light on low-end phones); the quiz monster is still 3D.
  if (!(await phone.locator('[data-testid="hero-scene"] img').isVisible())) fail('a phone does not get the still hero picture')
  // CI machines often have no WebGL: then the stills show (correct) and there is no canvas to check.
  const hasGL = await phone.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl')))
  await phone.evaluate(() => document.getElementById('try')?.scrollIntoView())
  // Software 3D (this check, and GitHub's machines) takes about 30 s to set up a first scene; devices with a GPU don't.
  if (hasGL) await phone.locator('canvas').first().waitFor({ timeout: 90_000 }).catch(() => fail('the 3D quiz monster did not load'))
  else console.log('no WebGL here: 3D scenes show their still pictures; swipe check skipped')
  const touch = await phone.evaluate(() => [...document.querySelectorAll('canvas')].map((c) => getComputedStyle(c).touchAction))
  if (touch.some((t) => !t.includes('pan-y'))) fail(`a vertical swipe over a 3D scene does not scroll the page (touch-action: ${touch.join(', ')})`)
  // The phone menu opens and its links work.
  await phone.evaluate(() => window.scrollTo(0, 0))
  await phone.getByRole('button', { name: 'Open the menu' }).click()
  await phone.locator('#site-menu').getByRole('link', { name: 'Worlds' }).click()
  if (await phone.locator('#site-menu').isVisible()) fail('the phone menu did not close after choosing a section')
  await phoneBrowser.close()

  ;({ browser, page } = await open())
  // No sideways scrolling from the narrowest phones to a wide laptop, in either language (stills, not 3D: layout only).
  for (const width of [320, 360, 768, 1024, 1440]) for (const lang of ['en', 'ms']) {
    const tab = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' })
    await tab.goto(`${base}/eduventure-team/`)
    await tab.evaluate((l) => localStorage.setItem('eduventure.site.lang', l), lang)
    await tab.reload()
    await tab.evaluate(() => document.fonts.ready)
    const wide = await tab.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth
        ? [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 4).map((e) => `${e.tagName}(${(e.textContent ?? '').trim().slice(0, 20)}) ${Math.round(e.getBoundingClientRect().right)}px`)
        : [])
    if (wide.length) fail(`the website scrolls sideways at ${width}px (${lang}): ${wide.join('; ')}`)
    await tab.close()
  }
  // The presentation: all ten slides open from the keyboard, with every picture, and the certificate check runs.
  const slides = await browser.newPage({ reducedMotion: 'reduce' }) // stills, not 3D
  slides.on('pageerror', (e) => errors.push(`slides: ${e.message}`))
  slides.on('console', (m) => /Content Security Policy/i.test(m.text()) && errors.push(`slides: ${m.text()}`))
  slides.on('response', (r) => r.status() >= 400 && r.url().startsWith(base) && errors.push(`slides: ${r.status()} ${r.url()}`))
  await slides.goto(`${base}/eduventure-team/slides/`)
  await slides.getByRole('button', { name: 'Start the quest' }).waitFor({ timeout: 30_000 })
  const titles = []
  for (let i = 0; i < 9; i++) {
    await slides.keyboard.press('ArrowRight')
    titles.push(await slides.locator('main h1').textContent())
    await slides.waitForFunction(() => [...document.images].filter((x) => x.offsetParent).every((x) => x.complete && x.naturalWidth), null, { timeout: 10_000 }).catch(() => fail(`slide ${i + 1} has a picture that did not load`))
    if (i === 4) {
      await slides.getByText('Genuine: the signature fits').waitFor({ timeout: 10_000 }).catch(() => fail('the certificate on the security slide was not genuine'))
      await slides.getByLabel('Name on the certificate').fill('Someone Else')
      await slides.getByText('Fake! The signature does not fit').waitFor({ timeout: 10_000 }).catch(() => fail('the forged certificate was not caught'))
      await slides.getByRole('button', { name: 'XSS' }).click() // leave the name box, so the arrow key turns the page
    }
  }
  if (new Set(titles).size !== 9 || titles[8] !== 'Quest complete!') fail(`the slides opened as: ${titles.join(' | ')}`)
  await slides.close()
  // Headless Chromium can hang on its next page after these tabs, so the game gets a fresh browser too.
  await browser.close()
  ;({ browser, page } = await open())
  await page.goto(`${base}/eduventure-team/play/explore`)
  await page.getByRole('heading').first().waitFor({ timeout: 30_000 })
  if (!page.url().endsWith('/eduventure-team/play/explore')) fail(`deep link moved to ${page.url()}`)
  if (!(await page.getByText(/Greenhaven/i).first().isVisible())) fail('deep link to Explore did not show the islands')

  // Links in emails and to parents open cold on a deep path, with a query and (Supabase) tokens in the hash.
  await page.goto(`${base}/eduventure-team/play/parent?code=TEST-CODE#access_token=x`)
  await page.waitForTimeout(4000)
  if (!page.url().endsWith('/eduventure-team/play/parent?code=TEST-CODE#access_token=x')) fail(`parent link moved to ${page.url()}`)

  await page.goto(`${base}/eduventure-team/elsewhere`, { timeout: 90_000 }) // lands on the 3D website: slow in software 3D
  await page.waitForURL(/\/eduventure-team\/$/, { timeout: 15_000 }).catch(() => fail(`a path outside the game went to ${page.url()}`))

  await page.goto(`${base}/eduventure-team/play/no-such-page`)
  await page.getByText(/leads nowhere/i).first().waitFor({ timeout: 30_000 }).catch(() => fail('unknown path did not show the game’s Not Found page'))

  // The live address has a folder in front of every page. The music and the "turn your phone" screen must see past it.
  const upright = await browser.newPage({ viewport: { width: 360, height: 740 }, screen: { width: 360, height: 740 }, hasTouch: true, isMobile: true })
  for (const [path, turn] of [['explore', true], ['parent', false], ['login', false]]) {
    await upright.goto(`${base}/eduventure-team/play/${path}`)
    await upright.getByRole('heading').first().waitFor({ timeout: 30_000 })
    await upright.waitForTimeout(1000)
    if ((await upright.getByText(/Turn your phone/i).first().isVisible()) !== turn) fail(`an upright phone ${turn ? 'was not' : 'was'} asked to turn on /${path}`)
  }
  await upright.close()
  const tunes = new Set()
  page.on('request', (r) => r.url().includes('/music-') && tunes.add(r.url().split('/music-')[1]))
  await page.evaluate(() => localStorage.setItem('eduventure-team.audio', JSON.stringify({ muted: false })))

  await page.goto(`${base}/eduventure-team/play/`)
  // The loading screen (art from /assets/) reaches 100%; "Tap to start" hands over to the welcome page.
  await page.getByRole('button', { name: /Tap to start/ }).click({ timeout: 60_000 }).catch(() => fail('the loading screen never finished'))
  await page.getByRole('button', { name: /Start Your Adventure/ }).waitFor({ timeout: 60_000 }).catch(() => fail(`the game did not start (at ${page.url()})`))
  if (!page.url().includes('/eduventure-team/play/welcome')) fail(`the game started at ${page.url()}`)
  await page.waitForTimeout(3000)
  if ([...tunes].join() !== 'title.mp3') fail(`the welcome page played ${[...tunes].join(', ') || 'no music'}, not its own tune`)
  if (missing.length) fail(`assets missing: ${missing.join(', ')}`)
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`)
} finally {
  await browser.close()
  server.close()
}
if (!process.exitCode) console.log('pages ok')
