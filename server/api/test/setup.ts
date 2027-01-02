import { readdirSync, readFileSync } from 'node:fs'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { getPlatformProxy } from 'wrangler'
import { createApp } from '../src/app'
import type { Env } from '../src/http/context'

const SUPABASE_URL = 'https://team.supabase.example'
const root = new URL('../', import.meta.url)

async function rsaJwk(name: string, use: KeyUsage[]) {
  const pair = (await crypto.subtle.generateKey({ name, modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, use)) as CryptoKeyPair
  const { kty, n, e, d, p, q, dp, dq, qi } = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey
  return JSON.stringify({ kty, n, e, d, p, q, dp, dq, qi })
}

/** The whole API on an empty, in-memory D1 with the real migrations and missions, and its own signing keys. */
export async function startApi() {
  const proxy = await getPlatformProxy<Env>({ configPath: new URL('wrangler.toml', root).pathname.replace(/^\/([A-Z]:)/i, '$1'), persist: false })
  const run = async (sql: string) => void (await proxy.env.DB.prepare(sql).run())
  for (const f of readdirSync(new URL('migrations/', root)).filter((f) => f.endsWith('.sql')).sort())
    for (const s of readFileSync(new URL(`migrations/${f}`, root), 'utf8').split('--> statement-breakpoint')) await run(s)
  for (const s of readFileSync(new URL('seed.sql', root), 'utf8').split('\n')) if (s.startsWith('insert')) await run(s)

  const tokens = await generateKeyPair('ES256', { extractable: true })
  const strangers = await generateKeyPair('ES256')
  const [sign, box] = await Promise.all([rsaJwk('RSA-PSS', ['sign', 'verify']), rsaJwk('RSA-OAEP', ['wrapKey', 'unwrapKey'])])
  const state = { now: Date.now(), admins: new Set<string>(), moderators: new Set<string>(), born: new Map<string, number>(), rpc: {} as Record<string, (user: string, args: Record<string, unknown>) => unknown>, limit: Infinity, used: 0 }
  const limiter = { limit: async () => ({ success: ++state.used <= state.limit }) }
  const env = { ...proxy.env, LIMIT_ALL: limiter, LIMIT_WRITE: limiter, SUPABASE_URL, ALLOWED_ORIGINS: 'https://game.example', SUPABASE_PUBLISHABLE_KEY: 'public', RSA_SIGN_PRIVATE_JWK: sign, RSA_BOX_PRIVATE_JWK: box } as unknown as Env

  const userOf = (t: string) => JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub as string
  const app = createApp({
    tokenKeys: () => async () => tokens.publicKey,
    gameRpc: async (_e, token, name, args) => {
      if (name in state.rpc) return state.rpc[name](userOf(token), args ?? {})
      return name === 'my_roles' ? [...(state.admins.has(userOf(token)) ? ['admin'] : []), ...(state.moderators.has(userOf(token)) ? ['moderator'] : [])] : { name: 'Aina' }
    },
    birthYear: async (_e, p) => state.born.get(p.id) ?? null,
    now: () => state.now,
  })

  type TokenOpts = { session?: string; guest?: boolean; forged?: boolean; issuer?: string; audience?: string; expired?: boolean }
  const token = (user: string, o: TokenOpts = {}) =>
    new SignJWT({ session_id: o.session ?? `${user}-s1`, is_anonymous: o.guest ?? false })
      .setProtectedHeader({ alg: 'ES256' })
      .setSubject(user)
      .setIssuer(o.issuer ?? `${SUPABASE_URL}/auth/v1`)
      .setAudience(o.audience ?? 'authenticated')
      .setExpirationTime(Math.floor(Date.now() / 1000) + (o.expired ? -60 : 3600))
      .sign(o.forged ? strangers.privateKey : tokens.privateKey)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const call = async (method: string, path: string, t?: string, json?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; data: any; headers: Headers }> => {
    const res = await app.request(path, { method, headers: { ...(t && { Authorization: `Bearer ${t}` }), 'Content-Type': 'application/json', ...headers }, body: json === undefined ? undefined : typeof json === 'string' ? json : JSON.stringify(json) }, env)
    const text = await res.text()
    return { status: res.status, data: text ? JSON.parse(text) : null, headers: res.headers }
  }
  return { env, state, token, call, stop: () => proxy.dispose(), publicTokenKey: await exportJWK(tokens.publicKey) }
}
