// Takes the stills of the storybook scene (src/world3d/art/StoryScene.tsx) that the menus, Cyber HQ and the website use,
// and the island pictures of the Explore page.
// Run `npm run dev` first, then: node scripts/story-stills.mjs   (needs a computer with a graphics card for good quality)
// `node scripts/story-stills.mjs arena` takes only the arena's two.
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const DEV = process.env.DEV_URL ?? 'http://localhost:5173'
const SHOTS = [
  ['public/assets/scene/day.webp', 'story&empty', 1600, 900, 0.82],
  ['public/assets/scene/evening.webp', 'story=evening&empty', 1600, 900, 0.8],
  ['public/assets/scene/friends.webp', 'story&shift=3.6', 1600, 900, 0.84],
  ['site/public/hero-friends.webp', 'story', 1600, 1100, 0.84],
  ['site/public/hero-wide.webp', 'story&shift=3.6', 1600, 900, 0.84],
  ['site/public/hero-evening.webp', 'story=evening&empty', 1600, 700, 0.78],
  ['public/assets/scene/arena.webp', 'arena?cut=intro&at=0', 1600, 900, 0.8],
  ['site/public/arena.webp', 'arena?cut=ko&at=2380&pet=naga&pet2=beruang', 1200, 675, 0.84],
].filter(([file]) => !process.argv[2] || file.includes(process.argv[2]))
// Single characters on a clear background: [file, models, zoom, width, height, columns apart, turn].
const PORTRAITS = [
  ['sproutling', 'sproutling', 300, 420, 420, 1, 0.3], ['pet-egg', 'pet-egg', 330, 420, 420, 1, 0.2], ['pet-baby', 'pet-baby', 290, 420, 420, 1, 0.45], ['pet-young', 'pet-young', 290, 420, 420, 1, 0.45], ['pet-adult', 'pet-adult', 290, 420, 420, 1, 0.45],
  ['slime-celebrating', 'slime-celebrating', 420, 480, 480, 1, 0.3], ['cat', 'cat', 330, 512, 512, 1, 0.4], ['pets', 'kancil,beruang,naga', 230, 960, 540, 1.15, 0.35],
]
// The Explore page's islands, photographed in the real world.
const ISLANDS = { greenhaven: '24,31', science_island: '24,50', mathematics_mountains: '24,48', technology_city: '24,24', language_kingdom: '24,48' }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist'] })
for (const [file, query, width, height, quality] of SHOTS) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  await page.goto(`${DEV}/dev/${query.startsWith('arena') ? query : `hero?${query}`}`)
  await page.locator('canvas').waitFor({ timeout: 90_000 })
  await page.waitForTimeout(6000)
  const png = (await page.screenshot({ type: 'png' })).toString('base64')
  const data = await page.evaluate(
    async ([b, q]) => {
      const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob())
      const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height })
      c.getContext('2d').drawImage(img, 0, 0)
      return c.toDataURL('image/webp', q)
    },
    [png, quality],
  )
  mkdirSync(file.split('/').slice(0, -1).join('/'), { recursive: true })
  const bytes = Buffer.from(data.split(',')[1], 'base64')
  writeFileSync(file, bytes)
  console.log(file, Math.round(bytes.length / 1024), 'KB')
  await page.close()
}
if (process.argv[2]) process.exit()
mkdirSync('site/public/stills', { recursive: true })
for (const [file, models, zoom, width, height, step, turn] of PORTRAITS) {
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  await p.goto(`${DEV}/dev/hero?kit=creature&clear&only=${models}&zoom=${zoom}&cols=${models.split(',').length}&step=${step}&turn=${turn}`)
  await p.addStyleTag({ content: 'html, body { background: transparent !important; }' })
  await p.locator('canvas').waitFor({ timeout: 90_000 })
  await p.waitForTimeout(2500)
  const png = (await p.screenshot({ type: 'png', omitBackground: true })).toString('base64')
  const data = await p.evaluate(async (b) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob())
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height })
    c.getContext('2d').drawImage(img, 0, 0)
    return c.toDataURL('image/webp', 0.88)
  }, png)
  writeFileSync(`site/public/stills/${file}.webp`, Buffer.from(data.split(',')[1], 'base64'))
  console.log('still', file)
  await p.close()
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
