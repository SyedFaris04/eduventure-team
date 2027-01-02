import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { seal, verifyText } from '../src/game/sealing'
import { IDLE_MS } from '../src/http/auth'
import { SOLUTIONS } from './solve'
import { startApi } from './setup'

let api: Awaited<ReturnType<typeof startApi>>
beforeAll(async () => void (api = await startApi()))
afterAll(() => api.stop())
beforeEach(() => void Object.assign(api.state, { now: Date.now(), limit: Infinity, used: 0 }))

const T = (user: string, o?: Parameters<typeof api.token>[1]) => api.token(user, o)

async function play(t: string, mission: string, answer = (id: string): unknown => SOLUTIONS.get(id)) {
  const { data } = await api.call('POST', `/missions/${mission}/attempts`, t)
  let last
  for (const i of data.items) last = await api.call('POST', `/attempts/${data.attemptId}/answers`, t, { itemId: i.id, answer: answer(i.id) })
  return last!.data
}

describe('sign-in', () => {
  it.each([
    ['no token', undefined],
    ['a forged token', { forged: true }],
    ['a token from another project', { issuer: 'https://evil.example/auth/v1' }],
    ['a token for another audience', { audience: 'anon' }],
    ['an expired token', { expired: true }],
  ])('refuses %s', async (name, o) => {
    const r = await api.call('GET', '/missions', name === 'no token' ? undefined : await T('forger', o))
    expect([r.status, r.data]).toEqual([401, { error: 'sign_in' }])
  })

  it('refuses an unsigned token (alg none)', async () => {
    const enc = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '')
    const t = `${enc({ alg: 'none' })}.${enc({ sub: 'x', session_id: 's', aud: 'authenticated', exp: 9999999999 })}.x`
    expect((await api.call('GET', '/missions', t)).status).toBe(401)
  })
})

describe('sessions', () => {
  it('ends an account after 30 idle minutes, and keeps it ended', async () => {
    const t = await T('idle-1')
    expect((await api.call('GET', '/missions', t)).status).toBe(200)
    api.state.now += IDLE_MS + 1000
    expect((await api.call('GET', '/missions', t)).data).toEqual({ error: 'session_idle' })
    expect((await api.call('GET', '/missions', t)).status).toBe(401)
    expect((await api.call('GET', '/missions', await T('idle-1', { session: 'fresh' }))).status).toBe(200)
  })

  it('stays open while the player is active, and never ends a guest', async () => {
    const [active, guest] = [await T('active-1'), await T('guest-1', { guest: true })]
    await api.call('GET', '/missions', guest)
    for (let i = 0; i < 4; i++) {
      expect((await api.call('POST', '/sessions/touch', active)).status).toBe(204)
      api.state.now += 20 * 60_000
    }
    expect((await api.call('GET', '/missions', guest)).status).toBe(200)
  })

  it('signs other devices out, but not another player’s', async () => {
    const [here, there, other] = [await T('dev-1', { session: 'here' }), await T('dev-1', { session: 'there' }), await T('dev-2', { session: 'elsewhere' })]
    for (const t of [here, there, other]) await api.call('GET', '/missions', t)
    expect((await api.call('GET', '/sessions', here)).data.map((s: { id: string }) => s.id).sort()).toEqual(['here', 'there'])
    expect((await api.call('DELETE', '/sessions/elsewhere', here)).status).toBe(404)
    expect((await api.call('DELETE', '/sessions/others', here)).status).toBe(204)
    expect((await api.call('GET', '/missions', there)).data).toEqual({ error: 'session_ended' })
    expect((await api.call('GET', '/missions', here)).status).toBe(200)
    expect((await api.call('GET', '/missions', other)).status).toBe(200)
  })
})

describe('missions', () => {
  it('sends items without the answers', async () => {
    for (const m of ['phishing', 'login', 'rsa', 'incident']) {
      const { data } = await api.call('POST', `/missions/${m}/attempts`, await T('peek'))
      expect(JSON.stringify(data)).not.toMatch(/answerKey|answer_key|explanation|"weak"|"clean"|"picked"/)
      for (const i of data.items) expect(Object.keys(i).sort()).toEqual(['id', 'kind', 'payload'])
    }
  })

  it('marks a perfect run, records it, and reveals only what was answered', async () => {
    const t = await T('ace')
    expect((await play(t, 'phishing')).end).toEqual({ percent: 100, passed: true })
    const list = (await api.call('GET', '/missions', t)).data
    expect(list.find((m: { id: string }) => m.id === 'phishing')).toMatchObject({ best: 100, passed: true, items: 6 })
    expect(list.find((m: { id: string }) => m.id === 'rsa')).toMatchObject({ best: null, passed: false })
  })

  it('counts one answer per item, even when two arrive together', async () => {
    const t = await T('double')
    const { data } = await api.call('POST', '/missions/rsa/attempts', t)
    const send = (value: number) => api.call('POST', `/attempts/${data.attemptId}/answers`, t, { itemId: 'rsa-1', answer: { value } })
    const both = await Promise.all([send(16), send(55)])
    expect(both.map((r) => r.status).sort()).toEqual([200, 409])
    expect((await api.call('POST', '/missions/rsa/attempts', t)).data).toMatchObject({ attemptId: data.attemptId, done: [{ itemId: 'rsa-1' }] })
  })

  it('refuses another player’s attempt, an item from another mission, and a wrong shape', async () => {
    const [mine, thief] = [await T('owner'), await T('thief')]
    const { attemptId } = (await api.call('POST', '/missions/rsa/attempts', mine)).data
    const path = `/attempts/${attemptId}/answers`
    expect((await api.call('POST', path, thief, { itemId: 'rsa-1', answer: { value: 55 } })).status).toBe(404)
    expect((await api.call('POST', path, mine, { itemId: 'login-1', answer: { tiles: [] } })).status).toBe(404)
    expect((await api.call('POST', path, mine, { itemId: 'rsa-1', answer: { value: '55' } })).status).toBe(400)
    expect((await api.call('POST', path, mine, { itemId: 'rsa-1', answer: { value: 55, points: 999 } })).status).toBe(400)
    expect((await api.call('POST', path, mine, '{not json')).status).toBe(400)
  })
})

describe('certificates', () => {
  it('are signed only after every mission, and anyone can check them', async () => {
    const t = await T('graduate')
    for (const m of ['phishing', 'login', 'rsa']) await play(t, m)
    expect((await api.call('POST', '/certificates', t)).data).toEqual({ error: 'missions_left' })
    await play(t, 'incident')
    const cert = (await api.call('POST', '/certificates', t)).data
    expect((await api.call('POST', '/certificates', t)).data.code).toBe(cert.code)

    const { sign } = (await api.call('GET', '/keys')).data
    const shown = (await api.call('GET', `/verify/${cert.code.toLowerCase()}`)).data
    expect(JSON.parse(shown.payload)).toMatchObject({ name: 'Aina', code: cert.code })
    expect(await verifyText(sign.jwk, shown.payload, shown.signature)).toBe(true)
    // One changed letter, and the signature no longer fits.
    expect(await verifyText(sign.jwk, shown.payload.replace('Aina', 'Aini'), shown.signature)).toBe(false)
  })

  it('publishes only the public halves of the keys', async () => {
    const { data } = await api.call('GET', '/keys')
    for (const k of [data.sign, data.box]) expect(Object.keys(k.jwk).sort()).toEqual(['e', 'ext', 'kty', 'n'])
  })
})

describe('reports', () => {
  const words = { title: 'Fake parcel SMS', details: 'They asked for my card number.' }
  const sealed = async (body: unknown, user: string) => seal((await api.call('GET', '/keys')).data.box, body, user)

  it('can be made, read, changed and deleted by their owner alone', async () => {
    const [mine, thief] = [await T('rep-1'), await T('rep-2')]
    const made = await api.call('POST', '/reports', mine, { category: 'scam', sealed: await sealed(words, 'rep-1') })
    expect(made.status).toBe(201)
    expect((await api.call('GET', '/reports', mine)).data[0].body).toEqual(words)
    const path = `/reports/${made.data.id}`
    const change = { category: 'phishing', sealed: await sealed({ ...words, title: 'Edited' }, 'rep-1') }
    expect((await api.call('GET', '/reports', thief)).data).toEqual([])
    expect((await api.call('PUT', path, thief, change)).status).toBe(404)
    expect((await api.call('DELETE', path, thief)).status).toBe(404)
    expect((await api.call('PUT', path, mine, change)).data).toMatchObject({ category: 'phishing', body: { title: 'Edited' } })
    expect((await api.call('DELETE', path, mine)).status).toBe(204)
    expect((await api.call('GET', '/reports', mine)).data).toEqual([])
  })

  it('are stored as ciphertext', async () => {
    await api.call('POST', '/reports', await T('rep-3'), { category: 'scam', sealed: await sealed(words, 'rep-3') })
    const row = await api.env.DB.prepare('select * from reports where player_id = ?').bind('rep-3').first()
    expect(JSON.stringify(row)).not.toMatch(/parcel|card number/i)
  })

  it('refuse a seal that was changed, copied from another player, or holds something else', async () => {
    const t = await T('rep-4')
    const good = await sealed(words, 'rep-4')
    const flipped = { ...good, ciphertext: (good.ciphertext[0] === 'A' ? 'B' : 'A') + good.ciphertext.slice(1) }
    for (const s of [flipped, await sealed(words, 'rep-1'), await sealed({ title: 'x' }, 'rep-4'), await sealed({ ...words, details: 'x'.repeat(2001) }, 'rep-4')])
      expect((await api.call('POST', '/reports', t, { category: 'scam', sealed: s })).status).toBe(400)
  })

  it('store SQL and HTML as plain words', async () => {
    const t = await T('rep-5')
    const nasty = { title: "'); drop table reports; --", details: '<img src=x onerror=alert(1)>' }
    await api.call('POST', '/reports', t, { category: 'other', sealed: await sealed(nasty, 'rep-5') })
    expect((await api.call('GET', '/reports', t)).data[0].body).toEqual(nasty)
    expect((await api.call('GET', `/reports`, t)).status).toBe(200)
  })

  it('can’t be found by an injected id', async () => {
    const t = await T('rep-6')
    expect((await api.call('DELETE', `/reports/${encodeURIComponent("x' or '1'='1")}`, t)).status).toBe(404)
    const left = await api.env.DB.prepare('select count(*) as n from reports').first<{ n: number }>()
    expect(left!.n).toBeGreaterThan(0)
  })
})

describe('feedback', () => {
  const YEAR = new Date().getFullYear()
  const sealed = async (words: unknown, user: string) => seal((await api.call('GET', '/keys')).data.box, words, user)
  const note = { category: 'like', rating: 5, preset: 'f01', sealed: null as unknown, screen: '/world', device: 'Windows 1280x720', version: 'abc1234' }
  const typed = async (user: string, text: string) => ({ ...note, category: 'bug', rating: null, preset: null, sealed: await sealed({ text }, user) })
  const player = async (id: string, age?: number) => {
    if (age !== undefined) api.state.born.set(id, YEAR - age)
    return T(id)
  }

  it('takes stars and a ready-made sentence from anyone, but typed words only from 13 up', async () => {
    const [child, unknown, teen] = [await player('fb-child', 9), await player('fb-unknown'), await player('fb-teen', 15)]
    for (const t of [child, unknown, teen]) expect((await api.call('POST', '/feedback', t, note)).status).toBe(201)
    expect((await api.call('POST', '/feedback', child, await typed('fb-child', 'my game broke'))).data).toEqual({ error: 'presets_only' })
    expect((await api.call('POST', '/feedback', unknown, await typed('fb-unknown', 'my game broke'))).status).toBe(403)
    expect((await api.call('POST', '/feedback', teen, await typed('fb-teen', 'The boat ride froze'))).status).toBe(201)
  })

  it('refuses contact details, too many words, an empty note and unknown choices', async () => {
    const t = await player('fb-rules', 20)
    const send = async (json: unknown) => (await api.call('POST', '/feedback', t, json)).data.error
    for (const text of ['call me 012-345 6789', '0123456789', 'mail me at someone@example.com', 'ali @ gmail . com']) expect(await send(await typed('fb-rules', text))).toBe('no_contact')
    for (const text of ['x'.repeat(501), '   ']) expect(await send(await typed('fb-rules', text))).toBe('bad_input')
    expect(await send({ ...note, rating: null, preset: null })).toBe('bad_input')
    for (const bad of [{ category: 'nonsense' }, { rating: 6 }, { rating: 0 }, { preset: 'f13' }, { ageBand: 'adult' }]) expect(await send({ ...note, ...bad })).toBe('bad_input')
    expect(await send(await typed('someone-else', 'sealed for another player'))).toBe('bad_input')
    // Numbers a player would really write are fine.
    expect((await api.call('POST', '/feedback', t, await typed('fb-rules', 'I lost 250 gold on level 12'))).status).toBe(201)
  })

  it('takes five an hour from one player', async () => {
    const t = await player('fb-many', 20)
    for (let i = 0; i < 5; i++) expect((await api.call('POST', '/feedback', t, note)).status).toBe(201)
    expect(await api.call('POST', '/feedback', t, note)).toMatchObject({ status: 429, data: { error: 'too_many' } })
    api.state.now += 61 * 60_000
    expect((await api.call('POST', '/feedback', await T('fb-many', { session: 'later' }), note)).status).toBe(201)
  })

  it('is stored encrypted, and read and closed only by admins and moderators, who never see who sent it', async () => {
    const t = await player('fb-secret', 16)
    await api.call('POST', '/feedback', t, await typed('fb-secret', 'The lantern quest is stuck'))
    const row = await api.env.DB.prepare('select * from feedback where player_id = ?').bind('fb-secret').first<{ id: number }>()
    expect(JSON.stringify(row)).not.toMatch(/lantern|stuck/i)
    for (const [m, p] of [['GET', '/feedback'], ['POST', `/feedback/${row!.id}/done`]]) expect((await api.call(m, p, t)).status).toBe(403)

    api.state.moderators.add('fb-mod')
    const mod = await T('fb-mod')
    const inbox = (await api.call('GET', '/feedback', mod)).data as Record<string, unknown>[]
    const item = inbox.find((f) => f.id === row!.id)!
    expect(item).toMatchObject({ category: 'bug', body: 'The lantern quest is stuck', ageBand: 'teen', screen: '/world', appVersion: 'abc1234' })
    expect(JSON.stringify(inbox)).not.toMatch(/fb-secret|playerId/)
    expect(inbox.length).toBeLessThanOrEqual(20)
    expect((await api.call('POST', `/feedback/${row!.id}/done`, mod)).status).toBe(204)
    expect((await api.call('GET', '/feedback', mod)).data.some((f: { id: number }) => f.id === row!.id)).toBe(false)
    for (const id of ['999999', 'abc', '1%20or%201=1']) expect((await api.call('POST', `/feedback/${id}/done`, mod)).status).toBe(404)
    // A moderator reads feedback, and nothing else an admin can.
    expect((await api.call('GET', '/admin/reports', mod)).status).toBe(403)
  })
})

describe('friend chat', () => {
  // The game's own database decides who is friends with whom and who may type; this stands in for it.
  type Level = 'typed' | 'phrases' | 'none'
  const pub = (user: string) => `00000000-0000-4000-8000-${[...user].map((c) => c.charCodeAt(0).toString(16)).join('').slice(-12).padStart(12, '0')}`
  const level = new Map<string, Level>()
  const friends = new Set<string>()
  const refused = { text: null as string | null, report: null as string | null }
  const reported: unknown[] = []
  const pair = (a: string, b: string) => [a, b].sort().join('+')
  const lvl = (u: string) => level.get(u) ?? 'typed'
  const both = (a: string, b: string): Level => ([lvl(a), lvl(b)].includes('none') ? 'none' : [lvl(a), lvl(b)].includes('phrases') ? 'phrases' : 'typed')
  beforeAll(() => {
    api.state.rpc = {
      my_room_card: (u) => ({ public_id: pub(u), name: u }),
      my_friends: (u) => ({
        rights: { can_chat: lvl(u) !== 'none', can_type: lvl(u) === 'typed' },
        friends: [...friends].map((p) => p.split('+')).filter((p) => p.includes(u)).map(([a, b]) => (a === u ? b : a)).map((o) => ({ public_id: pub(o), chat: both(u, o) })),
      }),
      text_ok: () => refused.text,
      report_player: (u, args) => {
        if (refused.report) throw new Error(`rpc/report_player: 400 ${refused.report}`)
        reported.push([u, args])
        return null
      },
    }
  })
  afterAll(() => void (api.state.rpc = {}))
  const befriend = (a: string, b: string) => void friends.add(pair(a, b))
  const say = async (from: string, to: string, m: unknown) => api.call('POST', `/chat/${pub(to)}`, await T(from), m)
  const read = async (me: string, other: string) => (await api.call('GET', `/chat/${pub(other)}`, await T(me))).data
  const unread = async (me: string) => (await api.call('GET', '/chat/unread', await T(me))).data

  it('carries words and ready-made phrases between two friends, and counts what is not read yet', async () => {
    befriend('ca', 'cb')
    expect(await say('ca', 'cb', { body: '  Study later?  ' })).toMatchObject({ status: 201, data: { mine: true, phrase: null, body: 'Study later?' } })
    expect((await say('ca', 'cb', { phrase: 'f01' })).status).toBe(201)
    expect(await unread('cb')).toEqual({ [pub('ca')]: 2 })
    expect(await unread('ca')).toEqual({})
    expect(await read('cb', 'ca')).toMatchObject([{ mine: false, phrase: null, body: 'Study later?' }, { mine: false, phrase: 'f01', body: null }])
    expect(await unread('cb')).toEqual({})
    // The answer goes into the same chat, whoever started it.
    await say('cb', 'ca', { body: 'Yes!' })
    expect((await read('ca', 'cb')).map((m: { mine: boolean; body: string }) => [m.mine, m.body])).toEqual([[true, 'Study later?'], [true, null], [false, 'Yes!']])
    expect((await api.env.DB.prepare('select count(*) as n from chats where ? in (member_a, member_b)').bind(pub('ca')).first<{ n: number }>())!.n).toBe(1)
  })

  it('is closed to everyone who is not the friend', async () => {
    befriend('ca', 'cb')
    expect((await say('cz', 'ca', { phrase: 'f01' })).data).toEqual({ error: 'not_friends' })
    expect((await api.call('GET', `/chat/${pub('ca')}`, await T('cz'))).data).toEqual({ error: 'not_friends' })
    expect((await api.call('GET', '/chat/not-an-id', await T('ca'))).status).toBe(404)
    expect((await api.call('GET', `/chat/${pub('ca')}`)).status).toBe(401)
    // No longer friends, or blocked: the chat closes at once, for both.
    friends.delete(pair('ca', 'cb'))
    for (const [me, other] of [['ca', 'cb'], ['cb', 'ca']]) expect((await api.call('GET', `/chat/${pub(other)}`, await T(me))).status).toBe(404)
  })

  it('lets an under-13, and anyone writing to one, send ready-made phrases only', async () => {
    level.set('ckid', 'phrases')
    befriend('ckid', 'cteen')
    for (const [from, to] of [['ckid', 'cteen'], ['cteen', 'ckid']]) {
      expect(await say(from, to, { body: 'hello' })).toMatchObject({ status: 403, data: { error: 'phrases_only' } })
      expect((await say(from, to, { phrase: 'p20' })).status).toBe(201)
    }
    // Typed while both could type, then a birth year is put right: the child never sees the typed words.
    level.set('cwas', 'typed')
    befriend('cwas', 'cteen')
    await say('cteen', 'cwas', { body: 'typed words' })
    await say('cteen', 'cwas', { phrase: 'f02' })
    level.set('cwas', 'phrases')
    expect(await read('cwas', 'cteen')).toMatchObject([{ phrase: 'f02', body: null }])
  })

  it('says which of the two has chat turned off', async () => {
    befriend('coff', 'con')
    level.set('coff', 'none')
    expect((await say('coff', 'con', { phrase: 'f01' })).data).toEqual({ error: 'cant_chat' })
    expect((await say('con', 'coff', { phrase: 'f01' })).data).toEqual({ error: 'friend_cant' })
  })

  it('refuses bad words, unknown phrases, long texts and anything but one of the two', async () => {
    befriend('ca', 'cb')
    refused.text = 'phone'
    expect((await say('ca', 'cb', { body: 'call me 012 345 6789' })).data).toEqual({ error: 'not_allowed' })
    refused.text = null
    for (const bad of [{}, { phrase: 'f01', body: 'both' }, { phrase: 'f09' }, { phrase: 'p21' }, { body: '   ' }, { body: 'x'.repeat(201) }, { phrase: 'f01', from: 'someone' }]) expect((await say('ca', 'cb', bad)).data).toEqual({ error: 'bad_input' })
  })

  it('takes 10 messages a minute and 300 a day, and keeps them 30 days', async () => {
    befriend('cfast', 'cb')
    befriend('cold1', 'cold2')
    await say('cold1', 'cold2', { phrase: 'f01' })
    for (let i = 0; i < 10; i++) expect((await say('cfast', 'cb', { phrase: 'f01' })).status).toBe(201)
    expect(await say('cfast', 'cb', { phrase: 'f01' })).toMatchObject({ status: 429, data: { error: 'slow_down' } })
    await api.env.DB.prepare("with recursive n(i) as (select 1 union all select i + 1 from n where i < 290) insert into chat_messages (chat_id, sender_id, phrase, created_at) select (select chat_id from chat_messages where sender_id = 'cfast' limit 1), 'cfast', 'f02', ? from n").bind(api.state.now - 3_600_000).run()
    api.state.now += 61_000
    expect(await say('cfast', 'cb', { phrase: 'f01' })).toMatchObject({ status: 429, data: { error: 'too_many' } })
    api.state.now += 31 * 86_400_000
    const later = await T('cfast', { session: 'cfast-later' })
    expect((await api.call('POST', `/chat/${pub('cb')}`, later, { phrase: 'f03' })).status).toBe(201)
    expect((await api.call('GET', `/chat/${pub('cb')}`, later)).data).toMatchObject([{ phrase: 'f03' }])
    // Also in a chat where nobody writes any more.
    expect((await api.env.DB.prepare("select count(*) as n from chat_messages where sender_id = 'cold1'").first<{ n: number }>())!.n).toBe(0)
  })

  it('stores words only encrypted, with a key for each pair that only the RSA key opens', async () => {
    befriend('cs1', 'cs2')
    befriend('cs1', 'cs3')
    await say('cs1', 'cs2', { body: 'the lantern is behind the waterfall' })
    await say('cs1', 'cs3', { body: 'the lantern is behind the waterfall' })
    const all = async (sql: string) => (await api.env.DB.prepare(sql).all()).results as Record<string, string>[]
    const lines = await all("select * from chat_messages where sender_id = 'cs1' order by id")
    expect(JSON.stringify(lines)).not.toMatch(/lantern|waterfall/)
    expect(lines[0].sealed).not.toBe(lines[1].sealed)
    const keys = await all('select distinct wrapped_key from chats')
    expect(keys.length).toBe((await all('select id from chats')).length)
    // Moved into another chat, or under another name, the words don't open.
    await api.env.DB.prepare('update chat_messages set chat_id = ? where id = ?').bind(lines[1].chat_id, lines[0].id).run()
    expect((await read('cs1', 'cs3')).map((m: { body: string | null }) => m.body)).toEqual([null, 'the lantern is behind the waterfall'])
  })

  it('a reported message disappears for the reader, counts as a report, and is shown to staff only', async () => {
    befriend('cr1', 'cr2')
    await say('cr2', 'cr1', { body: 'something mean' })
    const [line] = await read('cr1', 'cr2')
    const report = async (user: string, id: unknown) => api.call('POST', `/chat/messages/${id}/report`, await T(user))
    for (const [user, id] of [['cr2', line.id], ['cz', line.id], ['cr1', 999_999], ['cr1', 'abc']]) expect((await report(user as string, id)).status).toBe(404)
    refused.report = 'Too many reports today'
    expect(await report('cr1', line.id)).toMatchObject({ status: 429, data: { error: 'too_many_reports' } })
    expect(await read('cr1', 'cr2')).toHaveLength(1)
    refused.report = null
    expect((await report('cr1', line.id)).status).toBe(204)
    expect(reported).toEqual([['cr1', { p_public_id: pub('cr2'), p_reason: 'bad_behaviour', p_place: 'friend_chat' }]])
    expect(await read('cr1', 'cr2')).toEqual([])
    expect(await read('cr2', 'cr1')).toHaveLength(1)

    expect((await api.call('GET', '/chat/reported', await T('cr1'))).status).toBe(403)
    api.state.moderators.add('chat-mod')
    const shown = (await api.call('GET', '/chat/reported', await T('chat-mod'))).data
    expect(shown).toMatchObject([{ id: line.id, sender: pub('cr2'), phrase: null, body: 'something mean' }])
    expect(JSON.stringify(shown)).not.toMatch(/cr1|cr2/)
  })
})

describe('teacher classes', () => {
  // The game's own database keeps the battles, the parents and the question topics; this stands in for it.
  type Quest = { id: string; topic: string; since: string; due_on: string }
  const approved = new Set<string>()
  const needsParent = new Set<string>()
  const children = new Map<string, string[]>()
  const right = new Map<string, number>()
  const asked: [string, Quest[]][] = []
  const DAY = 86_400_000
  const day = (n: number) => new Date(api.state.now + n * DAY).toISOString().slice(0, 10)
  const week = { of: '' }
  beforeAll(() => {
    api.state.rpc = {
      my_guardian: (u) => ({ status: !needsParent.has(u) ? 'not_needed' : approved.has(u) ? 'approved' : 'none' }),
      my_children: (u) => (children.get(u) ?? []).map((child_id) => ({ child_id, name: child_id })),
      quest_catalog: () => [{ subject: 'cybersecurity', topic: 'Phishing', questions: 9, curriculum: null, max_tp: 4 }, { subject: 'cybersecurity', topic: 'Passwords', questions: 9, curriculum: null, max_tp: null }],
      my_class_learning: (u, { p_quests }) => {
        const quests = p_quests as Quest[]
        asked.push([u, quests])
        return { name: `Hero ${u}`, today: day(0), week: week.of, days: 2, questions: 12, correct: 9, quests: quests.map((q) => ({ id: q.id, island: 'firewall_isle', progress: right.get(`${u}/${q.topic}`) ?? 0 })) }
      },
    }
  })
  beforeEach(() => {
    // Wednesday, so that "this week" is the same week a day earlier and later.
    api.state.now = Date.UTC(2027, 0, 13, 9)
    week.of = '2027-01-11'
  })
  afterAll(() => void (api.state.rpc = {}))

  const teacher = async (id: string) => {
    api.state.born.set(id, 1985)
    return T(id)
  }
  const create = async (t: string, name = '6 Bestari', school: string | null = 'SK Taman') => (await api.call('POST', '/classes', t, { name, school })).data as { id: string; code: string }
  const join = async (u: string, code: string) => api.call('POST', '/classes/joined', await T(u), { code })
  const mine = async (u: string) => (await api.call('GET', '/classes/joined', await T(u))).data
  const quest = (o: object = {}) => ({ subject: 'cybersecurity', topic: 'Phishing', tp: null, target: 10, due: day(7), ...o })
  const report = async (t: string, id: string) => (await api.call('GET', `/classes/${id}/report`, t)).data

  it('is made by an adult with an account only, with a code that is easy to read', async () => {
    const t = await teacher('kt1')
    const made = await api.call('POST', '/classes', t, { name: ' 6 Bestari ', school: null })
    expect(made.status).toBe(201)
    expect(made.data.code).toMatch(/^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/)
    expect((await api.call('GET', '/classes', t)).data).toEqual([{ id: made.data.id, name: '6 Bestari', school: null, code: made.data.code, members: 0 }])
    api.state.born.set('kteen', 2012)
    api.state.born.set('kguest', 1985)
    for (const who of [await T('kteen'), await T('kunknown'), await T('kguest', { guest: true })]) expect(await api.call('POST', '/classes', who, { name: 'Mine', school: null })).toMatchObject({ status: 403, data: { error: 'teacher_account' } })
    for (const bad of [{ name: 'x', school: null }, { name: 'x'.repeat(41), school: null }, { name: 'Fine', school: 'y' }, { name: 'Fine', school: null, teacherId: 'kt2' }]) expect((await api.call('POST', '/classes', t, bad)).data).toEqual({ error: 'bad_input' })
  })

  it('a student joins with the code, however it is typed, and the teacher sees their learning', async () => {
    const t = await teacher('kt2')
    const { id, code } = await create(t)
    expect((await join('ks1', 'ZZZZ-ZZZZ')).data).toEqual({ error: 'bad_code' })
    expect((await join('kt2', code)).data).toEqual({ error: 'own_class' })
    expect(await join('ks1', ` ${code.toLowerCase().replace('-', ' ')} `)).toMatchObject({ status: 201, data: { class_id: id, name: '6 Bestari' } })
    await join('ks1', code)
    expect((await api.call('GET', '/classes', t)).data[0].members).toBe(1)

    const { data: made } = await api.call('POST', `/classes/${id}/quests`, t, quest({ target: 5 }))
    right.set('ks1/Phishing', 6)
    expect(await mine('ks1')).toEqual([{ class_id: id, name: '6 Bestari', school: 'SK Taman', quests: [{ id: made.id, subject: 'cybersecurity', topic: 'Phishing', tp: null, target: 5, due_on: day(7), island: 'firewall_isle', progress: 6 }] }])
    // Only answers since the quest was set count: the game is told when that was.
    expect(asked.at(-1)).toMatchObject(['ks1', [{ id: made.id, since: new Date(api.state.now), due_on: day(7) }]])
    await join('ks2', code)
    expect(await report(t, id)).toEqual({
      quests: [{ id: made.id, subject: 'cybersecurity', topic: 'Phishing', tp: null, target: 5, due_on: day(7), finished: 1 }],
      students: [
        { student_id: 'ks1', name: 'Hero ks1', days: 2, questions: 12, correct: 9, quests: [{ quest_id: made.id, progress: 6 }] },
        { student_id: 'ks2', name: null, days: 0, questions: 0, correct: 0, quests: [{ quest_id: made.id, progress: 0 }] },
      ],
    })
  })

  it('last week\'s totals are not shown as this week\'s', async () => {
    const t = await teacher('kt3')
    const { id, code } = await create(t)
    await join('ks3', code)
    await mine('ks3')
    expect((await report(t, id)).students[0]).toMatchObject({ days: 2, questions: 12, correct: 9 })
    api.state.now = Date.UTC(2027, 0, 17, 23, 59)
    expect((await report(await T('kt3', { session: 'kt3-sunday' }), id)).students[0].questions).toBe(12)
    api.state.now = Date.UTC(2027, 0, 18, 0, 1)
    expect((await report(await T('kt3', { session: 'kt3-monday' }), id)).students[0]).toMatchObject({ name: 'Hero ks3', days: 0, questions: 0, correct: 0 })
  })

  it('under 18, only with a parent\'s approval; without it any more, out of every class', async () => {
    const t = await teacher('kt4')
    const { id, code } = await create(t)
    needsParent.add('kchild')
    expect(await join('kchild', code)).toMatchObject({ status: 403, data: { error: 'needs_parent' } })
    approved.add('kchild')
    expect((await join('kchild', code)).status).toBe(201)
    expect(await mine('kchild')).toHaveLength(1)
    approved.delete('kchild')
    expect(await mine('kchild')).toEqual([])
    expect((await report(t, id)).students).toEqual([])
    // The game no longer asks the topics of a class they have left.
    expect(asked.at(-1)).toEqual(['kchild', []])
  })

  it('a quest needs questions, 5 to 30 answers and a day to come; old ones leave the list', async () => {
    const t = await teacher('kt5')
    const { id, code } = await create(t)
    const set = async (o: object) => (await api.call('POST', `/classes/${id}/quests`, t, quest(o))).data
    expect(await set({ topic: 'Cooking' })).toEqual({ error: 'no_questions' })
    expect(await set({ tp: 5 })).toEqual({ error: 'no_questions' })
    expect(await set({ topic: 'Passwords', tp: 1 })).toEqual({ error: 'no_questions' })
    expect(await set({ target: 4 })).toEqual({ error: 'bad_target' })
    expect(await set({ target: 31 })).toEqual({ error: 'bad_target' })
    expect(await set({ due: day(-1) })).toEqual({ error: 'past_due' })
    for (const bad of [{ due: 'soon' }, { due: '2027-02-30' }, { tp: 7 }, { target: 5.5 }, { classId: 'other' }]) expect(await set(bad)).toEqual({ error: 'bad_input' })
    const { id: today } = await set({ due: day(0), tp: 4 })
    const { id: later } = await set({ due: day(3) })
    await join('ks5', code)
    expect((await mine('ks5'))[0].quests.map((q: Quest) => q.id)).toEqual([today, later])
    // The day after: closed for the student, still shown to the teacher for a week.
    api.state.now += DAY
    const t2 = await T('kt5', { session: 'kt5-next' })
    expect((await api.call('GET', '/classes/joined', await T('ks5', { session: 'ks5-next' }))).data[0].quests.map((q: Quest) => q.id)).toEqual([later])
    expect((await report(t2, id)).quests.map((q: Quest) => q.id)).toEqual([today, later])
    api.state.now += 7 * DAY
    expect((await report(await T('kt5', { session: 'kt5-week' }), id)).quests.map((q: Quest) => q.id)).toEqual([later])
  })

  it('counts many quests at once, and again when there is more progress', async () => {
    const t = await teacher('kt6')
    const { id, code } = await create(t)
    const ids = Array.from({ length: 45 }, (_, i) => `many-${i}`)
    for (const q of ids) await api.env.DB.prepare("insert into class_quests (id, class_id, subject, topic, target, due_on) values (?, ?, 'cybersecurity', 'Phishing', 10, ?)").bind(q, id, day(2)).run()
    await join('ks6', code)
    for (const n of [3, 10]) {
      right.set('ks6/Phishing', n)
      expect((await mine('ks6'))[0].quests).toHaveLength(45)
      const r = await report(t, id)
      expect(new Set(r.students[0].quests.map((q: { progress: number }) => q.progress))).toEqual(new Set([n]))
      expect(r.quests.filter((q: { finished: number }) => q.finished === 1)).toHaveLength(n === 10 ? 45 : 0)
    }
  })

  it('is closed to every other teacher, and to its own students', async () => {
    const t = await teacher('kt7')
    const { id, code } = await create(t)
    await join('ks7', code)
    const { data: q } = await api.call('POST', `/classes/${id}/quests`, t, quest())
    for (const other of [await teacher('kt8'), await T('ks7')]) {
      for (const [m, p, b] of [['GET', `/classes/${id}/report`], ['DELETE', `/classes/${id}`], ['POST', `/classes/${id}/quests`, quest()], ['DELETE', `/classes/${id}/quests/${q.id}`], ['DELETE', `/classes/${id}/students/ks7`]] as const) expect([m, p, (await api.call(m, p, other, b)).status]).toEqual([m, p, 404])
      expect((await api.call('GET', '/classes', other)).data).toEqual([])
    }
    // Nor can a teacher reach into another class through their own.
    const { id: theirs } = await create(await T('kt8'))
    for (const p of [`quests/${q.id}`, 'students/ks7']) await api.call('DELETE', `/classes/${theirs}/${p}`, await T('kt8'))
    expect(await report(t, id)).toMatchObject({ quests: [{ id: q.id }], students: [{ student_id: 'ks7' }] })
    for (const p of ['/classes', '/classes/joined', `/classes/${id}/report`]) expect((await api.call('GET', p)).status).toBe(401)
  })

  it('leaving, being taken out, deleting a quest and closing the class all take the numbers away too', async () => {
    const t = await teacher('kt9')
    const { id, code } = await create(t)
    const { data: q } = await api.call('POST', `/classes/${id}/quests`, t, quest())
    const left = async () => (await api.env.DB.prepare('select (select count(*) from class_members where class_id = ?1) as m, (select count(*) from quest_progress where class_id = ?1) as p').bind(id).first<{ m: number; p: number }>())!
    for (const s of ['ks9', 'ks10', 'ks11']) {
      await join(s, code)
      await mine(s)
    }
    expect(await left()).toEqual({ m: 3, p: 3 })
    expect((await api.call('DELETE', `/classes/joined/${id}`, await T('ks9'))).status).toBe(204)
    expect((await api.call('DELETE', `/classes/${id}/students/ks10`, t)).status).toBe(204)
    expect(await left()).toEqual({ m: 1, p: 1 })
    await api.call('DELETE', `/classes/${id}/quests/${q.id}`, t)
    expect(await left()).toEqual({ m: 1, p: 0 })
    expect((await api.call('DELETE', `/classes/${id}`, t)).status).toBe(204)
    expect(await left()).toEqual({ m: 0, p: 0 })
    expect((await api.call('GET', '/classes', t)).data).toEqual([])
    expect((await join('ks9', code)).data).toEqual({ error: 'bad_code' })
  })

  it('a parent sees and ends their own child\'s classes, nobody else\'s', async () => {
    const t = await teacher('kt12')
    const [a, b] = [await create(t, 'Maths'), await create(t, 'Science')]
    children.set('kmum', ['kkid'])
    for (const k of [a, b]) for (const s of ['kkid', 'kother']) await join(s, k.code)
    const mum = await T('kmum')
    expect((await api.call('GET', '/classes/child/kkid', mum)).data).toMatchObject([{ class_id: a.id, name: 'Maths', school: 'SK Taman' }, { class_id: b.id }])
    for (const [m, p] of [['GET', '/classes/child/kother'], ['DELETE', '/classes/child/kother'], ['DELETE', `/classes/child/kother/${a.id}`]] as const) expect((await api.call(m, p, mum)).status).toBe(404)
    await api.call('DELETE', `/classes/child/kkid/${a.id}`, mum)
    expect((await api.call('GET', '/classes/child/kkid', mum)).data).toMatchObject([{ class_id: b.id }])
    await api.call('DELETE', '/classes/child/kkid', mum)
    expect((await api.call('GET', '/classes/child/kkid', mum)).data).toEqual([])
    expect((await api.call('GET', '/classes', t)).data.map((k: { members: number }) => k.members)).toEqual([1, 1])
    const log = (await api.env.DB.prepare("select action, target from audit_logs where actor_id in ('kmum', 'kkid') order by id").all()).results
    expect(log).toEqual([{ action: 'class.join', target: a.id }, { action: 'class.join', target: b.id }, { action: 'class.remove_child', target: 'kkid' }, { action: 'class.remove_child', target: 'kkid' }])
  })
})

describe('admin', () => {
  it('is closed to players on every route', async () => {
    const t = await T('player-x')
    for (const [m, p] of [['GET', '/admin/stats'], ['GET', '/admin/missions'], ['POST', '/admin/missions'], ['DELETE', '/admin/missions/rsa'], ['PUT', '/admin/items/rsa-1'], ['GET', '/admin/reports'], ['GET', '/admin/audit']] as const)
      expect([p, (await api.call(m, p, t)).status]).toEqual([p, 403])
  })

  it('creates, changes and deletes a mission with its items, and logs it', async () => {
    api.state.admins.add('boss')
    const t = await T('boss')
    const m = { title: 'Wi-Fi Trap', summary: 'Free Wi-Fi', position: 9, passPercent: 50, active: false }
    expect((await api.call('POST', '/admin/missions', t, { id: 'wifi', ...m })).status).toBe(201)
    expect((await api.call('POST', '/admin/missions', t, { id: 'wifi', ...m })).status).toBe(409)
    const item = { position: 1, kind: 'pick', payload: { prompt: 'Safe?', options: [{ id: 'o1', text: 'Yes' }, { id: 'o2', text: 'No' }], many: false }, answerKey: { picked: ['o2'] }, explanation: 'Because' }
    const made = await api.call('POST', '/admin/missions/wifi/items', t, item)
    expect(made.status).toBe(201)
    expect((await api.call('PUT', `/admin/items/${made.data.id}`, t, { ...item, answerKey: { picked: ['o7'] } })).status).toBe(400)
    // Hidden from players until it is switched on.
    expect((await api.call('POST', '/missions/wifi/attempts', await T('early'))).status).toBe(404)
    expect((await api.call('PUT', '/admin/missions/wifi', t, { ...m, active: true })).status).toBe(200)
    expect((await play(await T('early'), 'wifi', () => ({ picked: ['o2'] }))).end).toEqual({ percent: 100, passed: true })
    expect((await api.call('DELETE', '/admin/missions/wifi', t)).status).toBe(204)
    const left = await api.env.DB.prepare("select count(*) as n from mission_items where mission_id = 'wifi'").first<{ n: number }>()
    expect(left!.n).toBe(0)
    const actions = (await api.call('GET', '/admin/audit', t)).data.map((l: { action: string }) => l.action)
    expect(actions).toEqual(expect.arrayContaining(['mission.create', 'item.create', 'mission.update', 'mission.delete']))
  })

  it('moves a report along, after which its writer can’t change it', async () => {
    api.state.admins.add('boss')
    const [boss, kid] = [await T('boss'), await T('rep-7')]
    const box = (await api.call('GET', '/keys')).data.box
    const input = { category: 'bullying', sealed: await seal(box, { title: 'Mean chat', details: 'Details' }, 'rep-7') }
    const { id } = (await api.call('POST', '/reports', kid, input)).data
    expect((await api.call('PATCH', `/admin/reports/${id}`, boss, { status: 'reviewing' })).data).toMatchObject({ status: 'reviewing', body: { title: 'Mean chat' } })
    expect((await api.call('PUT', `/reports/${id}`, kid, input)).data).toEqual({ error: 'being_reviewed' })
  })

  it('shows admins the open reports first, 20 at a time', async () => {
    api.state.admins.add('boss')
    const [boss, kids] = [await T('boss'), [await T('rep-8'), await T('rep-9')]]
    const box = (await api.call('GET', '/keys')).data.box
    let newest = ''
    for (let i = 0; i < 22; i++) {
      api.state.now += 1000
      const sealed = await seal(box, { title: `Report ${i}`, details: 'Details' }, `rep-${8 + (i % 2)}`)
      newest = (await api.call('POST', '/reports', kids[i % 2], { category: 'scam', sealed })).data.id
    }
    await api.call('PATCH', `/admin/reports/${newest}`, boss, { status: 'closed' })
    const { data } = await api.call('GET', '/admin/reports', boss)
    expect(data).toHaveLength(20)
    expect(data[0].body.title).toBe('Report 20')
    expect(data.map((r: { id: string }) => r.id)).not.toContain(newest)
  })
})

describe('the edge', () => {
  it('answers only the game’s own website', async () => {
    const from = async (Origin: string) => (await api.call('GET', '/health', undefined, undefined, { Origin })).headers.get('Access-Control-Allow-Origin')
    expect(await from('https://game.example')).toBe('https://game.example')
    expect(await from('https://evil.example')).toBeNull()
  })
  it('sends security headers and is never cached', async () => {
    const { headers } = await api.call('GET', '/health')
    expect(headers.get('Content-Security-Policy')).toContain("default-src 'none'")
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(headers.get('Strict-Transport-Security')).toBeTruthy()
    expect(headers.get('Cache-Control')).toBe('no-store')
  })
  it('slows down a flood, and refuses a huge body', async () => {
    const t = await T('flood')
    expect((await api.call('POST', '/reports', t, 'x'.repeat(70_000))).status).toBe(400)
    Object.assign(api.state, { limit: 3, used: 0 })
    const codes = []
    for (let i = 0; i < 5; i++) codes.push((await api.call('GET', '/missions', t)).status)
    expect(codes).toEqual([200, 200, 200, 429, 429])
  })
})
