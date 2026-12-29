// Takes the stills of the storybook scene (src/world3d/art/StoryScene.tsx) that the menus, Cyber HQ and the website use,
// and the island pictures of the Explore page.
// Run `npm run dev` first, then: node scripts/story-stills.mjs   (needs a computer with a graphics card for good quality)
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const DEV = process.env.DEV_URL ?? 'http://localhost:5173'
const SHOTS = [
  ['public/assets/scene/day.webp', 'story&empty', 1600, 900, 0.82],
  ['public/assets/scene/evening.webp', 'story=evening&empty', 1600, 900, 0.8],
  ['public/assets/scene/friends.webp', 'story&shift=3.6', 1600, 900, 0.84],
  ['site/public/hero-friends.webp', 'story', 1600, 1000, 0.86],
]
// The Explore page's islands, photographed in the real world.
const ISLANDS = { greenhaven: '24,31', science_island: '24,50', mathematics_mountains: '24,48', technology_city: '24,24', language_kingdom: '24,48' }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist'] })
for (const [file, query, width, height, quality] of SHOTS) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  await page.goto(`${DEV}/dev/hero?${query}`)
  await page.locator('canvas').waitFor({ timeout: 90_000 })
  await page.waitForTimeout(6000)
  const data = await page.evaluate(
    async ([w, h, q]) => {
      const bmp = await createImageBitmap(document.querySelector('canvas'))
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
      c.getContext('2d').drawImage(bmp, 0, 0, w, h)
      return c.toDataURL('image/webp', q)
    },
    [width, height, quality],
  )
  mkdirSync(file.split('/').slice(0, -1).join('/'), { recursive: true })
  const bytes = Buffer.from(data.split(',')[1], 'base64')
  writeFileSync(file, bytes)
  console.log(file, Math.round(bytes.length / 1024), 'KB')
  await page.close()
}
const page = await browser.newPage({ viewport: { width: 768, height: 384 }, deviceScaleFactor: 1.5 })
await page.addInitScript(() => localStorage.setItem('eduventure-team.camera', JSON.stringify({ tilt: 33, distance: 20, fov: 36, yaw: 0 })))
mkdirSync('public/assets/regions', { recursive: true })
for (const [id, at] of Object.entries(ISLANDS)) {
  await page.goto(`${DEV}/dev/world?weather=clear&place=${id}&at=${at}`)
  await page.locator('canvas').first().waitFor({ timeout: 90_000 })
  await page.waitForTimeout(7000)
  const png = (await page.screenshot({ type: 'png' })).toString('base64')
  const data = await page.evaluate(async (b) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob())
    const c = Object.assign(document.createElement('canvas'), { width: 768, height: 384 })
    c.getContext('2d').drawImage(img, 0, 0, 768, 384)
    return c.toDataURL('image/webp', 0.8)
  }, png)
  writeFileSync(`public/assets/regions/${id}.webp`, Buffer.from(data.split(',')[1], 'base64'))
  console.log(id)
}
await browser.close()
