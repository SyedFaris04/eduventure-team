import { z } from 'zod'
import { FEEDBACK_CATEGORIES } from '../db/schema'
import { isRsaExponent, rsaAnswerOk } from './rules'
import type { ItemKind, RsaPayload } from './types'

// Every shape that crosses the network is checked here, for players' answers and for an admin's edits alike.

const id = z.string().regex(/^[a-z0-9-]{1,40}$/)
const text = (max: number) => z.string().trim().min(1).max(max)
const choices = z.array(z.strictObject({ id, text: text(400) })).min(2).max(16)
const ids = z.array(id).max(30)
const int = z.number().int().min(0).max(100_000)

export const answerSchemas = {
  email: z.strictObject({ phish: z.boolean(), clues: ids }),
  password: z.strictObject({ tiles: ids }),
  order: z.strictObject({ order: ids }),
  pick: z.strictObject({ picked: ids }),
  rsa: z.strictObject({ value: int }),
  network: z.strictObject({ moves: ids }),
} satisfies Record<ItemKind, z.ZodType>

export const KINDS = Object.keys(answerSchemas) as [ItemKind, ...ItemKind[]]

/** Ids that point at nothing would make an item impossible to answer. */
const within = (used: string[], known: { id: string }[]) => used.every((u) => known.some((k) => k.id === u))
const bad = { error: 'The answer key does not fit the item' }

const contentSchemas = {
  email: z
    .strictObject({
      payload: z.strictObject({ from: z.strictObject({ name: text(80), address: text(120) }), subject: text(160), parts: choices }),
      answerKey: z.strictObject({ phish: z.boolean(), clues: ids }),
    })
    .refine((v) => within(v.answerKey.clues, [...v.payload.parts, { id: 'from' }]) && v.answerKey.phish === v.answerKey.clues.length > 0, bad),
  password: z
    .strictObject({
      payload: z.strictObject({ prompt: text(400), persona: z.strictObject({ name: text(60), facts: z.array(text(120)).min(1).max(6) }), tiles: choices }),
      answerKey: z.strictObject({ weak: ids, min: z.number().int().min(2).max(8) }),
    })
    .refine((v) => within(v.answerKey.weak, v.payload.tiles) && v.payload.tiles.length - v.answerKey.weak.length >= v.answerKey.min, bad),
  order: z
    .strictObject({ payload: z.strictObject({ prompt: text(400), steps: choices }), answerKey: z.strictObject({ order: ids }) })
    .refine((v) => within(v.answerKey.order, v.payload.steps) && new Set(v.answerKey.order).size === v.payload.steps.length, bad),
  pick: z
    .strictObject({ payload: z.strictObject({ prompt: text(600), options: choices, many: z.boolean() }), answerKey: z.strictObject({ picked: ids.min(1) }) })
    .refine((v) => within(v.answerKey.picked, v.payload.options) && (v.payload.many || v.answerKey.picked.length === 1), bad),
  rsa: z
    .strictObject({
      payload: z.strictObject({
        prompt: text(600),
        step: z.enum(['n', 'phi', 'e', 'd', 'encrypt', 'decrypt']),
        p: z.number().int().min(2).max(97),
        q: z.number().int().min(2).max(97),
        e: int.optional(),
        message: int.optional(),
        cipher: int.optional(),
        options: z.array(int).min(2).max(8),
      }),
      answerKey: z.strictObject({}),
    })
    .refine((v) => rsaPlayable(v.payload), { error: 'These numbers do not make a working RSA step' }),
  network: z
    .strictObject({
      payload: z.strictObject({
        prompt: text(400),
        nodes: z.array(z.strictObject({ id, label: text(30), x: z.number().min(0).max(100), y: z.number().min(0).max(100), critical: z.boolean().optional() })).min(3).max(16),
        links: z.array(z.tuple([id, id])).min(2).max(40),
        infected: ids.min(1),
      }),
      answerKey: z.strictObject({ clean: z.number().int().min(1).max(16) }),
    })
    .refine((v) => within([...v.payload.links.flat(), ...v.payload.infected], v.payload.nodes), bad),
}

const prime = (n: number) => n > 1 && Array.from({ length: n - 2 }, (_, i) => i + 2).every((d) => n % d !== 0)
function rsaPlayable(q: RsaPayload): boolean {
  if (!prime(q.p) || !prime(q.q) || q.p === q.q) return false
  if (['d', 'encrypt', 'decrypt'].includes(q.step) && !isRsaExponent(q.e ?? 0, (q.p - 1) * (q.q - 1))) return false
  const used = q.step === 'encrypt' ? q.message : q.step === 'decrypt' ? q.cipher : 0
  if (used === undefined || used >= q.p * q.q) return false
  return q.options.some((v) => rsaAnswerOk(q, v)) && q.options.some((v) => !rsaAnswerOk(q, v))
}

export const itemInput = z
  .strictObject({ position: z.number().int().min(1).max(99), kind: z.enum(KINDS), payload: z.unknown(), answerKey: z.unknown(), explanation: text(800) })
  .transform((v, ctx) => {
    const r = contentSchemas[v.kind].safeParse({ payload: v.payload, answerKey: v.answerKey })
    if (r.success) return { ...v, ...r.data }
    for (const i of r.error.issues) ctx.addIssue({ code: 'custom', path: i.path, message: i.message })
    return z.NEVER
  })

export const missionInput = z.strictObject({
  title: text(80),
  summary: text(300),
  position: z.number().int().min(1).max(99),
  passPercent: z.number().int().min(10).max(100),
  active: z.boolean(),
})
export const missionId = id

export const REPORT_MAX = 2000
/** What is inside an encrypted report once it is opened. */
export const reportBody = z.strictObject({ title: text(120), details: text(REPORT_MAX) })
const b64 = (max: number) => z.string().regex(/^[A-Za-z0-9_-]+$/).max(max)
export const sealedInput = z.strictObject({ keyId: b64(64), wrappedKey: b64(600), iv: z.string().regex(/^[A-Za-z0-9_-]{16}$/), ciphertext: b64(12_000) })

/** What is inside sealed feedback once it is opened. */
export const feedbackWords = z.strictObject({ text: text(500) })
const upTo = (max: number) => z.string().transform((s) => s.slice(0, max))
export const feedbackInput = z
  .strictObject({
    category: z.enum(FEEDBACK_CATEGORIES),
    rating: z.number().int().min(1).max(5).nullable(),
    preset: z.string().regex(/^f(0[1-9]|1[0-2])$/).nullable(),
    sealed: sealedInput.nullable(),
    screen: upTo(80),
    device: upTo(160),
    version: upTo(40),
  })
  .refine((f) => f.rating !== null || f.preset !== null || f.sealed !== null, { error: 'Empty feedback' })

/** A message to a friend: one ready-made phrase (the camp board's 20, or 8 for friends), or typed words. */
export const chatInput = z
  .strictObject({ phrase: z.string().regex(/^(p(0[1-9]|1[0-9]|20)|f0[1-8])$/).optional(), body: text(200).optional() })
  .refine((m) => (m.phrase === undefined) !== (m.body === undefined), { error: 'A phrase or a message' })

export const classInput = z.strictObject({ name: text(40).min(2), school: text(80).min(2).nullable() })
export const joinInput = z.strictObject({ code: z.string().max(40) })
export const questInput = z.strictObject({ subject: text(60), topic: text(200), tp: z.number().int().min(1).max(6).nullable(), target: z.number().int(), due: z.iso.date() })

/** A phone number (7 digits or more with no letter between them) or an email address: feedback is not a way to reach anyone. */
export const hasContact = (s: string) =>
  (s.match(/[0-9][^\p{L}]*[0-9]/gu) ?? []).some((run) => run.replace(/[^0-9]/g, '').length >= 7) || /[^\s@]+\s*@\s*[^\s@]+\s*\.\s*[a-z]{2,}/i.test(s)
