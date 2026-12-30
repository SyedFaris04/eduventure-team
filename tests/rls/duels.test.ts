import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
// The parent is the owner's admin account from .env.test.local (never committed); its links are removed at the end.
const adminEmail = process.env.TEST_ADMIN_EMAIL
const adminPassword = process.env.TEST_ADMIN_PASSWORD
const year = new Date().getFullYear()

const newClient = () => createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
async function teen() {
  const c = newClient()
  const { error } = await c.auth.signInAnonymously()
  if (error) throw error
  await c.rpc('set_birth_year', { p_year: year - 15 })
  return c
}
type Q = { id: string; type: string; options: { id: string }[] | null }
type Round = { round: number; question: Q | null; my_answer: { correct: boolean } | null; their_answered: boolean; won_by: 'me' | 'them' | null; ended: boolean; reveal: { answer: unknown } | null; starts_in_ms: number }
type Duel = { id: string; kind: string; status: string; me: { lives: number }; opponent: { name: string | null; lives: number } | null; round: Round | null; winner: 'me' | 'them' | 'draw' | null; rating: { before: number; after: number; title: string } | null }
const state = async (c: SupabaseClient, id: string) => {
  const { data, error } = await c.rpc('duel_state', { p_duel: id })
  if (error) throw error
  return data as Duel
}
const err = async (p: PromiseLike<{ error: { message: string } | null }>) => (await p).error?.message ?? null
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** Waits until the round's question is showing (the server holds it back until then). */
async function question(c: SupabaseClient, id: string, round: number) {
  for (let i = 0; i < 40; i++) {
    const s = await state(c, id)
    if (s.round?.round === round && s.round.question) return s
    await wait(Math.max(200, Math.min(1500, s.round?.starts_in_ms ?? 300)))
  }
  throw new Error(`round ${round} never showed`)
}
const wrongChoice = (q: Q) => ({ choice: q.type === 'true_false' ? 'maybe' : 'zzz' })

// Two guest sign-ins only: Supabase limits them per hour (decision #20).
describe.skipIf(!url || !key || !adminEmail || !adminPassword)('duels and the arena (live project)', () => {
  let a: SupabaseClient
  let b: SupabaseClient
  let admin: SupabaseClient
  const ids: string[] = []
  let bPublic = ''

  beforeAll(async () => {
    a = await teen()
    b = await teen()
    admin = newClient()
    const { error } = await admin.auth.signInWithPassword({ email: adminEmail!, password: adminPassword! })
    if (error) throw error
    for (const kid of [a, b]) {
      const { data } = await kid.rpc('request_guardian_code')
      await admin.rpc('approve_child', { p_code: (data as { code: string }).code, p_confirm: true })
      ids.push((await kid.auth.getUser()).data.user!.id)
    }
    const bCode = ((await b.rpc('my_friends')).data as { code: string }).code
    await a.rpc('add_friend', { p_code: bCode })
    const aCode = ((await a.rpc('my_friends')).data as { code: string }).code
    await b.rpc('add_friend', { p_code: aCode })
    bPublic = ((await a.rpc('my_friends')).data as { friends: { public_id: string }[] }).friends[0].public_id
  })
  afterAll(async () => {
    for (const id of ids) await admin.rpc('remove_child', { p_child: id })
  })

  it('a friend challenge: the same question for both, held back until it starts; the first right answer takes a life', async () => {
    const { data, error } = await a.rpc('challenge_friend', { p_public_id: bPublic })
    expect(error).toBeNull()
    const id = (data as { duel_id: string }).duel_id
    expect((await state(a, id)).status).toBe('invited')
    const invites = ((await b.rpc('my_duels')).data as { invites: { duel_id: string }[] }).invites
    expect(invites.map((i) => i.duel_id)).toEqual([id])
    expect(await err(b.rpc('answer_duel_invite', { p_duel: id, p_accept: true }))).toBeNull()

    const sa = await question(a, id, 1)
    const sb = await question(b, id, 1)
    expect(sa.status).toBe('active')
    expect(sa.round!.question!.id).toBe(sb.round!.question!.id)
    expect(sa.round!.question).not.toHaveProperty('answer')
    // B answers wrong first: no life lost, and B can't try again this round.
    expect(((await b.rpc('answer_duel', { p_duel: id, p_round: 1, p_answer: wrongChoice(sb.round!.question!) })).data as { correct: boolean }).correct).toBe(false)
    expect(await err(b.rpc('answer_duel', { p_duel: id, p_round: 1, p_answer: wrongChoice(sb.round!.question!) }))).toMatch(/Already answered/)
    expect((await state(b, id)).me.lives).toBe(3)
    // A also answers wrong: the round ends with nobody hurt, and now the answer is shown.
    await a.rpc('answer_duel', { p_duel: id, p_round: 1, p_answer: wrongChoice(sa.round!.question!) })
    const ended = await state(a, id)
    expect(ended.round).toMatchObject({ round: 1, ended: true, won_by: null })
    expect(ended.round!.reveal).not.toBeNull()
    expect(ended.me.lives).toBe(3)
    expect(ended.opponent!.lives).toBe(3)
    expect(ended.opponent).toHaveProperty('level') // friends see each other's level
    await a.rpc('cancel_duel', { p_duel: id })
  }, 60_000)

  it('only the player beaten to a right answer loses a life; leaving a running duel hands the win to the other', async () => {
    const id = ((await a.rpc('challenge_friend', { p_public_id: bPublic })).data as { duel_id: string }).duel_id
    await b.rpc('answer_duel_invite', { p_duel: id, p_accept: true })
    let livesA = 3
    let livesB = 3
    for (let round = 1; round <= 3; round++) {
      const q = (await question(a, id, round)).round!.question!
      const choices = q.type === 'true_false' ? ['true', 'false'] : (q.options ?? []).map((o) => o.id)
      const ra = (await a.rpc('answer_duel', { p_duel: id, p_round: round, p_answer: { choice: choices[0] } })).data as { correct: boolean }
      if (ra.correct) livesB--
      else {
        const rb = (await b.rpc('answer_duel', { p_duel: id, p_round: round, p_answer: { choice: choices[1] } })).data as { correct: boolean }
        if (rb.correct) livesA--
      }
      const s = await state(a, id)
      expect([s.me.lives, s.opponent!.lives], `round ${round}`).toEqual([livesA, livesB])
      if (s.status === 'done') break
    }
    if ((await state(a, id)).status === 'active') {
      await a.rpc('cancel_duel', { p_duel: id })
      const done = await state(b, id)
      expect(done.status).toBe('done')
      expect(done.winner).toBe('me') // A left a running duel: B wins
      expect(done.rating).toBeNull() // a friend duel is just for fun: no rating
    }
  }, 120_000)

  it('the arena matches two waiting players; nobody waiting means no match, never a made-up opponent', async () => {
    const first = (await a.rpc('join_arena')).data as { duel_id: string; status: string }
    expect(first.status).toBe('waiting')
    expect((await state(a, first.duel_id)).opponent).toBeNull()
    const second = (await b.rpc('join_arena')).data as { duel_id: string; status: string }
    expect(second).toEqual({ duel_id: first.duel_id, status: 'active' })
    const s = await question(a, first.duel_id, 1)
    expect(s.kind).toBe('arena')
    expect(s.opponent).not.toHaveProperty('level') // a stranger's level stays private
    expect(s.opponent!.name === null || typeof s.opponent!.name === 'string').toBe(true)
    // B leaves: A wins and gains rating; the title follows the rating.
    await b.rpc('cancel_duel', { p_duel: first.duel_id })
    const won = await state(a, first.duel_id)
    expect(won.winner).toBe('me')
    expect(won.rating!.after).toBeGreaterThan(won.rating!.before)
    expect(won.rating!.title).toBe('common')
    const lost = await state(b, first.duel_id)
    expect(lost.rating!.after).toBeLessThan(lost.rating!.before)
  }, 60_000)

  it('the weekly leaderboard has only real arena players, with their titles', async () => {
    const board = (await a.rpc('arena_leaderboard')).data as { rows: { name: string | null; title: string; points: number; me: boolean }[]; me: { points: number; title: string; rank: number | null } }
    expect(board.me).toMatchObject({ points: 3, title: 'common' })
    expect(board.rows.find((r) => r.me)).toMatchObject({ points: 3, title: 'common' })
    expect(board.rows.every((r) => ['common', 'intermediate', 'advanced', 'expert', 'master', 'legend'].includes(r.title))).toBe(true)
    for (const t of ['duels', 'duel_rounds', 'arena_ratings', 'arena_weeks']) expect((await a.from(t).select('*')).data ?? []).toEqual([])
  })

  it('practice: a marked robot, no hint of when it will answer, no rating; leaving it just stops', async () => {
    const id = ((await a.rpc('start_practice')).data as { duel_id: string }).duel_id
    expect(((await a.rpc('start_practice')).data as { duel_id: string }).duel_id).toBe(id)
    const s = await state(a, id)
    expect(s).toMatchObject({ kind: 'practice', status: 'active', opponent: { bot: true, name: null, lives: 3 }, rating: null })
    expect(JSON.stringify(s)).not.toMatch(/bot_at|bot_correct/)
    expect(await err(b.rpc('duel_state', { p_duel: id }))).toMatch(/Not your duel/)
    await a.rpc('cancel_duel', { p_duel: id })
    expect((await state(a, id)).status).toBe('cancelled')
    for (const [fn, args] of [['fighter_look', { p_user: ids[1] }], ['duel_mark', { p_duel: id, p_round: 1, p_side: 'a', p_correct: true }]] as const) expect(await err(a.rpc(fn, args)), fn).toMatch(/permission denied/)
  }, 60_000)

  it('rank titles follow the rating', async () => {
    const title = async (r: number) => (await a.rpc('rank_title', { p_rating: r })).data
    expect([await title(1000), await title(1100), await title(1200), await title(1350), await title(1500), await title(1700)]).toEqual(['common', 'intermediate', 'advanced', 'expert', 'master', 'legend'])
  })
})
