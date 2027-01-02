import { and, count, desc, eq, gt, isNotNull, isNull, lt, ne, or, sql } from 'drizzle-orm'
import { Hono, type Context } from 'hono'
import { loadKeys, newChatKey, openLine, sealLine, unwrap } from '../crypto'
import { chatMessages, chats, players } from '../db/schema'
import { chatInput } from '../game/schemas'
import { limitWrites, requireRole } from './auth'
import { ApiError, notFound, type AppEnv, type Deps } from './context'
import { body } from './validate'

const SHOWN = 50
const PER_MINUTE = 10
const PER_DAY = 300
const KEPT_MS = 30 * 86_400_000
/** As for feedback: each may cost an RSA step. */
const INBOX = 20
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

type MyFriends = { rights: { can_chat: boolean; can_type: boolean }; friends: { public_id: string; chat: 'typed' | 'phrases' | 'none' }[] }

/**
 * Chat between two friends. The game's own database says, at every request, who is friends with whom, who has blocked whom,
 * and whether the two may type, use phrases only, or not chat at all (age, and a parent's switch).
 */
export function chatRoutes(deps: Deps) {
  const app = new Hono<AppEnv>()
  const staff = requireRole(deps, ['admin', 'moderator'])
  const ask = async <T>(c: Context<AppEnv>, name: string, args?: Record<string, unknown>) => (await deps.gameRpc(c.env, c.get('player').token, name, args)) as T

  /** My public id: asked from the game once, then kept. */
  async function myId(c: Context<AppEnv>): Promise<string> {
    const db = c.get('db')
    const mine = eq(players.id, c.get('player').id)
    const known = (await db.query.players.findFirst({ where: mine }))?.publicId
    if (known) return known
    const { public_id: publicId } = await ask<{ public_id: string }>(c, 'my_room_card')
    await db.update(players).set({ publicId }).where(mine)
    return publicId
  }

  /** The friend in the address, my rights, and the chat we share (if either of us has written yet). */
  async function withFriend(c: Context<AppEnv>) {
    const other = c.req.param('friend') ?? ''
    if (!ID.test(other)) throw notFound()
    const [me, { rights, friends }] = await Promise.all([myId(c), ask<MyFriends>(c, 'my_friends')])
    const friend = friends.find((f) => f.public_id === other)
    const [memberA, memberB] = [me, other].sort()
    const keys = await loadKeys(c.env)
    const pair = and(eq(chats.memberA, memberA), eq(chats.memberB, memberB), eq(chats.keyId, keys.box.keyId))
    const find = () => c.get('db').query.chats.findFirst({ where: pair })
    return { rights, friend, keys, find, memberA, memberB }
  }

  /** How many messages wait for me, by friend. */
  app.get('/unread', async (c) => {
    const me = await myId(c)
    const other = sql<string>`case when ${chats.memberA} = ${me} then ${chats.memberB} else ${chats.memberA} end`
    const rows = await c.get('db').select({ other, n: count() }).from(chatMessages).innerJoin(chats, eq(chats.id, chatMessages.chatId))
      .where(and(or(eq(chats.memberA, me), eq(chats.memberB, me)), ne(chatMessages.senderId, c.get('player').id), isNull(chatMessages.readAt), eq(chatMessages.reported, false)))
      .groupBy(chats.id)
    return c.json(Object.fromEntries(rows.map((r) => [r.other, r.n])))
  })

  /** Reported messages, newest first, with who wrote them: the proof next to a player report. */
  app.get('/reported', staff, async (c) => {
    const keys = await loadKeys(c.env)
    const rows = await c.get('db').query.chatMessages.findMany({ where: eq(chatMessages.reported, true), orderBy: desc(chatMessages.id), limit: INBOX, with: { chat: true, sender: true } })
    return c.json(await Promise.all(rows.map(async (m) => {
      const aes = m.sealed ? await unwrap(keys, m.chat.wrappedKey).catch(() => null) : null
      return { id: m.id, sender: m.sender.publicId, phrase: m.phrase, body: aes && (await openLine(aes, m)), createdAt: m.createdAt }
    })))
  })

  app.post('/messages/:id/report', limitWrites, async (c) => {
    const db = c.get('db')
    const me = await myId(c)
    const m = await db.query.chatMessages.findFirst({ where: eq(chatMessages.id, Number(c.req.param('id'))), with: { chat: true } })
    if (!m || m.senderId === c.get('player').id || ![m.chat.memberA, m.chat.memberB].includes(me)) throw notFound()
    const sender = m.chat.memberA === me ? m.chat.memberB : m.chat.memberA
    // The game keeps the report itself, with its own limit of 10 a day, next to the reports made in the world.
    await ask(c, 'report_player', { p_public_id: sender, p_reason: 'bad_behaviour', p_place: 'friend_chat' }).catch((e: Error) => {
      throw /Too many reports/.test(e.message) ? new ApiError(429, 'too_many_reports') : e
    })
    await db.update(chatMessages).set({ reported: true }).where(eq(chatMessages.id, m.id))
    return c.body(null, 204)
  })

  /** The last messages, oldest first. Opening the chat marks the friend's messages read. */
  app.get('/:friend', async (c) => {
    const db = c.get('db')
    const mine = c.get('player').id
    const { rights, friend, keys, find } = await withFriend(c)
    if (!friend) throw new ApiError(404, 'not_friends')
    const chat = await find()
    if (!chat) return c.json([])
    const here = eq(chatMessages.chatId, chat.id)
    // Together in one transaction: a message that arrives in between is never marked read without being shown.
    const [, rows] = await db.batch([
      db.update(chatMessages).set({ readAt: new Date(deps.now()) }).where(and(here, ne(chatMessages.senderId, mine), isNull(chatMessages.readAt))),
      db.query.chatMessages.findMany({
        // Someone who may not see typed words gets none, also when a rule changed after they were sent.
        where: and(here, or(eq(chatMessages.senderId, mine), eq(chatMessages.reported, false)), rights.can_type ? undefined : isNotNull(chatMessages.phrase)),
        orderBy: desc(chatMessages.id),
        limit: SHOWN,
      }),
    ])
    const aes = rows.some((m) => m.sealed) ? await unwrap(keys, chat.wrappedKey) : null
    return c.json(await Promise.all(rows.reverse().map(async (m) => ({ id: m.id, mine: m.senderId === mine, phrase: m.phrase, body: aes && (await openLine(aes, m)), createdAt: m.createdAt }))))
  })

  app.post('/:friend', limitWrites, async (c) => {
    const db = c.get('db')
    const senderId = c.get('player').id
    const { phrase = null, body: words = null } = await body(c, chatInput)
    const { rights, friend, keys, find, memberA, memberB } = await withFriend(c)
    if (!rights.can_chat) throw new ApiError(403, 'cant_chat')
    if (!friend) throw new ApiError(404, 'not_friends')
    if (friend.chat === 'none') throw new ApiError(403, 'friend_cant')
    if (words !== null) {
      if (friend.chat !== 'typed') throw new ApiError(403, 'phrases_only')
      // The game's own word filter: bad words, phone numbers, links and contact apps.
      if ((await ask(c, 'text_ok', { p_text: words })) !== null) throw new ApiError(400, 'not_allowed')
    }
    const now = deps.now()
    const since = (ms: number) => gt(chatMessages.createdAt, new Date(now - ms))
    const [sent] = await db.select({ day: count(), minute: count(sql`case when ${since(60_000)} then 1 end`) }).from(chatMessages).where(and(eq(chatMessages.senderId, senderId), since(86_400_000)))
    if (sent.minute >= PER_MINUTE) throw new ApiError(429, 'slow_down')
    if (sent.day >= PER_DAY) throw new ApiError(429, 'too_many')

    let chat = await find()
    if (!chat) {
      // Both may write their first message at once: the unique pair keeps one chat, and both read it back.
      await db.insert(chats).values({ memberA, memberB, keyId: keys.box.keyId, wrappedKey: await newChatKey(keys), createdAt: new Date(now) }).onConflictDoNothing()
      chat = (await find())!
    }
    const line = { chatId: chat.id, senderId }
    const sealed = words === null ? null : await sealLine(await unwrap(keys, chat.wrappedKey, ['encrypt']), line, words)
    const [, [{ id }]] = await db.batch([
      // Every chat is tidied whenever anyone writes: messages are kept 30 days. Reported ones stay, as proof.
      db.delete(chatMessages).where(and(lt(chatMessages.createdAt, new Date(now - KEPT_MS)), eq(chatMessages.reported, false))),
      db.insert(chatMessages).values({ ...line, phrase, sealed, createdAt: new Date(now) }).returning({ id: chatMessages.id }),
    ])
    return c.json({ id, mine: true, phrase, body: words, createdAt: new Date(now) }, 201)
  })

  return app
}
