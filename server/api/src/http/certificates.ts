import { and, eq, isNull } from 'drizzle-orm'
import { Hono } from 'hono'
import { loadKeys, signText } from '../crypto'
import { certificates, missions, players } from '../db/schema'
import { limitWrites } from './auth'
import { ApiError, notFound, type AppEnv, type Deps } from './context'
import { bestResults } from './missions'

/** No 0/O or 1/I/L, so a code can be read aloud or typed from paper. */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export function newCode(): string {
  let s = ''
  while (s.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < LETTERS.length * 8 && s.length < 12) s += LETTERS[b % LETTERS.length]
  return `EDU-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`
}

const publicView = (r: typeof certificates.$inferSelect) => ({ code: r.code, payload: r.payload, signature: r.signature, keyId: r.keyId, revoked: r.revokedAt !== null })

export function certificateRoutes(deps: Deps) {
  const app = new Hono<AppEnv>()

  app.get('/mine', async (c) => {
    const row = await c.get('db').query.certificates.findFirst({ where: eq(certificates.playerId, c.get('player').id) })
    return c.json(row ? publicView(row) : null)
  })

  /** Signs the player's certificate once every open mission is passed. Asking again returns the same one. */
  app.post('/', limitWrites, async (c) => {
    const db = c.get('db')
    const player = c.get('player')
    const existing = await db.query.certificates.findFirst({ where: eq(certificates.playerId, player.id) })
    if (existing) return c.json(publicView(existing))

    const [open, best] = await Promise.all([db.query.missions.findMany({ where: eq(missions.active, true), orderBy: missions.position }), bestResults(db, player.id)])
    const results = open.map((m) => ({ title: m.title, best: best.find((b) => b.missionId === m.id) }))
    if (!results.length || results.some((r) => !r.best?.passed)) throw new ApiError(409, 'missions_left')

    // The hero's name, which the game has already checked for blocked words. Never a real name or an email.
    const card = (await deps.gameRpc(c.env, player.token, 'my_room_card')) as { name?: string | null } | null
    const name = card?.name || 'Cyber Defender'
    const code = newCode()
    const payload = JSON.stringify({ v: 1, code, name, award: 'EDUVENTURE Cyber Defender', issuedAt: new Date(deps.now()).toISOString(), missions: results.map((r) => ({ title: r.title, percent: r.best!.best })) })
    const keys = await loadKeys(c.env)
    const row = { code, playerId: player.id, payload, signature: await signText(keys, payload), keyId: keys.sign.keyId, createdAt: new Date(deps.now()) }
    const [, saved] = await db.batch([
      db.update(players).set({ name }).where(eq(players.id, player.id)),
      db.insert(certificates).values(row).onConflictDoNothing().returning(),
    ])
    // Two clicks at once: the other one won, and its certificate is the player's.
    const mine = saved[0] ?? (await db.query.certificates.findFirst({ where: eq(certificates.playerId, player.id) }))
    if (!mine) throw new Error('certificate not saved')
    return c.json(publicView(mine), 201)
  })

  return app
}

/** Public: anyone holding a code can check it, without an account. */
export const verifyRoutes = new Hono<AppEnv>().get('/:code', async (c) => {
  const row = await c.get('db').query.certificates.findFirst({ where: eq(certificates.code, c.req.param('code').toUpperCase()) })
  if (!row) throw notFound()
  return c.json(publicView(row))
})

export const revokeCertificate = (db: AppEnv['Variables']['db'], code: string, now: number) =>
  db.update(certificates).set({ revokedAt: new Date(now) }).where(and(eq(certificates.code, code), isNull(certificates.revokedAt))).returning({ code: certificates.code })
