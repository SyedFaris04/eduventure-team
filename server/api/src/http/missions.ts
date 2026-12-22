import { and, asc, eq, isNull, max, sql } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { attemptAnswers, attempts, missionItems, missions } from '../db/schema'
import { mark } from '../game/marking'
import { answerSchemas } from '../game/schemas'
import { ITEM_POINTS, type Answer } from '../game/types'
import { ApiError, notFound, type AppEnv, type Db, type Deps } from './context'
import { body } from './validate'

/** Best result per mission for one player. */
export const bestResults = (db: Db, playerId: string) =>
  db
    .select({ missionId: attempts.missionId, best: max(attempts.percent), passed: max(attempts.passed) })
    .from(attempts)
    .where(eq(attempts.playerId, playerId))
    .groupBy(attempts.missionId)

export function missionRoutes(deps: Deps) {
  const app = new Hono<AppEnv>()

  app.get('/', async (c) => {
    const db = c.get('db')
    const [list, best] = await Promise.all([
      db
        .select({ id: missions.id, title: missions.title, summary: missions.summary, passPercent: missions.passPercent, items: sql<number>`count(${missionItems.id})` })
        .from(missions)
        .innerJoin(missionItems, eq(missionItems.missionId, missions.id))
        .where(eq(missions.active, true))
        .groupBy(missions.id)
        .orderBy(asc(missions.position)),
      bestResults(db, c.get('player').id),
    ])
    return c.json(
      list.map((m) => {
        const b = best.find((x) => x.missionId === m.id)
        return { ...m, best: b?.best ?? null, passed: Boolean(b?.passed) }
      }),
    )
  })

  /** Starts a mission, or carries on with the one left open. */
  app.post('/:id/attempts', async (c) => {
    const db = c.get('db')
    const player = c.get('player')
    const mission = await db.query.missions.findFirst({
      where: and(eq(missions.id, c.req.param('id')), eq(missions.active, true)),
      with: { items: { orderBy: asc(missionItems.position) } },
    })
    if (!mission?.items.length) throw notFound()
    let attempt = await db.query.attempts.findFirst({
      where: and(eq(attempts.playerId, player.id), eq(attempts.missionId, mission.id), isNull(attempts.finishedAt)),
      with: { answers: true },
    })
    // An admin removed the items that were left: that attempt is over, so close it and start afresh.
    if (attempt && mission.items.every((i) => attempt!.answers.some((a) => a.itemId === i.id))) {
      await finishIfDone(db, attempt.id, mission.id, deps.now())
      attempt = undefined
    }
    if (!attempt) {
      const [row] = await db.insert(attempts).values({ id: crypto.randomUUID(), playerId: player.id, missionId: mission.id, startedAt: new Date(deps.now()) }).returning()
      attempt = { ...row, answers: [] }
    }
    return c.json({
      attemptId: attempt.id,
      title: mission.title,
      passPercent: mission.passPercent,
      done: attempt.answers.map((a) => ({ itemId: a.itemId, points: a.points })),
      // Only these three fields: the key and the explanation stay on the server until the item is answered.
      items: mission.items.map(({ id, kind, payload }) => ({ id, kind, payload })),
    })
  })

  return app
}

export function attemptRoutes(deps: Deps) {
  const app = new Hono<AppEnv>()

  app.post('/:id/answers', async (c) => {
    const db = c.get('db')
    const input = await body(c, z.strictObject({ itemId: z.string().max(60), answer: z.unknown() }))
    const attempt = await db.query.attempts.findFirst({ where: and(eq(attempts.id, c.req.param('id')), eq(attempts.playerId, c.get('player').id)) })
    if (!attempt) throw notFound()
    if (attempt.finishedAt) throw new ApiError(409, 'finished')
    const item = await db.query.missionItems.findFirst({ where: and(eq(missionItems.id, input.itemId), eq(missionItems.missionId, attempt.missionId)) })
    if (!item) throw notFound()
    const answer = answerSchemas[item.kind].safeParse(input.answer)
    if (!answer.success) throw new ApiError(400, 'bad_input')

    const result = mark(item, answer.data)
    // The unique index decides, so two answers sent at the same moment cannot both count.
    const saved = await db
      .insert(attemptAnswers)
      .values({ id: crypto.randomUUID(), attemptId: attempt.id, itemId: item.id, answer: answer.data as Answer, points: result.points })
      .onConflictDoNothing()
      .returning({ id: attemptAnswers.id })
    if (!saved.length) throw new ApiError(409, 'already_answered')
    return c.json({ ...result, end: await finishIfDone(db, attempt.id, attempt.missionId, deps.now()) })
  })

  return app
}

/** When every item has an answer, writes the result. Null while some are left. */
async function finishIfDone(db: Db, attemptId: string, missionId: string, now: number) {
  const [[total], [got], [mission]] = await db.batch([
    db.select({ n: sql<number>`count(*)` }).from(missionItems).where(eq(missionItems.missionId, missionId)),
    // Joined to the mission's items, so an answer to an item an admin has since moved away doesn't count.
    db
      .select({ n: sql<number>`count(*)`, points: sql<number>`coalesce(sum(${attemptAnswers.points}), 0)` })
      .from(attemptAnswers)
      .innerJoin(missionItems, and(eq(missionItems.id, attemptAnswers.itemId), eq(missionItems.missionId, missionId)))
      .where(eq(attemptAnswers.attemptId, attemptId)),
    db.select({ passPercent: missions.passPercent }).from(missions).where(eq(missions.id, missionId)),
  ])
  if (got.n < total.n) return null
  const percent = Math.round((100 * got.points) / (total.n * ITEM_POINTS))
  const passed = percent >= mission.passPercent
  await db.update(attempts).set({ finishedAt: new Date(now), percent, passed }).where(and(eq(attempts.id, attemptId), isNull(attempts.finishedAt)))
  return { percent, passed }
}
