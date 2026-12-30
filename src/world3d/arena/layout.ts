/** The colosseum's measurements (keep in step with art/arena.py). */
export const FLOOR_R = 9
export const STAND_R = 14.6
export const WALL_R = 15
export const STAND_Y = 4.6
export const BAYS = 24
/** The gates' place round the ring, from the balcony at the far side (0). */
export const GATE_TURN = 0.875
const ROWS = 7
const STEP_R = (STAND_R - FLOOR_R - 0.5) / ROWS
const STEP_Y = (STAND_Y - 1.25) / ROWS

export type Seat = { x: number; y: number; z: number; turn: number; kind: 0 | 1 | 2; shirt: number; size: number }
const rnd = (i: number, k = 0) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return s - Math.floor(s)
}
/** Seats for the crowd in the half of the ring the camera sees, fuller near the front, never in the balcony or over a gate. */
export function seats(n: number, shirts: number): Seat[] {
  const out: Seat[] = []
  for (let i = 0; out.length < n && i < n * 6; i++) {
    const row = Math.floor(rnd(i, 1) ** 1.25 * ROWS)
    const a = (rnd(i, 2) * 2 - 1) * 2.05 // round from the far side (0)
    const r = FLOOR_R + 0.5 + STEP_R * (row + 0.55)
    if (row < 6 && Math.abs(a) * r < 2.9) continue // the balcony
    if (row < 5 && Math.abs(Math.abs(a) - GATE_TURN) * r < 2.9) continue // the gates
    const x = Math.sin(a) * r
    const z = -Math.cos(a) * r
    if (out.some((s) => Math.hypot(s.x - x, s.z - z) < 0.42)) continue
    out.push({ x, y: 1.25 + STEP_Y * (row + 1), z, turn: Math.atan2(-x, -z), kind: Math.floor(rnd(i, 3) * 3) as Seat['kind'], shirt: Math.floor(rnd(i, 4) * shirts), size: 0.92 + rnd(i, 5) * 0.3 })
  }
  return out
}
