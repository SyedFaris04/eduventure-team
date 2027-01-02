import { and, count, desc, eq, gt } from 'drizzle-orm'
import { Hono } from 'hono'
import { ageBandFromBirthYear } from '../../../../src/features/authentication/ageBand'
import { loadKeys, open } from '../crypto'
import { feedback } from '../db/schema'
import { feedbackInput, feedbackWords, hasContact } from '../game/schemas'
import { limitWrites, requireRole } from './auth'
import { ApiError, notFound, type AppEnv, type Deps, type Env } from './context'
import { body } from './validate'

const PER_HOUR = 5
/** The newest notes an admin gets at once: opening a sealed one costs an RSA decryption (see admin.ts, /reports). */
const INBOX = 20

type Row = typeof feedback.$inferSelect
const words = async (env: Env, { sealed, playerId }: Pick<Row, 'sealed' | 'playerId'>) => {
  const opened = feedbackWords.safeParse(sealed && (await open(await loadKeys(env), sealed, playerId).catch(() => null)))
  return opened.success ? opened.data.text : null
}

/** Players send feedback; admins and moderators read it, with the age band but never who sent it. */
export function feedbackRoutes(deps: Deps) {
  const app = new Hono<AppEnv>()
  const staff = requireRole(deps, ['admin', 'moderator'])

  app.post('/', limitWrites, async (c) => {
    const db = c.get('db')
    const player = c.get('player')
    const { version, ...input } = await body(c, feedbackInput)
    const born = await deps.birthYear(c.env, player)
    const ageBand = born === null ? 'unknown' : ageBandFromBirthYear(born, new Date(deps.now()))
    if (input.sealed) {
      // Under 13, and players whose age isn't known, choose ready-made sentences and never type.
      if (ageBand !== 'teen' && ageBand !== 'adult') throw new ApiError(403, 'presets_only')
      const text = await words(c.env, { sealed: input.sealed, playerId: player.id })
      if (text === null) throw new ApiError(400, 'bad_input')
      if (hasContact(text)) throw new ApiError(400, 'no_contact')
    }
    const at = new Date(deps.now())
    const [{ n }] = await db.select({ n: count() }).from(feedback).where(and(eq(feedback.playerId, player.id), gt(feedback.createdAt, new Date(deps.now() - 3_600_000))))
    if (n >= PER_HOUR) throw new ApiError(429, 'too_many')
    const [row] = await db.insert(feedback).values({ ...input, playerId: player.id, appVersion: version, ageBand, createdAt: at }).returning({ id: feedback.id })
    return c.json(row, 201)
  })

  app.get('/', staff, async (c) => {
    const rows = await c.get('db').query.feedback.findMany({ where: eq(feedback.status, 'new'), orderBy: desc(feedback.id), limit: INBOX })
    return c.json(await Promise.all(rows.map(async ({ playerId, sealed, ...f }) => ({ ...f, body: await words(c.env, { sealed, playerId }) }))))
  })

  app.post('/:id/done', staff, async (c) => {
    const gone = await c.get('db').update(feedback).set({ status: 'done' }).where(eq(feedback.id, Number(c.req.param('id')))).returning({ id: feedback.id })
    if (!gone.length) throw notFound()
    return c.body(null, 204)
  })

  return app
}
