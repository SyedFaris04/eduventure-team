// Takes the website's 1200 × 630 sharing image from the running site (npm run dev:site first).
// Run: node scripts/site-images.mjs   (the site's other pictures come from scripts/story-stills.mjs)
import { chromium } from 'playwright'

const SITE = process.env.SITE_URL ?? 'http://localhost:5175/eduventure-team/'
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] })

// The sharing image: the hero in a wider window drawn at 0.78 pixels per CSS pixel, so it is 1200 × 630 with the buttons.
const og = await browser.newPage({ viewport: { width: 1538, height: 808 }, deviceScaleFactor: 0.78 })
await og.goto(`${SITE}?still`, { waitUntil: 'load' })
await og.locator('[data-testid="hero-scene"] canvas').waitFor({ timeout: 60_000 })
await og.waitForTimeout(8000)
await og.screenshot({ path: 'site/public/og-image.jpg', type: 'jpeg', quality: 82, timeout: 120_000 })
await browser.close()
console.log('wrote site/public/og-image.jpg')
