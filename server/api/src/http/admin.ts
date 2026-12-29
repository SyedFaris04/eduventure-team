import { asc, count, countDistinct, desc, eq } from 'drizzle-orm'
import { Hono, type Context } from 'hono'
import { z } from 'zod'
import { attempts, auditLogs, certificates, missionItems, missions, players, REPORT_STATUSES, reports } from '../db/schema'
import { itemInput, missionId, missionInput } from '../game/schemas'
import { revokeCertificate } from './certificates'
import { ApiError, notFound, type AppEnv, type Deps } from './context'
import { openReport } from './reports'
import { body } from './validate'

/** Admins only (checked where these routes are mounted). Every change is written to the audit log. */
export function adminRoutes(deps: Deps) {
  const app = new Hono<AppEnv>()
  const log = (c: Context<AppEnv>, action: string, target: string) =>
    c.get('db').insert(auditLogs).values({ actorId: c.get('player').id, action, target, createdAt: new Date(deps.now()) })

  app.get('/stats', async (c) => {
    const db = c.get('db')
    const [[p], [a], [passed], [r], [cert]] = await db.batch([
      db.select({ n: count() }).from(players),
      db.select({ n: count(attempts.finishedAt) }).from(attempts),
      db.select({ n: countDistinct(attempts.playerId) }).from(attempts).where(eq(attempts.passed, true)),
      db.select({ n: count() }).from(reports).where(eq(reports.status, 'new')),
      db.select({ n: count() }).from(certificates),
    ])
    return c.json({ players: p.n, attempts: a.n, playersPassed: passed.n, newReports: r.n, certificates: cert.n })
  })

  app.get('/missions', async (c) => c.json(await c.get('db').query.missions.findMany({ orderBy: asc(missions.position), with: { items: { orderBy: asc(missionItems.position) } } })))

  app.post('/missions', async (c) => {
    const db = c.get('db')
    const { id, ...input } = await body(c, missionInput.extend({ id: missionId }))
    const [row] = await db.insert(missions).values({ id, ...input }).onConflictDoNothing().returning()
    if (!row) throw new ApiError(409, 'id_taken')
    await log(c, 'mission.create', id)
    return c.json(row, 201)
  })

  app.put('/missions/:id', async (c) => {
    const input = await body(c, missionInput)
    const [row] = await c.get('db').update(missions).set({ ...input, updatedAt: new Date(deps.now()) }).where(eq(missions.id, c.req.param('id'))).returning()
    if (!row) throw notFound()
    await log(c, 'mission.update', row.id)
    return c.json(row)
  })

  app.delete('/missions/:id', async (c) => {
    const [row] = await c.get('db').delete(missions).where(eq(missions.id, c.req.param('id'))).returning({ id: missions.id })
    if (!row) throw notFound()
    await log(c, 'mission.delete', row.id)
    return c.body(null, 204)
  })

  app.post('/missions/:id/items', async (c) => {
    const db = c.get('db')
    const input = await body(c, itemInput)
    const parent = await db.query.missions.findFirst({ where: eq(missions.id, c.req.param('id')) })
    if (!parent) throw notFound()
    const [row] = await db.insert(missionItems).values({ id: crypto.randomUUID(), missionId: parent.id, ...input }).returning()
    await log(c, 'item.create', row.id)
    return c.json(row, 201)
  })

  app.put('/items/:id', async (c) => {
    const input = await body(c, itemInput)
    const [row] = await c.get('db').update(missionItems).set(input).where(eq(missionItems.id, c.req.param('id'))).returning()
    if (!row) throw notFound()
    await log(c, 'item.update', row.id)
    return c.json(row)
  })

  app.delete('/items/:id', async (c) => {
    const [row] = await c.get('db').delete(missionItems).where(eq(missionItems.id, c.req.param('id'))).returning({ id: missionItems.id })
    if (!row) throw notFound()
    await log(c, 'item.delete', row.id)
    return c.body(null, 204)
  })

  app.get('/reports', async (c) => {
    // A work queue: open reports first. Each one opened costs an RSA decryption, and a free Worker gets about 10 ms.
    const rows = await c.get('db').query.reports.findMany({ orderBy: [eq(reports.status, 'closed'), desc(reports.createdAt)], limit: 20 })
    // Reading what a player wrote is itself worth a line in the log.
    if (rows.length) await log(c, 'reports.read', `${rows.length} reports`)
    return c.json(await Promise.all(rows.map((r) => openReport(c.env, r))))
  })

  app.patch('/reports/:id', async (c) => {
    const { status } = await body(c, z.strictObject({ status: z.enum(REPORT_STATUSES) }))
    const [row] = await c.get('db').update(reports).set({ status, updatedAt: new Date(deps.now()) }).where(eq(reports.id, c.req.param('id'))).returning()
    if (!row) throw notFound()
    await log(c, `report.${status}`, row.id)
    return c.json(await openReport(c.env, row))
  })

  app.post('/certificates/:code/revoke', async (c) => {
    const code = c.req.param('code')
    if (!(await revokeCertificate(c.get('db'), code, deps.now())).length) throw notFound()
    await log(c, 'certificate.revoke', code)
    return c.body(null, 204)
  })

  app.get('/audit', async (c) => c.json(await c.get('db').query.auditLogs.findMany({ orderBy: desc(auditLogs.id), limit: 100 })))

  return app
}
