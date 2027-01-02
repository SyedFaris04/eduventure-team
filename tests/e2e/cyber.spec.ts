import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import type { PublicItem } from '../../server/api/src/game/types'
import { SOLUTIONS } from '../../server/api/test/solve'
import { newPlayer } from './helpers'

// Cyber HQ from start to finish against the real Worker: four missions, the signed certificate, scam reports, devices.
const PHONE = { width: 740, height: 360 }
const DESKTOP = { width: 1280, height: 800 }
const shots = process.env.CYBER_SHOTS

async function audit(page: Page, name: string) {
  await page.waitForTimeout(600)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect.soft(bad.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`), `${name}: accessibility`).toEqual([])
}

/** On a phone held sideways nothing scrolls or hangs over an edge, and the text isn't shrunk away. */
async function fitsPhone(page: Page, name: string) {
  await page.setViewportSize(PHONE)
  await page.waitForTimeout(500)
  const m = await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>('[style*="scale("]')
    return { h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth, scale: el ? Number(/scale\(([\d.]+)/.exec(el.style.transform)?.[1] ?? 1) : 1 }
  })
  expect.soft(m.h, `${name}: scrolls down`).toBeLessThanOrEqual(PHONE.height)
  expect.soft(m.w, `${name}: scrolls sideways`).toBeLessThanOrEqual(PHONE.width)
  expect.soft(m.scale, `${name}: shrunk too far`).toBeGreaterThan(0.62)
  if (shots) await page.screenshot({ path: `${shots}/${name}-phone.png` })
  await page.setViewportSize(DESKTOP)
  await page.waitForTimeout(200)
  if (shots) await page.screenshot({ path: `${shots}/${name}.png` })
}

async function answer(page: Page, item: PublicItem) {
  const a = SOLUTIONS.get(item.id) as never as Record<string, never>
  const main = page.getByRole('main')
  const press = (name: string | RegExp) => main.getByRole('button', { name }).click()
  const exact = (name: string) => main.getByRole('button', { name, exact: true }).click()
  switch (item.kind) {
    case 'email': {
      const { phish, clues } = a as unknown as { phish: boolean; clues: string[] }
      for (const c of clues) await press(c === 'from' ? new RegExp(item.payload.from.address.replaceAll('.', '\\.')) : item.payload.parts.find((p) => p.id === c)!.text)
      return exact(phish ? 'Report phishing' : "It's safe")
    }
    case 'password':
      for (const t of a.tiles as string[]) await exact(item.payload.tiles.find((x) => x.id === t)!.text)
      return exact('Forge password')
    case 'pick':
      for (const o of a.picked as string[]) await exact(item.payload.options.find((x) => x.id === o)!.text)
      return exact('Lock in answer')
    case 'order': {
      const now = item.payload.steps.map((s) => s.id)
      const want = a.order as string[]
      for (let i = 0; i < want.length; i++)
        for (let j = now.indexOf(want[i]); j > i; j--) {
          await exact(`Move up: ${item.payload.steps.find((s) => s.id === want[i])!.text}`)
          ;[now[j - 1], now[j]] = [now[j], now[j - 1]]
        }
      return exact('Lock in answer')
    }
    case 'rsa':
      await exact(String(a.value))
      return exact('Turn the key')
    case 'network':
      for (const id of a.moves as string[]) await press(new RegExp(`^${item.payload.nodes.find((n) => n.id === id)!.label}:`))
      return exact('Confirm plan')
  }
}

test('a player passes all four missions, earns a signed certificate and reports a scam', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(e.message))
  await newPlayer(page, { year: '2004', name: 'Aina Siber' })
  await page.getByRole('link', { name: 'Cyber HQ' }).click()
  await expect(page.getByRole('link', { name: /Phishing Inbox/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Claim certificate' })).toBeDisabled()
  await fitsPhone(page, 'hq')
  await audit(page, 'hq')

  const seen = new Set<string>()
  for (const id of ['phishing', 'login', 'rsa', 'incident']) {
    const started = page.waitForResponse((r) => r.url().endsWith(`/missions/${id}/attempts`) && r.request().method() === 'POST')
    await page.locator(`a[href$="/cyber/${id}"]`).click()
    const { items } = (await (await started).json()) as { items: PublicItem[] }
    expect(JSON.stringify(items), 'the answers stay on the server').not.toMatch(/answerKey|explanation/)
    for (const item of items) {
      await expect(page.getByText(item.kind === 'email' ? item.payload.subject : item.payload.prompt)).toBeVisible()
      if (!seen.has(item.kind)) await fitsPhone(page, `play-${item.kind}`)
      await answer(page, item)
      await expect(page.getByText(/Well spotted!/)).toBeVisible()
      if (!seen.has(item.kind)) {
        await fitsPhone(page, `result-${item.kind}`)
        await audit(page, `result-${item.kind}`)
        seen.add(item.kind)
      }
      await page.getByRole('button', { name: /^(Next|See result)$/ }).click()
    }
    await expect(page.getByText('Mission passed!')).toBeVisible()
    if (id === 'phishing') await fitsPhone(page, 'finish')
    await page.getByRole('main').getByRole('link', { name: 'Cyber HQ' }).click()
  }

  await page.getByRole('button', { name: 'Claim certificate' }).click()
  await page.getByRole('link', { name: 'View certificate' }).click()
  await expect(page.getByText('Genuine certificate')).toBeVisible()
  await fitsPhone(page, 'certificate')
  await audit(page, 'certificate')
  await page.getByLabel(/Try to forge it/).fill('Somebody Else')
  await expect(page.getByText(/^Fake!/)).toBeVisible()
  await page.getByRole('button', { name: 'Put the real name back' }).click()
  await expect(page.getByText('Genuine certificate')).toBeVisible()

  await page.goto('/cyber')
  await page.getByRole('tab', { name: 'Report a scam' }).click()
  await page.getByLabel('Short title').fill('Fake prize message')
  await page.getByLabel('What happened?').fill('<img src=x onerror=alert(1)> asked me for my PIN')
  const posted = page.waitForRequest((r) => r.url().endsWith('/reports') && r.method() === 'POST')
  await page.getByRole('button', { name: 'Encrypt and send' }).click()
  expect((await posted).postData(), 'the words leave the browser encrypted').not.toMatch(/prize|PIN|onerror/)
  await expect(page.getByText('<img src=x onerror=alert(1)> asked me for my PIN')).toBeVisible() // shown as text, never run
  await fitsPhone(page, 'reports')
  await audit(page, 'reports')
  await page.getByRole('button', { name: 'Edit: Fake prize message' }).click()
  await page.getByLabel('Short title').fill('Fake lottery message')
  await page.getByRole('button', { name: 'Encrypt and save' }).click()
  await page.getByRole('button', { name: 'Delete: Fake lottery message' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByText("You haven't reported anything yet.")).toBeVisible()

  await page.getByRole('tab', { name: 'My devices' }).click()
  await expect(page.getByText('this device')).toBeVisible()
  await fitsPhone(page, 'devices')
  await audit(page, 'devices')

  // Feedback goes to the same server, sealed the same way.
  await page.goto('/home')
  await page.getByRole('button', { name: 'Send feedback' }).click()
  const form = page.getByRole('dialog', { name: 'Send feedback' })
  await form.getByRole('button', { name: /I have an idea/ }).click()
  await form.getByRole('button', { name: 'Rating 4 of 5' }).click()
  await form.getByRole('textbox').fill('call me on 012-345 6789')
  await form.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(form.getByRole('alert')).toContainText('remove phone numbers')
  await form.getByRole('textbox').fill('More lantern quests please')
  const told = page.waitForRequest((r) => r.url().endsWith('/feedback') && r.method() === 'POST')
  await form.getByRole('button', { name: 'Send', exact: true }).click()
  expect((await told).postData(), 'the words leave the browser encrypted').not.toMatch(/lantern|quests/)
  await expect(form.getByText(/Thank you/)).toBeVisible()

  await page.goto('/cyber/control')
  await expect(page.getByText('Admins only.')).toBeVisible()
  await page.goto('/academy/python-basics')
  await expect(page).toHaveURL(/\/cyber$/)
  expect(problems).toEqual([])
})
