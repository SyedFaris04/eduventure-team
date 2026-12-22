import { MISSIONS } from '../content/missions'
import { networkResult, rsaAnswerOk } from '../src/game/rules'
import type { Answer, NetworkPayload, RsaPayload } from '../src/game/types'

/** The best set of moves, found by trying them all. */
export function bestMoves(net: NetworkPayload): { moves: string[]; clean: number } {
  let best = { moves: [] as string[], clean: 0 }
  const go = (moves: string[]) => {
    const r = networkResult(net, moves)
    if (moves.length && r.over) {
      if (r.criticalSafe && r.clean > best.clean) best = { moves, clean: r.clean }
      return
    }
    if (moves.length < 4) for (const n of net.nodes) if (!moves.includes(n.id)) go([...moves, n.id])
  }
  go([])
  return best
}

/** A perfect answer to every item in the content file. */
export const SOLUTIONS = new Map<string, Answer>(
  MISSIONS.flatMap((m) =>
    m.items.map((it): [string, Answer] => {
      const key = it.answerKey as never as { weak: string[] }
      if (it.kind === 'rsa') return [it.id, { value: (it.payload as RsaPayload).options.find((v) => rsaAnswerOk(it.payload as RsaPayload, v))! }]
      if (it.kind === 'network') return [it.id, { moves: bestMoves(it.payload as NetworkPayload).moves }]
      if (it.kind === 'password') return [it.id, { tiles: (it.payload as { tiles: { id: string }[] }).tiles.map((t) => t.id).filter((t) => !key.weak.includes(t)) }]
      return [it.id, it.answerKey as Answer]
    }),
  ),
)
