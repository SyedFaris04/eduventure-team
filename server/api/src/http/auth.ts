import { and, eq, isNull } from 'drizzle-orm'
import { createMiddleware } from 'hono/factory'
import { jwtVerify } from 'jose'
import { players, sessions } from '../db/schema'
import { ApiError, type AppEnv, type Deps } from './context'

export const IDLE_MS = 30 * 60_000
/** `last seen` is written at most this often, to keep database writes few. */
const TOUCH_MS = 60_000

/** "Chrome on Windows": enough to recognise your own device, and no more than that is stored. */
export function deviceName(ua: string): string {
  const app = /EdgA?\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser'
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'unknown device'
  return `${app} on ${os}`
}

/** Who is calling: a valid Supabase token (signature, issuer, audience, expiry) on a session that is still open. */
export const requirePlayer = (deps: Deps) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const token = c.req.header('Authorization')?.match(/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/)?.[1]
    if (!token) throw new ApiError(401, 'sign_in')
    const claims = await jwtVerify(token, deps.tokenKeys(c.env), {
      issuer: `${c.env.SUPABASE_URL}/auth/v1`,
      audience: 'authenticated',
      algorithms: ['ES256'],
    }).then((r) => r.payload, () => null)
    const { sub, session_id: sessionId, is_anonymous: anonymous } = claims ?? {}
    if (!sub || typeof sessionId !== 'string') throw new ApiError(401, 'sign_in')

    const { success } = await c.env.LIMIT_ALL.limit({ key: sub })
    if (!success) throw new ApiError(429, 'slow_down')

    const db = c.get('db')
    const guest = anonymous === true
    const now = deps.now()
    const row = await db.query.sessions.findFirst({ where: eq(sessions.id, sessionId) })
    if (!row) {
      await db.batch([
        db.insert(players).values({ id: sub }).onConflictDoNothing(),
        db.insert(sessions).values({ id: sessionId, playerId: sub, device: deviceName(c.req.header('User-Agent') ?? ''), createdAt: new Date(now), lastSeenAt: new Date(now) }).onConflictDoNothing(),
      ])
    } else {
      if (row.playerId !== sub) throw new ApiError(401, 'sign_in')
      if (row.endedAt) throw new ApiError(401, row.endedReason === 'idle' ? 'session_idle' : 'session_ended')
      const idle = now - row.lastSeenAt.getTime()
      // Guests are exempt: signed out, a guest could never get their hero back.
      if (idle > IDLE_MS && !guest) {
        await endSessions(db, [eq(sessions.id, sessionId)], 'idle', now)
        throw new ApiError(401, 'session_idle')
      }
      if (idle > TOUCH_MS) await db.update(sessions).set({ lastSeenAt: new Date(now) }).where(eq(sessions.id, sessionId))
    }
    c.set('player', { id: sub, sessionId, guest, token })
    await next()
  })

export const endSessions = (db: AppEnv['Variables']['db'], where: Parameters<typeof and>, reason: 'idle' | 'revoked' | 'signed_out', now: number) =>
  db.update(sessions).set({ endedAt: new Date(now), endedReason: reason }).where(and(isNull(sessions.endedAt), ...where))

/** Role check. The game's own `admin_roles` table decides, asked afresh each time, so a removed admin is out at once. */
export const requireRole = (deps: Deps, allowed: string[]) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const roles = await deps.gameRpc(c.env, c.get('player').token, 'my_roles')
    if (!Array.isArray(roles) || !roles.some((r) => allowed.includes(r))) throw new ApiError(403, 'admins_only')
    await next()
  })

/** The stricter limit, for the routes that write or sign. */
export const limitWrites = createMiddleware<AppEnv>(async (c, next) => {
  const { success } = await c.env.LIMIT_WRITE.limit({ key: c.get('player').id })
  if (!success) throw new ApiError(429, 'slow_down')
  await next()
})
