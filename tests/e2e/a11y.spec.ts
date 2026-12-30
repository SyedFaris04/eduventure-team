import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { enterWorld, newPlayer } from './helpers'

// Accessibility (brief, part 17; decision #70): every main page has no serious or critical axe violations
// (WCAG 2.1 A and AA rules). The 3D canvas itself is not checked: everything a player needs is in the HTML around it.
async function audit(page: Page, name: string) {
  await page.waitForTimeout(800)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('canvas').analyze()
  const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  const report = bad.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
  expect.soft(report, `${name}: accessibility problems`).toEqual([])
}

test('signed-out pages have no serious accessibility problems', async ({ page }) => {
  for (const path of ['/welcome', '/login', '/signup', '/explore', '/privacy']) {
    await page.goto(path)
    await audit(page, path)
  }
})

test('the main signed-in pages have no serious accessibility problems', async ({ page }) => {
  test.setTimeout(240_000)
  await newPlayer(page)
  for (const path of ['/home', '/library', '/learning', '/journal', '/friends', '/arena', '/cyber', '/shop', '/pet', '/pet/skins', '/settings/academic']) {
    await page.goto(path)
    await audit(page, path)
  }
  await page.goto('/home')
  await enterWorld(page)
  await audit(page, '/world (HUD and controls)')
})
