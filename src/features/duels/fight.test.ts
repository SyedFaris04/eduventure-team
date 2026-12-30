import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cutLength, HIT, KO } from '../../world3d/arena/cuts'
import type { DuelState } from './duelsApi'

const playSfx = vi.hoisted(() => vi.fn())
vi.mock('../../audio/engine', () => ({ playSfx }))
const { cutOf, onOpening, soundsOf, useFight } = await import('./fight')

const round = { round: 2, ends_in_ms: 9000, question: null, my_answer: null, their_answered: false, won_by: null, ended: false, reveal: null }
const duel = (over: Partial<DuelState> = {}): DuelState => ({ id: 'd', kind: 'arena', status: 'active', me: { lives: 3, title: 'common' }, opponent: { public_id: 'p', name: 'Aina', lives: 3, title: 'common' }, round, next_in_ms: null, starts_in_ms: null, winner: null, rating: null, ...over })
const won = (by: 'me' | 'them') => duel({ round: { ...round, ended: true, won_by: by } })
const beaten = duel({ status: 'done', winner: 'me', opponent: { public_id: 'p', name: 'Aina', lives: 0, title: 'common' }, round: { ...round, ended: true, won_by: 'me' } })

describe('which cutscene a duel calls for', () => {
  it('the walk in before the first question, a blow for a won round, nothing while a question is open', () => {
    expect(cutOf(duel({ round: null, starts_in_ms: 6000 }))).toMatchObject({ kind: 'intro' })
    expect(cutOf(duel())).toBeNull()
    expect(cutOf(won('them'))).toMatchObject({ kind: 'hit', by: 'them' })
    expect(cutOf(duel({ round: { ...round, ended: true } }))).toBeNull() // nobody got it: no blow
    expect(cutOf(duel({ status: 'waiting', round: null, opponent: null }))).toBeNull()
  })

  it('the last life ends in the last blow; leaving or a draw does not', () => {
    expect(cutOf(beaten)).toMatchObject({ kind: 'ko', by: 'me' })
    expect(cutOf(duel({ status: 'done', winner: 'me', round: { ...round, ended: true, won_by: 'them' } }))).toMatchObject({ kind: 'end', by: 'me' })
    expect(cutOf(duel({ status: 'done', winner: 'draw' }))).toMatchObject({ kind: 'end', by: null })
  })

  it('opening the page late never replays an old blow', () => {
    expect(onOpening(cutOf(won('me')))).toBeNull()
    expect(onOpening(cutOf(beaten))).toMatchObject({ kind: 'end', by: 'me' })
    expect(onOpening(cutOf(duel({ round: null })))).toMatchObject({ kind: 'intro' })
  })

  it('every sound falls inside its cutscene', () => {
    for (const s of [duel({ round: null }), won('me'), won('them'), beaten]) {
      const cut = cutOf(s)!
      for (const [at] of soundsOf(cut)) expect(at).toBeLessThan(cutLength(cut))
    }
    expect(soundsOf(cutOf(won('them'))!).map((x) => x[1])).toContain('wrong')
  })
})

describe('playing them', () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }))
  afterEach(() => {
    vi.useRealTimers()
    playSfx.mockClear()
  })
  const start = (s: DuelState, on = true) => renderHook(({ s, on }) => useFight(s, on), { initialProps: { s, on } })

  it('a won round plays its blow once: wind-up, the blow, then the page again', () => {
    const { result, rerender } = start(duel())
    expect(result.current).toMatchObject({ cut: null, beat: 'over' })
    rerender({ s: won('me'), on: true })
    expect(result.current).toMatchObject({ cut: { kind: 'hit', by: 'me' }, beat: 'wind' })
    act(() => void vi.advanceTimersByTime(HIT.impact + 1))
    expect(result.current.beat).toBe('struck')
    act(() => void vi.advanceTimersByTime(HIT.length))
    expect(result.current).toMatchObject({ cut: null, beat: 'over' })
    rerender({ s: won('me'), on: true }) // the next poll says the same
    expect(result.current.cut).toBeNull()
  })

  it('the next question ends a blow that is still playing', () => {
    const { result, rerender } = start(duel())
    rerender({ s: won('me'), on: true })
    rerender({ s: duel({ round: { ...round, round: 3 } }), on: true })
    expect(result.current).toMatchObject({ cut: null, beat: 'over' })
    act(() => void vi.advanceTimersByTime(HIT.length))
    expect(result.current.beat).toBe('over')
  })

  it('the last blow can be skipped to its end, and the winner keeps their pose', () => {
    const { result, rerender } = start(duel())
    rerender({ s: beaten, on: true })
    expect(result.current.beat).toBe('wind')
    act(() => result.current.skip())
    expect(result.current).toMatchObject({ cut: { kind: 'ko' }, beat: 'over' })
    expect(performance.now() - result.current.cut!.startedAt).toBeGreaterThanOrEqual(KO.length)
    playSfx.mockClear()
    act(() => void vi.advanceTimersByTime(KO.length))
    expect(playSfx).not.toHaveBeenCalled()
  })

  it('without the 3D stage nothing plays, so the results are never held back', () => {
    const { result, rerender } = start(duel(), false)
    rerender({ s: beaten, on: false })
    expect(result.current).toMatchObject({ cut: null, beat: 'over' })
  })
})
