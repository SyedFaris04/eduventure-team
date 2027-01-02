import type { DrizzleD1Database } from 'drizzle-orm/d1'
import type { JWTVerifyGetKey } from 'jose'
import type * as schema from '../db/schema'

export type Env = {
  DB: D1Database
  LIMIT_ALL: RateLimit
  LIMIT_WRITE: RateLimit
  SUPABASE_URL: string
  ALLOWED_ORIGINS: string
  SUPABASE_PUBLISHABLE_KEY: string
  RSA_SIGN_PRIVATE_JWK: string
  RSA_BOX_PRIVATE_JWK: string
}
export type Db = DrizzleD1Database<typeof schema>
export type Player = { id: string; sessionId: string; guest: boolean; token: string }
export type AppEnv = { Bindings: Env; Variables: { db: Db; player: Player } }

/** What the outside world provides; tests pass their own. */
export type Deps = {
  /** Supabase's public signing keys. */
  tokenKeys: (env: Env) => JWTVerifyGetKey
  /** A database function of the game, called as the player (so its own rules apply). Throws with the database's message. */
  gameRpc: (env: Env, token: string, name: string, args?: Record<string, unknown>) => Promise<unknown>
  /** From the player's own profile in the game, never from what the browser says. Null when it isn't set. */
  birthYear: (env: Env, player: Player) => Promise<number | null>
  now: () => number
}

/** An error the player may see: a short code the game translates. Anything else becomes a plain 500. */
export class ApiError extends Error {
  constructor(
    readonly status: 400 | 401 | 403 | 404 | 409 | 429,
    readonly code: string,
  ) {
    super(code)
  }
}
export const notFound = () => new ApiError(404, 'not_found')
