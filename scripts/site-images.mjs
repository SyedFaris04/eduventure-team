// Takes the website's two generated pictures from the running site (npm run dev:site first): the still of the hero
// scene (shown without WebGL or with reduced motion) and the 1200 × 630 sharing image. Run: node scripts/site-images.mjs
import { chromium } from 'playwright'

const SITE = process.env.SITE_URL ?? 'http://localhost:5175/eduventure-team/'
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] })

// ?still draws the scene without movement; the picture keeps the night sky behind it.
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
await page.goto(`${SITE}?still`, { waitUntil: 'load' })
await page.locator('[data-testid="hero-scene"] canvas').waitFor({ timeout: 60_000 })
await page.waitForTimeout(8000)
// The badges and the mascot float over the scene on the page, so the still leaves them out.
const hide = await page.addStyleTag({ content: '[data-overlay]{visibility:hidden}' })
await page.locator('[data-testid="hero-scene"]').screenshot({ path: 'site/public/hero-night.jpg', type: 'jpeg', quality: 80 })

// The sharing image: the hero in a wider window drawn at 0.78 pixels per CSS pixel, so it is 1200 × 630 with the buttons.
const og = await browser.newPage({ viewport: { width: 1538, height: 808 }, deviceScaleFactor: 0.78 })
await og.goto(`${SITE}?still`, { waitUntil: 'load' })
await og.locator('[data-testid="hero-scene"] canvas').waitFor({ timeout: 60_000 })
await og.waitForTimeout(8000)
await og.screenshot({ path: 'site/public/og-image.jpg', type: 'jpeg', quality: 82, timeout: 120_000 })
await browser.close()
console.log('wrote site/public/hero-night.jpg and site/public/og-image.jpg')
