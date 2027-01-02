import { test, type Browser, type BrowserContext } from '@playwright/test'
import { loadEnv } from 'vite'

type Rpc = Record<string, (user: string, args: Record<string, unknown>) => unknown>

// Just enough of a finished player for the pages to open.
const rows: Record<string, unknown> = {
  profiles: { birth_year: 2000, is_guest: false, display_name: null },
  academic_profiles: { level_id: 'secondary', country_code: 'MY', curriculum_id: null, grade_id: null, language: 'en', subject_ids: [], goals: [], difficulty: 'normal' },
  characters: { name: 'Hero', appearance: {} },
}

/**
 * For tests with several players: real pages against the real API code on an empty in-memory D1. Only the sign-in and what
 * Supabase keeps (`rpc`, by function name) are made up. See chat.spec.ts.
 */
export function standIn(rpc: Rpc, setUp?: (state: { admins: Set<string>; born: Map<string, number> }) => void) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let api: any
  const errors: string[] = []
  const open: BrowserContext[] = []

  test.beforeAll(async () => {
    const setup: string = '../../server/api/test/setup'
    api = await (await import(setup)).startApi()
    api.env.ALLOWED_ORIGINS = 'http://localhost:5273'
    api.state.rpc = rpc
    setUp?.(api.state)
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

  return {
    signedIn,
    /** Errors of every page opened so far. */
    errors,
    /** What is really stored in D1. */
    stored: async (sql: string) => (await api.env.DB.prepare(sql).all()).results as Record<string, unknown>[],
  }
}
