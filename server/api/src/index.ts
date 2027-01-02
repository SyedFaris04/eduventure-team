import { createRemoteJWKSet, type JWTVerifyGetKey } from 'jose'
import { createApp } from './app'
import type { Env } from './http/context'

let keys: JWTVerifyGetKey | undefined

/** Supabase's web API, called as the player, so the game's own rules about who may see what still apply. */
async function asPlayer(env: Env, token: string, path: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } })
  if (!res.ok) throw new Error(`${path}: ${res.status} ${((await res.json().catch(() => null)) as { message?: string } | null)?.message ?? ''}`)
  // 204 is a function that returns nothing.
  return res.status === 204 ? null : res.json()
}

export default createApp({
  // Fetched once and kept; jose fetches again by itself when Supabase rotates its key.
  tokenKeys: (env) => (keys ??= createRemoteJWKSet(new URL(`${env.SUPABASE_URL}/auth/v1/.well-known/jwks.json`))),
  gameRpc: (env, token, name, args = {}) => asPlayer(env, token, `rpc/${name}`, { method: 'POST', body: JSON.stringify(args) }),
  birthYear: async (env, { id, token }) => ((await asPlayer(env, token, `profiles?select=birth_year&id=eq.${id}`)) as { birth_year: number | null }[])[0]?.birth_year ?? null,
  now: () => Date.now(),
})
