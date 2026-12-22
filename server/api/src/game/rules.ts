import type { NetworkPayload, RsaPayload } from './types'

// Pure rules used on both sides: the browser animates a move with them, the Worker replays it to mark it.

export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

/** base^exp mod m by squaring, the way real RSA does it. BigInt, so nothing overflows. */
export function modPow(base: number, exp: number, m: number): number {
  let r = 1n
  let b = BigInt(base) % BigInt(m)
  const n = BigInt(m)
  for (let e = BigInt(exp); e > 0n; e >>= 1n) {
    if (e & 1n) r = (r * b) % n
    b = (b * b) % n
  }
  return Number(r)
}

export const isRsaExponent = (e: number, phi: number) => e > 1 && e < phi && gcd(e, phi) === 1

/** The private exponent: the d with e × d ≡ 1 (mod phi). */
export function privateExponent(e: number, phi: number): number {
  for (let d = 1; d < phi; d++) if ((e * d) % phi === 1) return d
  throw new Error('e has no partner')
}

export function rsaAnswerOk(q: RsaPayload, value: number): boolean {
  const n = q.p * q.q
  const phi = (q.p - 1) * (q.q - 1)
  switch (q.step) {
    case 'n':
      return value === n
    case 'phi':
      return value === phi
    case 'e':
      return isRsaExponent(value, phi)
    case 'd':
      return value === privateExponent(q.e!, phi)
    case 'encrypt':
      return value === modPow(q.message!, q.e!, n)
    case 'decrypt':
      return value === modPow(q.cipher!, privateExponent(q.e!, phi), n)
  }
}

export type NetworkState = { infected: string[]; isolated: string[]; over: boolean }

export const networkStart = (net: NetworkPayload): NetworkState => ({ infected: [...net.infected], isolated: [], over: false })

/** One turn: unplug a machine, then the ransomware crosses every live cable from an infected machine that is still plugged in. */
export function networkTurn(net: NetworkPayload, s: NetworkState, unplug: string): NetworkState {
  if (s.over || s.isolated.includes(unplug) || !net.nodes.some((n) => n.id === unplug)) return s
  const isolated = [...s.isolated, unplug]
  const live = (id: string) => !isolated.includes(id)
  const infected = new Set(s.infected)
  for (const [a, b] of net.links) {
    if (!live(a) || !live(b)) continue
    if (s.infected.includes(a)) infected.add(b)
    if (s.infected.includes(b)) infected.add(a)
  }
  // Over when no live cable joins an infected machine to a clean one.
  const over = !net.links.some(([a, b]) => live(a) && live(b) && infected.has(a) !== infected.has(b))
  return { infected: [...infected], isolated, over }
}

export function networkResult(net: NetworkPayload, moves: string[]) {
  const end = moves.reduce((s, m) => networkTurn(net, s, m), networkStart(net))
  const clean = net.nodes.length - end.infected.length
  const criticalSafe = net.nodes.every((n) => !n.critical || !end.infected.includes(n.id))
  return { ...end, clean, criticalSafe }
}
