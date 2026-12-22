import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// The website (decision #80): the accessibility scan on the whole page at laptop and phone sizes, in both languages.
// No sign-in. Run: npx playwright test --project site

/** Scrolls through the page so every section has faded in (and every lazy picture loaded) before checking. */
async function revealAll(page: Page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < h; y += 500) {
    await page.evaluate((v) => window.scrollTo(0, v), y)
    await page.waitForTimeout(120)
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(900)
}

for (const [size, viewport] of [['laptop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]] as const)
  for (const lang of ['en', 'ms'])
    test(`the website passes the accessibility scan (${size}, ${lang})`, async ({ page }) => {
      test.setTimeout(240_000)
      await page.setViewportSize(viewport)
      await page.goto('/eduventure-team/')
      await page.evaluate((l) => localStorage.setItem('eduventure-team.site.lang', l), lang)
      await page.reload()
      await revealAll(page)
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('canvas').analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([])
    })

test('every visible control can be reached with the keyboard, and focus shows', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/eduventure-team/')
  const seen = new Set<string>()
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
    const f = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement
      return { name: el.getAttribute('aria-label') ?? el.textContent?.trim() ?? '', outline: getComputedStyle(el).outlineStyle }
    })
    seen.add(f.name)
    expect(f.outline, `focus is visible on "${f.name}"`).not.toBe('none')
  }
  for (const name of ['EDUVENTURE', 'Features', 'Play now', 'Play for free', 'Download Android APK']) expect([...seen].some((s) => s.includes(name)), name).toBe(true)
})
