import { createRemoteJWKSet, type JWTVerifyGetKey } from 'jose'
import { createApp } from './app'
import type { Env } from './http/context'

let keys: JWTVerifyGetKey | undefined

export default createApp({
  // Fetched once and kept; jose fetches again by itself when Supabase rotates its key.
  tokenKeys: (env) => (keys ??= createRemoteJWKSet(new URL(`${env.SUPABASE_URL}/auth/v1/.well-known/jwks.json`))),
  gameRpc: async (env: Env, token, name) => {
    const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '{}',
    })
    if (!res.ok) throw new Error(`${name}: ${res.status}`)
    return res.json()
  },
  now: () => Date.now(),
})
