// The shapes shared by the Worker and the game (which imports this file for its types only).

export type Choice = { id: string; text: string }
export type EmailPayload = { from: { name: string; address: string }; subject: string; parts: Choice[] }
export type PasswordPayload = { prompt: string; persona: { name: string; facts: string[] }; tiles: Choice[] }
export type OrderPayload = { prompt: string; steps: Choice[] }
export type PickPayload = { prompt: string; options: Choice[]; many: boolean }
export type RsaStep = 'n' | 'phi' | 'e' | 'd' | 'encrypt' | 'decrypt'
export type RsaPayload = { prompt: string; step: RsaStep; p: number; q: number; e?: number; message?: number; cipher?: number; options: number[] }
export type NetworkNode = { id: string; label: string; x: number; y: number; critical?: boolean }
export type NetworkPayload = { prompt: string; nodes: NetworkNode[]; links: [string, string][]; infected: string[] }

export type PayloadOf = { email: EmailPayload; password: PasswordPayload; order: OrderPayload; pick: PickPayload; rsa: RsaPayload; network: NetworkPayload }
export type KeyOf = {
  email: { phish: boolean; clues: string[] }
  password: { weak: string[]; min: number }
  order: { order: string[] }
  pick: { picked: string[] }
  /** RSA answers are worked out from the numbers, so there is no key to leak. */
  rsa: Record<string, never>
  /** How many machines a good defence keeps clean. */
  network: { clean: number }
}
export type AnswerOf = {
  email: { phish: boolean; clues: string[] }
  password: { tiles: string[] }
  order: { order: string[] }
  pick: { picked: string[] }
  rsa: { value: number }
  network: { moves: string[] }
}
export type ItemKind = keyof PayloadOf
export type ItemPayload = PayloadOf[ItemKind]
export type ItemKey = KeyOf[ItemKind]
export type Answer = AnswerOf[ItemKind]

/** An item as the player gets it: no key, no explanation. */
export type PublicItem = { [K in ItemKind]: { id: string; kind: K; payload: PayloadOf[K] } }[ItemKind]
export type Marked = { points: number; correct: boolean; solution: unknown; explanation: string }
export const ITEM_POINTS = 10
