import { drizzle } from 'drizzle-orm/d1'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'
import { loadKeys } from './crypto'
import * as schema from './db/schema'
import { adminRoutes } from './http/admin'
import { requirePlayer, requireRole } from './http/auth'
import { certificateRoutes, verifyRoutes } from './http/certificates'
import { chatRoutes } from './http/chat'
import { classRoutes } from './http/classes'
import { ApiError, type AppEnv, type Deps } from './http/context'
import { feedbackRoutes } from './http/feedback'
import { attemptRoutes, missionRoutes } from './http/missions'
import { reportRoutes } from './http/reports'
import { sessionRoutes } from './http/sessions'

export function createApp(deps: Deps) {
  const app = new Hono<AppEnv>()

  app.onError((e, c) => {
    if (e instanceof ApiError) return c.json({ error: e.code }, e.status)
    // The log gets the detail; the caller never sees a stack trace, a query or a table name.
    console.error(c.req.method, c.req.path, e)
    return c.json({ error: 'server' }, 500)
  })
  app.notFound((c) => c.json({ error: 'not_found' }, 404))

  app.use(secureHeaders({ contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] }, crossOriginResourcePolicy: 'cross-origin' }))
  app.use(
    cors({
      origin: (origin, c) => ((c.env as AppEnv['Bindings']).ALLOWED_ORIGINS.split(',').includes(origin) ? origin : null),
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowHeaders: ['Authorization', 'Content-Type'],
      maxAge: 3600,
    }),
  )
  app.use(bodyLimit({ maxSize: 64 * 1024, onError: (c) => c.json({ error: 'bad_input' }, 400) }))
  app.use(async (c, next) => {
    c.set('db', drizzle(c.env.DB, { schema }))
    // Answers are personal and change: no cache on the way may keep them.
    c.header('Cache-Control', 'no-store')
    await next()
  })

  // Open to everyone; limited by address, since there is no player to count.
  const byAddress = async (c: { env: AppEnv['Bindings']; req: { header: (n: string) => string | undefined } }) => {
    const { success } = await c.env.LIMIT_ALL.limit({ key: c.req.header('CF-Connecting-IP') ?? 'local' })
    if (!success) throw new ApiError(429, 'slow_down')
  }
  app.get('/health', (c) => c.json({ ok: true }))
  app.get('/keys', async (c) => {
    const { sign, box } = await loadKeys(c.env)
    return c.json({ sign, box })
  })
  app.use('/verify/*', async (c, next) => {
    await byAddress(c)
    await next()
  })
  app.route('/verify', verifyRoutes)

  const player = requirePlayer(deps)
  // `/missions/*` covers `/missions` too; naming both would run the check, and count the request, twice.
  for (const path of ['/missions/*', '/attempts/*', '/reports/*', '/certificates/*', '/sessions/*', '/feedback/*', '/chat/*', '/classes/*', '/admin/*']) app.use(path, player)
  app.route('/missions', missionRoutes(deps))
  app.route('/attempts', attemptRoutes(deps))
  app.route('/reports', reportRoutes(deps))
  app.route('/certificates', certificateRoutes(deps))
  app.route('/sessions', sessionRoutes(deps))
  app.route('/feedback', feedbackRoutes(deps))
  app.route('/chat', chatRoutes(deps))
  app.route('/classes', classRoutes(deps))
  app.use('/admin/*', requireRole(deps, ['admin']))
  app.route('/admin', adminRoutes(deps))
  return app
}
