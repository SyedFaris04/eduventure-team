import { expect, test, type Browser, type BrowserContext } from '@playwright/test'
import { loadEnv } from 'vite'

// Friend chat between two browsers, and the admin who reads a reported message: real pages against the real API code on an
// empty in-memory D1. Only the sign-in and the friendship, which Supabase keeps, are made up (see control.spec.ts).
type Rpc = Record<string, (user: string, args: Record<string, unknown>) => unknown>
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let api: any
const ids: Record<string, string> = { amir: '00000000-0000-4000-8000-00000000000a', aina: '00000000-0000-4000-8000-00000000000b' }
const names: Record<string, string> = { amir: 'Amir', aina: 'Aina' }
// Just enough of a finished player for the pages to open.
const rows: Record<string, unknown> = {
  profiles: { birth_year: 2000, is_guest: false, display_name: null },
  academic_profiles: { level_id: 'secondary', country_code: 'MY', curriculum_id: null, grade_id: null, language: 'en', subject_ids: [], goals: [], difficulty: 'normal' },
  characters: { name: 'Hero', appearance: {} },
}
const reports: unknown[] = []
const errors: string[] = []
const open: BrowserContext[] = []

test.beforeAll(async () => {
  const setup: string = '../../server/api/test/setup'
  api = await (await import(setup)).startApi()
  api.env.ALLOWED_ORIGINS = 'http://localhost:5273'
  api.state.admins.add('boss')
  const rpc: Rpc = {
    my_room_card: (u) => ({ public_id: ids[u] }),
    my_friends: (u) => ({
      rights: { can_friend: true, can_chat: true, can_type: true, reason: null }, code: 'K7QW2M', incoming: [], outgoing: [],
      friends: Object.keys(ids).filter((o) => u in ids && o !== u).map((o) => ({ public_id: ids[o], name: names[o], level: 3, online: true, chat: 'typed', unread: 0 })),
    }),
    friend_chat: () => [],
    text_ok: (_u, { p_text }) => (/\d{7}/.test(String(p_text)) ? 'phone' : null),
    report_player: (_u, a) => {
      reports.push({ id: 1, reported_public_id: a.p_public_id, name: 'Amir', reason: a.p_reason, place: a.p_place, evidence: null, created_at: new Date().toISOString(), open_count: 1 })
      return null
    },
    open_reports: () => reports,
    my_roles: (u) => (u === 'boss' ? ['admin'] : []),
  }
  api.state.rpc = rpc
})
test.afterAll(async () => {
  // The pages first: they keep asking for new messages.
  await Promise.all(open.map((c) => c.close()))
  await api.stop()
})

async function signedIn(browser: Browser, who: string, size = { width: 1280, height: 800 }) {
  const context = await browser.newContext({ baseURL: 'http://localhost:5273', viewport: size })
  open.push(context)
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(`${who}: ${e.message}`))
  const now = new Date().toISOString()
  const user = { id: who, aud: 'authenticated', role: 'authenticated', email: `${who}@example.com`, app_metadata: {}, user_metadata: {}, created_at: now, last_sign_in_at: now, is_anonymous: false }
  const session = { access_token: await api.token(who), refresh_token: 'none', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user }
  await page.route('**/*.supabase.co/**', (r) => {
    const url = r.request().url()
    const fn = /\/rpc\/(\w+)/.exec(url)?.[1] ?? ''
    const table = /\/rest\/v1\/(\w+)/.exec(url)?.[1] ?? ''
    const headers = { 'Access-Control-Allow-Origin': '*' }
    // Everything else the pages ask for is simply not there.
    if (fn && !(fn in api.state.rpc)) return r.fulfill({ status: 404, json: { message: 'not in this test' }, headers })
    return r.fulfill({ json: fn ? api.state.rpc[fn](who, r.request().postDataJSON() ?? {}) : url.includes('/auth/') ? user : (rows[table] ?? []), headers })
  })
  await page.route('http://localhost:8790/**', async (r) => {
    const q = r.request()
    const url = new URL(q.url())
    const res = await api.call(q.method(), url.pathname + url.search, q.headers().authorization?.slice(7), q.postData() ?? undefined, { Origin: 'http://localhost:5273' })
    await r.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: res.data === null ? '' : JSON.stringify(res.data) })
  })
  const project = new URL(loadEnv('development', process.cwd()).VITE_SUPABASE_URL).hostname.split('.')[0]
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [`sb-${project}-auth-token`, JSON.stringify(session)])
  return page
}

test('two friends chat in two browsers; a reported message goes to the admin', async ({ browser }) => {
  const amir = await signedIn(browser, 'amir')
  await amir.goto('/friends')
  await amir.getByRole('button', { name: 'Chat with Aina' }).click()
  await expect(amir.getByText('No messages yet. Say hello!')).toBeVisible()
  const type = amir.getByLabel('Type a message')
  await type.fill('call me 0123456789')
  await type.press('Enter')
  await expect(amir.getByRole('alert')).toContainText('no phone numbers')
  await type.fill('Shall we do Phish Detective?')
  await type.press('Enter')
  await expect(amir.getByText('Shall we do Phish Detective?')).toBeVisible()
  await expect(type).toHaveValue('')
  await amir.getByRole('button', { name: 'Want to duel?' }).click()

  const aina = await signedIn(browser, 'aina', { width: 740, height: 360 })
  await aina.goto('/friends')
  await expect(aina.getByText('2 new')).toBeVisible()
  await aina.getByRole('button', { name: 'Chat with Amir' }).click()
  await expect(aina.getByText('Shall we do Phish Detective?')).toBeVisible()
  await aina.getByLabel('Type a message').fill('Yes, now!')
  await aina.getByRole('button', { name: 'Send' }).click()
  // The first browser asks again every few seconds.
  await expect(amir.getByText('Yes, now!')).toBeVisible()
  if (process.env.CYBER_SHOTS) for (const [n, p] of [['amir', amir], ['aina', aina]] as const) await p.screenshot({ path: `${process.env.CYBER_SHOTS}/chat-${n}.png` })

  await aina.getByRole('button', { name: 'Report this message' }).first().click()
  await aina.getByRole('button', { name: 'Yes, report it' }).click()
  await expect(aina.getByText('Reported. Thank you for keeping the game friendly.')).toBeVisible()
  await expect(aina.getByText('Shall we do Phish Detective?')).toBeHidden()

  const stored = (await api.env.DB.prepare('select * from chat_messages').all()).results
  expect(stored).toHaveLength(3)
  expect(JSON.stringify(stored)).not.toMatch(/Phish|Yes, now/)

  const boss = await signedIn(browser, 'boss')
  await boss.goto('/admin')
  await expect(boss.getByRole('region', { name: 'Player reports' }).getByText('Shall we do Phish Detective?')).toBeVisible()
  expect(errors).toEqual([])
})
