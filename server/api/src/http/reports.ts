import { and, count, desc, eq } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { loadKeys, open } from '../crypto'
import { REPORT_CATEGORIES, reports } from '../db/schema'
import { reportBody, sealedInput } from '../game/schemas'
import type { Sealed } from '../game/sealing'
import { limitWrites } from './auth'
import { ApiError, notFound, type AppEnv, type Deps, type Env } from './context'
import { body } from './validate'

const MAX_REPORTS = 20
const reportInput = z.strictObject({ category: z.enum(REPORT_CATEGORIES), sealed: sealedInput })

/** Opens a report just long enough to check its contents; only the sealed form is ever stored. */
async function checkSealed(env: Env, sealed: Sealed, playerId: string) {
  const opened = await open(await loadKeys(env), sealed, playerId).catch(() => null)
  if (!reportBody.safeParse(opened).success) throw new ApiError(400, 'bad_input')
}

/** A stored report with its words, or `body: null` when the key it was sealed for is gone. */
export async function openReport(env: Env, r: typeof reports.$inferSelect) {
  const opened = reportBody.safeParse(await open(await loadKeys(env), r, r.playerId).catch(() => null))
  return { id: r.id, category: r.category, status: r.status, createdAt: r.createdAt, updatedAt: r.updatedAt, body: opened.success ? opened.data : null }
}

/** A player's own scam reports: create, read, update, delete. Every query names the player, so nobody reaches another's. */
export function reportRoutes(deps: Deps) {
  const app = new Hono<AppEnv>()
  const mine = (id: string, playerId: string) => and(eq(reports.id, id), eq(reports.playerId, playerId))

  app.get('/', async (c) => {
    const rows = await c.get('db').query.reports.findMany({ where: eq(reports.playerId, c.get('player').id), orderBy: desc(reports.createdAt) })
    return c.json(await Promise.all(rows.map((r) => openReport(c.env, r))))
  })

  app.post('/', limitWrites, async (c) => {
    const db = c.get('db')
    const playerId = c.get('player').id
    const { category, sealed } = await body(c, reportInput)
    const [{ n }] = await db.select({ n: count() }).from(reports).where(eq(reports.playerId, playerId))
    if (n >= MAX_REPORTS) throw new ApiError(409, 'too_many_reports')
    await checkSealed(c.env, sealed, playerId)
    const at = new Date(deps.now())
    const [row] = await db.insert(reports).values({ id: crypto.randomUUID(), playerId, category, ...sealed, createdAt: at, updatedAt: at }).returning()
    return c.json(await openReport(c.env, row), 201)
  })

  app.put('/:id', limitWrites, async (c) => {
    const db = c.get('db')
    const playerId = c.get('player').id
    const { category, sealed } = await body(c, reportInput)
    const row = await db.query.reports.findFirst({ where: mine(c.req.param('id'), playerId) })
    if (!row) throw notFound()
    if (row.status !== 'new') throw new ApiError(409, 'being_reviewed')
    await checkSealed(c.env, sealed, playerId)
    // `status` again in the update: an admin may have opened it since it was read.
    const [saved] = await db.update(reports).set({ category, ...sealed, updatedAt: new Date(deps.now()) }).where(and(mine(row.id, playerId), eq(reports.status, 'new'))).returning()
    if (!saved) throw new ApiError(409, 'being_reviewed')
    return c.json(await openReport(c.env, saved))
  })

  app.delete('/:id', async (c) => {
    const gone = await c.get('db').delete(reports).where(mine(c.req.param('id'), c.get('player').id)).returning({ id: reports.id })
    if (!gone.length) throw notFound()
    return c.body(null, 204)
  })

  return app
}
