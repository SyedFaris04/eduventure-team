import { and, desc, eq, isNull, ne } from 'drizzle-orm'
import { Hono } from 'hono'
import { sessions } from '../db/schema'
import { endSessions } from './auth'
import { notFound, type AppEnv, type Deps } from './context'

/** The devices a player is signed in on. The browser also tells Supabase, which stops their tokens being renewed. */
export function sessionRoutes(deps: Deps) {
  const app = new Hono<AppEnv>()

  app.get('/', async (c) => {
    const { id, sessionId } = c.get('player')
    const rows = await c.get('db').query.sessions.findMany({ where: and(eq(sessions.playerId, id), isNull(sessions.endedAt)), orderBy: desc(sessions.lastSeenAt), limit: 20 })
    return c.json(rows.map((s) => ({ id: s.id, device: s.device, createdAt: s.createdAt, lastSeenAt: s.lastSeenAt, current: s.id === sessionId })))
  })

  /** "Still here": sent now and then while the player is active in the world. The sign-in check does the work. */
  app.post('/touch', (c) => c.body(null, 204))

  app.delete('/others', async (c) => {
    const { id, sessionId } = c.get('player')
    await endSessions(c.get('db'), [eq(sessions.playerId, id), ne(sessions.id, sessionId)], 'revoked', deps.now())
    return c.body(null, 204)
  })

  app.delete('/:id', async (c) => {
    const { id, sessionId } = c.get('player')
    const target = c.req.param('id')
    const ended = await endSessions(c.get('db'), [eq(sessions.playerId, id), eq(sessions.id, target)], target === sessionId ? 'signed_out' : 'revoked', deps.now()).returning({ id: sessions.id })
    if (!ended.length) throw notFound()
    return c.body(null, 204)
  })

  return app
}
