import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { loadEnv } from 'vite'
import { seal } from '../../server/api/src/game/sealing'

// The control room as an admin: real pages against the real API code on an empty in-memory D1. Only the sign-in is made
// up (a token signed by the test's own key), so no admin account and no live service is needed.
const shots = process.env.CYBER_SHOTS

// Typed loosely on purpose: the server's own types belong to its tsconfig.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let api: any
test.beforeAll(async () => {
  const setup: string = '../../server/api/test/setup'
  api = await (await import(setup)).startApi()
  api.env.ALLOWED_ORIGINS = 'http://localhost:5273'
  api.state.admins.add('boss')
})
test.afterAll(() => api.stop())

test('an admin adds, changes and deletes a mission, handles a report and sees it all in the log', async ({ page }) => {
  const box = (await api.call('GET', '/keys')).data.box
  await api.call('POST', '/reports', await api.token('kid'), { category: 'scam', sealed: await seal(box, { title: 'Fake parcel SMS', details: '<img src=x onerror=alert(1)>' }, 'kid') })
  api.state.born.set('kid', new Date().getFullYear() - 15)
  await api.call('POST', '/feedback', await api.token('kid'), { category: 'bug', rating: 2, preset: null, sealed: await seal(box, { text: 'The boat ride froze' }, 'kid'), screen: '/world', device: 'Windows 1280x720', version: 'test' })

  const user = { id: 'boss', aud: 'authenticated', role: 'authenticated', email: 'boss@example.com', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString(), last_sign_in_at: new Date().toISOString(), is_anonymous: false }
  const session = { access_token: await api.token('boss'), refresh_token: 'none', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user }
  await page.route('**/*.supabase.co/**', (r) => r.fulfill({ json: r.request().url().includes('/rpc/my_roles') ? ['admin'] : r.request().url().includes('/auth/') ? user : [], headers: { 'Access-Control-Allow-Origin': '*' } }))
  await page.route('http://localhost:8790/**', async (r) => {
    const q = r.request()
    const url = new URL(q.url())
    const res = await api.call(q.method(), url.pathname + url.search, q.headers().authorization?.slice(7), q.postData() ?? undefined, { Origin: 'http://localhost:5273' })
    await r.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: res.data === null ? '' : JSON.stringify(res.data) })
  })
  const project = new URL(loadEnv('development', process.cwd()).VITE_SUPABASE_URL).hostname.split('.')[0]
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [`sb-${project}-auth-token`, JSON.stringify(session)])

  await page.goto('/cyber/control')
  await page.getByLabel(/New mission id/).fill('wifi-trap')
  await page.getByRole('button', { name: 'Add mission' }).click()
  const mission = page.locator('details.cy-panel', { hasText: 'wifi-trap' })
  await mission.locator('summary').first().click()
  await mission.getByLabel('Title').fill('Wi-Fi Trap')
  await mission.getByRole('button', { name: 'Save', exact: true }).click()
  const mine = page.locator('details.cy-panel', { hasText: 'Wi-Fi Trap' })

  await mine.getByText('Add a question').click()
  await mine.getByLabel('Question').fill('A café offers free Wi-Fi. What is safest?')
  for (const [i, text] of ['Log in to my bank', 'Check with staff for the real network name', 'Share my password'].entries()) await mine.getByLabel(`Answer ${i + 1}`, { exact: true }).fill(text)
  await expect(mine.getByRole('button', { name: 'Add question' })).toBeDisabled() // no right answer yet
  await mine.getByLabel('Answer 2 is right').check()
  await mine.getByLabel('Why it is right').fill('A fake network can use any name.')
  if (shots) await mine.screenshot({ path: `${shots}/control-question.png` })
  await mine.getByRole('button', { name: 'Add question' }).click()
  await expect(mine.getByText('1. question: A café offers')).toBeVisible()
  await mine.getByRole('button', { name: 'Show to players' }).click()
  await expect(mine.getByText('1 item · live')).toBeVisible()
  // A player can now play what the admin wrote, and still never sees the answer.
  const played = (await api.call('POST', '/missions/wifi-trap/attempts', await api.token('kid'))).data
  expect(played.items[0].payload.prompt).toContain('free Wi-Fi')
  expect(JSON.stringify(played)).not.toContain('fake network')

  await mine.getByText('1. question: A café offers').click()
  await mine.getByLabel('Question').first().fill('Free Wi-Fi in a café: what is safest?')
  await mine.getByRole('button', { name: 'Save question' }).click()
  await expect(mine.getByText('1. question: Free Wi-Fi')).toBeVisible()
  await page.waitForTimeout(400)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect.soft(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes[0].target.join(' ')}`)).toEqual([])
  if (shots) await page.screenshot({ path: `${shots}/control-missions.png` })
  await mine.getByRole('button', { name: 'Delete', exact: true }).click()
  await mine.getByRole('button', { name: /Delete it, with/ }).click()
  await expect(mine).toHaveCount(0)

  await page.getByRole('button', { name: 'reports' }).click()
  await expect(page.getByText('<img src=x onerror=alert(1)>')).toBeVisible() // shown as words, not run
  await page.getByLabel('Status').selectOption('reviewing')
  if (shots) await page.screenshot({ path: `${shots}/control-reports.png` })
  await page.getByRole('button', { name: 'audit' }).click()
  for (const action of ['mission.create', 'item.create', 'item.update', 'mission.delete', 'report.reviewing']) await expect(page.getByRole('cell', { name: action, exact: true }).first()).toBeVisible()
  if (shots) await page.screenshot({ path: `${shots}/control-audit.png` })

  // Player feedback is on the same server; the admin reads it in /admin and marks it done.
  await page.goto('/admin')
  const inbox = page.getByRole('region', { name: 'Player feedback' })
  await expect(inbox.getByText('The boat ride froze')).toBeVisible()
  await expect(inbox.getByText(/teen · \/world/)).toBeVisible()
  if (shots) await page.screenshot({ path: `${shots}/admin-feedback.png` })
  await inbox.getByRole('button', { name: /Mark feedback \d+ done/ }).click()
  await expect(inbox.getByText('No new feedback.')).toBeVisible()
})

test('a screen whose file is gone shows a way back, not a blank page', async ({ page }) => {
  await page.route('**/PrivacyPage*', (r) => r.abort())
  await page.goto('/privacy')
  await expect(page.getByRole('heading', { name: 'Something broke' })).toBeVisible()
  await page.getByRole('button', { name: 'Back to the start' }).click()
  await expect(page).toHaveURL('/')
})
