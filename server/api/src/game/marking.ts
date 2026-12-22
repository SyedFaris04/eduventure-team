import { networkResult, rsaAnswerOk } from './rules'
import { ITEM_POINTS, type AnswerOf, type ItemKind, type KeyOf, type Marked, type PayloadOf } from './types'

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i])
const sameSet = (a: string[], b: string[]) => same([...a].sort(), [...b].sort())

type Mark = Omit<Marked, 'explanation'>
const all = (ok: boolean, solution: unknown): Mark => ({ points: ok ? ITEM_POINTS : 0, correct: ok, solution })

const MARKERS: { [K in ItemKind]: (p: PayloadOf[K], key: KeyOf[K], a: AnswerOf[K]) => Mark } = {
  // The right call earns 6. Finding the clues earns the other 4; each wrong flag takes one back.
  email(_p, key, a) {
    if (a.phish !== key.phish) return { points: 0, correct: false, solution: key }
    if (!key.phish) return { points: ITEM_POINTS, correct: true, solution: key }
    const flags = [...new Set(a.clues)]
    const hits = flags.filter((c) => key.clues.includes(c)).length
    const share = Math.max(0, hits - (flags.length - hits)) / key.clues.length
    return { points: 6 + Math.round(4 * share), correct: true, solution: key }
  },
  // Long, and nothing a stranger could look up.
  password(p, key, a) {
    const tiles = [...new Set(a.tiles)].filter((t) => p.tiles.some((x) => x.id === t))
    return all(tiles.length >= key.min && !tiles.some((t) => key.weak.includes(t)), key)
  },
  order(_p, key, a) {
    const right = key.order.filter((id, i) => a.order[i] === id).length
    return { points: Math.floor((ITEM_POINTS * right) / key.order.length), correct: same(a.order, key.order), solution: key }
  },
  pick: (_p, key, a) => all(sameSet([...new Set(a.picked)], key.picked), key),
  rsa: (p, _key, a) => all(rsaAnswerOk(p, a.value), { options: p.options.filter((v) => rsaAnswerOk(p, v)) }),
  network(p, key, a) {
    const r = networkResult(p, a.moves)
    const good = r.over && r.criticalSafe
    return { points: !good ? 0 : r.clean >= key.clean ? ITEM_POINTS : 6, correct: good, solution: { clean: r.clean, target: key.clean } }
  },
}

/** Marks one answer. The caller has already checked that the answer's shape fits the kind. */
export function mark(item: { kind: ItemKind; payload: unknown; answerKey: unknown; explanation: string }, answer: unknown): Marked {
  const marker = MARKERS[item.kind] as (p: unknown, k: unknown, a: unknown) => Mark
  return { ...marker(item.payload, item.answerKey, answer), explanation: item.explanation }
}
