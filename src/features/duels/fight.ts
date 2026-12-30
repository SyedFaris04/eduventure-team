import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { playSfx } from '../../audio/engine'
import type { SfxName } from '../../audio/sfx'
import { cutLength, HIT, KO, type Cut } from '../../world3d/arena/cuts'
import type { DuelState } from './duelsApi'

/** The cutscene a duel's state calls for, or null while a question is open. Its id changes once for each cutscene. */
export function cutOf(s: DuelState): Cut | null {
  const r = s.round
  if (s.status === 'done') {
    // The last blow only when it took the last life; leaving, or 12 rounds, just ends the duel.
    if (r?.won_by && (s.me.lives === 0 || s.opponent?.lives === 0)) return { id: `${s.id}:ko`, kind: 'ko', by: r.won_by }
    return { id: `${s.id}:end`, kind: 'end', by: s.winner === 'draw' ? null : s.winner }
  }
  if (s.status !== 'active') return null
  if (!r) return { id: `${s.id}:intro`, kind: 'intro', by: null }
  return r.ended && r.won_by ? { id: `${s.id}:${r.round}`, kind: 'hit', by: r.won_by } : null
}

/** What to play for a cutscene when the page opened in the middle of it: no old blows, and a finished duel goes straight to its end. */
export const onOpening = (cut: Cut | null): Cut | null => (cut?.kind === 'hit' ? null : cut?.kind === 'ko' ? { ...cut, kind: 'end' } : cut)

/** What is heard and when, in milliseconds. */
export function soundsOf(cut: Cut): [number, SfxName][] {
  const mine = cut.by === 'me'
  if (cut.kind === 'intro') return [[0, 'crowd'], [2300, 'whoosh']]
  if (cut.kind === 'hit') return [[80, 'charge'], [HIT.impact - 170, 'whoosh'], [HIT.impact, 'boom'], [HIT.impact + 60, mine ? 'correct' : 'wrong'], [HIT.pet, 'whoosh'], [HIT.pet + HIT.freeze, 'boom'], [HIT.impact + 100, 'crowd']]
  if (cut.kind === 'ko') return [[KO.charge - 700, 'charge'], [KO.charge, 'sparkle'], [KO.charge + 600, 'charge'], [KO.leap, 'whoosh'], [KO.dive, 'whoosh'], [KO.impact, 'boom'], [KO.impact + KO.freeze, 'boom'], [KO.impact + 350, 'crowd'], [KO.land, 'chop'], [KO.pose, mine ? 'victory' : 'defeat'], [KO.pose, 'crowd']]
  return cut.by ? [[0, mine ? 'victory' : 'defeat'], [0, 'crowd']] : [[0, 'crowd']]
}

export type Playing = Cut & { startedAt: number }
/** wind: before the blow lands. struck: after it. over: the cutscene has played (or none is). */
export type Beat = 'wind' | 'struck' | 'over'

/** Turns the polled duel into cutscenes, each played once. `on`: the 3D stage is ready; without it nothing plays. */
export function useFight(s: DuelState | undefined, on: boolean) {
  const [cut, setCut] = useState<Playing | null>(null)
  const [beat, setBeat] = useState<Beat>('over')
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const opened = useRef<string | null>(null)
  const stop = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  const want = s ? cutOf(s) : null
  const id = s ? (want?.id ?? '') : null

  // Before the paint, so the question never flashes up again under a blow that has just landed.
  useLayoutEffect(() => {
    if (id === null) return
    opened.current ??= id
    if (!on) return
    const play = opened.current === id ? onOpening(want) : want
    // The walk in is skipped when the first question is nearly here.
    if (!play || (play.kind === 'intro' && (s?.starts_in_ms ?? 0) < 1500)) {
      setCut(null)
      setBeat('over')
      return
    }
    const length = cutLength(play)
    const impact = play.kind === 'hit' ? HIT.impact : play.kind === 'ko' ? KO.impact : length
    setCut({ ...play, startedAt: performance.now() })
    setBeat(length ? 'wind' : 'over')
    timers.current = soundsOf(play).map(([at, name]) => setTimeout(() => playSfx(name), at))
    if (length)
      timers.current.push(
        setTimeout(() => setBeat('struck'), impact),
        setTimeout(() => {
          setBeat('over')
          // The winner of a last blow holds their pose behind the results.
          if (play.kind !== 'ko') setCut(null)
        }, length),
      )
    return stop
    // Only a new cutscene starts one: the state itself is polled about once a second.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, on])

  /** Jumps to the end of the cutscene that is playing. */
  const skip = useCallback(() => {
    stop()
    setBeat('over')
    setCut((c) => (c ? { ...c, startedAt: performance.now() - cutLength(c) } : c))
  }, [])
  return { cut, beat, skip }
}
