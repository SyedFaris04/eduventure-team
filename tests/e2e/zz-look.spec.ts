import { test } from '@playwright/test'
import { newPlayer } from './helpers'
const S = process.env.S!
test('look', async ({ browser }) => {
  test.setTimeout(200_000)
  const c = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const p = await c.newPage()
  await newPlayer(p, { year: '2000', name: 'Aina Siber' })
  for (const n of ['shop', 'pet', 'journal', 'learning', 'library', 'friends', 'arena', 'explore', 'parent', 'privacy', 'settings/academic', 'dev/world?weather=clear&festival=school_holiday']) {
    await p.goto('/' + n); await p.waitForTimeout(n.startsWith('dev') ? 7000 : 2200); await p.screenshot({ path: `${S}/m-${n.replace(/\W.*/, '')}.png` })
  }
})
