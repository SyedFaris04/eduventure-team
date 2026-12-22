import { describe, expect, it } from 'vitest'
import { MISSIONS } from '../content/missions'
import { mark } from '../src/game/marking'
import { gcd, modPow, networkResult, networkStart, networkTurn, privateExponent, rsaAnswerOk } from '../src/game/rules'
import { answerSchemas, itemInput } from '../src/game/schemas'
import type { NetworkPayload, RsaPayload } from '../src/game/types'
import { bestMoves, SOLUTIONS } from './solve'

const items = MISSIONS.flatMap((m) => m.items)
const item = (id: string) => items.find((i) => i.id === id)!

describe('mission content', () => {
  it.each(items.map((i, k) => [i.id, i, k] as const))('%s passes the admin checks and can be solved for full points', (id, i) => {
    const { id: _id, ...input } = i
    expect(itemInput.safeParse({ position: 1, ...input }).error).toBeUndefined()
    const answer = SOLUTIONS.get(id)
    expect(answerSchemas[i.kind].safeParse(answer).success).toBe(true)
    expect(mark(i, answer)).toMatchObject({ points: 10, correct: true })
  })

  it('has unique item ids', () => expect(new Set(items.map((i) => i.id)).size).toBe(items.length))

  it('sets each network target to the best that can be done', () => {
    for (const i of items.filter((i) => i.kind === 'network')) expect(bestMoves(i.payload as NetworkPayload).clean).toBe((i.answerKey as { clean: number }).clean)
  })

  it('gives each RSA step exactly one right option', () => {
    for (const i of items.filter((i) => i.kind === 'rsa')) expect((i.payload as RsaPayload).options.filter((v) => rsaAnswerOk(i.payload as RsaPayload, v))).toHaveLength(1)
  })
})

describe('RSA rules', () => {
  it('locks and unlocks every message below n', () => {
    const [n, phi, e] = [55, 40, 3]
    const d = privateExponent(e, phi)
    for (let m = 0; m < n; m++) expect(modPow(modPow(m, e, n), d, n)).toBe(m)
  })
  it('knows shared factors', () => expect([gcd(3, 40), gcd(8, 40)]).toEqual([1, 8]))
})

describe('network rules', () => {
  const net = item('incident-1').payload as NetworkPayload
  it('stops at once when the infected machine is unplugged', () => {
    const s = networkTurn(net, networkStart(net), 'desk')
    expect(s).toMatchObject({ infected: ['desk'], over: true })
  })
  it('spreads across live cables, and ignores a move on a machine that is already unplugged', () => {
    const s = networkTurn(net, networkStart(net), 'office')
    expect(s.infected.sort()).toEqual(['desk', 'lab'])
    expect(networkTurn(net, s, 'office')).toBe(s)
    expect(networkTurn(net, s, 'nowhere')).toBe(s)
  })
  it('counts a lost backup as a failure', () => {
    expect(networkResult(net, ['printer', 'office', 'lab']).criticalSafe).toBe(false)
    expect(mark(item('incident-1'), { moves: ['printer', 'office', 'lab'] })).toMatchObject({ points: 0, correct: false })
  })
})

describe('marking', () => {
  it('pays 6 for the right call on a phishing email, and takes back a point for wrong flags', () => {
    const i = item('phishing-1')
    expect(mark(i, { phish: true, clues: [] }).points).toBe(6)
    expect(mark(i, { phish: true, clues: ['from', 'p2', 'p1'] }).points).toBe(7)
    expect(mark(i, { phish: false, clues: [] })).toMatchObject({ points: 0, correct: false })
  })
  it('refuses a password with one personal block, a short one, and one padded with repeats', () => {
    const i = item('login-1')
    expect(mark(i, { tiles: ['o6', 'o7', 'o8', 'o9', 'o1'] }).correct).toBe(false)
    expect(mark(i, { tiles: ['o6', 'o7', 'o8'] }).correct).toBe(false)
    expect(mark(i, { tiles: ['o6', 'o6', 'o6', 'o6'] }).correct).toBe(false)
    expect(mark(i, { tiles: ['o6', 'o7', 'zz1', 'zz2'] }).correct).toBe(false)
  })
})

describe('admin item checks', () => {
  const good = { position: 1, kind: 'pick', payload: { prompt: 'Q', options: [{ id: 'o1', text: 'A' }, { id: 'o2', text: 'B' }], many: false }, answerKey: { picked: ['o1'] }, explanation: 'Why' }
  it.each([
    ['a key that names no option', { ...good, answerKey: { picked: ['o9'] } }],
    ['two answers to a one-answer question', { ...good, answerKey: { picked: ['o1', 'o2'] } }],
    ['an unknown kind', { ...good, kind: 'essay' }],
    ['a payload of another kind', { ...good, kind: 'order' }],
    ['an RSA step on a number that is not prime', { ...item('rsa-1'), id: undefined, position: 1, payload: { ...item('rsa-1').payload, p: 6 } }],
  ])('refuses %s', (_n, input) => expect(itemInput.safeParse(input).success).toBe(false))
})
