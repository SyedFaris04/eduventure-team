import type { AnswerOf, ItemKind, KeyOf, Marked, PayloadOf } from '../../../../server/api/src/game/types'

/** Every kind of item: shows its payload, hands back one answer, then shows the marked result. */
export type PlayProps<K extends ItemKind> = {
  payload: PayloadOf[K]
  busy: boolean
  /** Set once the server has marked the answer. */
  result: Marked | null
  onAnswer: (answer: AnswerOf[K]) => void
}
/** The key, which only arrives with the marked result. */
export const solutionOf = <K extends ItemKind>(r: Marked | null) => (r?.solution ?? null) as KeyOf[K] | null
