/**
 * The fights of the arena (decision #88), as pure timelines: where each fighter stands, which move they do, and where
 * the camera is, for any moment of a cutscene. Times in milliseconds. Everything is written for an attacker on the left
 * (the player); when the other player attacks, the scene is mirrored. No React or three.js here, so it is unit-tested.
 */
export type Side = 'me' | 'them'
export type Style = 'blade' | 'bow' | 'magic' | 'ink'
/** intro: the walk in. hit: a right answer lands a blow. ko: the last blow. end: the duel is over without a last blow. */
export type Cut = { id: string; kind: 'intro' | 'hit' | 'ko' | 'end'; by: Side | null }
export const other = (s: Side): Side => (s === 'me' ? 'them' : 'me')

/** Where the fighters come in: the gates stand to the left and right of the balcony (layout.ts). */
export const GATE = { x: 6.0, z: 5.0 }
/** How far from the middle each fighter stands. */
export const HOME = 3
export const HIT = { dash: 240, impact: 820, freeze: 120, pet: 1250, back: 1450, length: 2500 }
export const KO = { charge: 900, leap: 2100, dive: 2650, impact: 3050, freeze: 230, slowTo: 4400, slow: 0.24, land: 5000, pose: 5500, length: 7600 }
export const INTRO = { length: 3000 }
export const cutLength = (c: Cut) => (c.kind === 'hit' ? HIT.length : c.kind === 'ko' ? KO.length : c.kind === 'intro' ? INTRO.length : 0)

/** Each weapon's fighting style and the colour of its light. A weapon changes how a blow looks, never how strong it is. */
export const WEAPON_STYLE: Record<string, { style: Style; colour: string }> = {
  wooden_sword: { style: 'blade', colour: '#ffc94d' },
  steel_sword: { style: 'blade', colour: '#7fd8ff' },
  neon_blade: { style: 'blade', colour: '#3df0ff' },
  star_hammer: { style: 'blade', colour: '#ffe27a' },
  short_bow: { style: 'bow', colour: '#8fe86a' },
  vine_bow: { style: 'bow', colour: '#c4f06a' },
  apprentice_staff: { style: 'magic', colour: '#b58cff' },
  crystal_wand: { style: 'magic', colour: '#ff8fd0' },
  crystal_staff: { style: 'magic', colour: '#6fe6ff' },
  sparkler_wand: { style: 'magic', colour: '#ff9a4d' },
  moon_staff: { style: 'magic', colour: '#fff3a8' },
  quill: { style: 'ink', colour: '#6f8cff' },
  spell_book: { style: 'ink', colour: '#c99bff' },
  golden_quill: { style: 'ink', colour: '#ffd24d' },
}
export const styleOf = (weapon: string | undefined) => WEAPON_STYLE[weapon ?? ''] ?? WEAPON_STYLE.wooden_sword

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const out = (k: number) => 1 - (1 - clamp01(k)) ** 3
const into = (k: number) => clamp01(k) ** 3
const both = (k: number) => { const t = clamp01(k); return t * t * (3 - 2 * t) }
/** 0 before `from`, 1 after `to`. */
export const span = (t: number, from: number, to: number) => clamp01((t - from) / (to - from))

/** Real time → story time: the world stops for a beat on a blow, and the last blow then plays in slow motion. */
export function storyTime(cut: Cut, t: number): number {
  if (cut.kind === 'hit') return t <= HIT.impact ? t : Math.max(HIT.impact, t - HIT.freeze)
  if (cut.kind !== 'ko' || t <= KO.impact) return t
  const slowFrom = KO.impact + KO.freeze
  if (t <= slowFrom) return KO.impact
  if (t <= KO.slowTo) return KO.impact + (t - slowFrom) * KO.slow
  return KO.impact + (KO.slowTo - slowFrom) * KO.slow + (t - KO.slowTo)
}
/** The story time shown at real time `t` of the last blow, for marks given in real time. */
const koStory = (t: number) => storyTime({ id: '', kind: 'ko', by: 'me' }, t)

/** Moves of the rig: the everyday ones (rig.glb) and the fighting ones (fight.glb). */
export const MOVE = {
  idle: 'Idle', walk: 'Walking_A', run: 'Running_A', cheer: 'Cheer', wave: 'Interact', ready: '2H_Melee_Idle',
  slash: '1H_Melee_Attack_Slice_Horizontal', cut: '1H_Melee_Attack_Slice_Diagonal', spin: '2H_Melee_Attack_Spin', chop: '2H_Melee_Attack_Chop',
  cast: 'Spellcast_Shoot', raise: 'Spellcast_Raise', aim: '2H_Ranged_Aiming', shoot: '2H_Ranged_Shoot', throw: 'Throw',
  hurt: 'Hit_B', fall: 'Death_A', dodge: 'Dodge_Backward', jump: 'Jump_Start', air: 'Jump_Idle', land: 'Jump_Land',
} as const
export type Move = keyof typeof MOVE
export const LOOPS = new Set<Move>(['idle', 'walk', 'run', 'ready', 'aim', 'air', 'cheer'])
/** `at`: when the move starts. `rate`: its speed. `from`/`hold`: where in the clip it starts, and where it stops. */
type Step = { at: number; move: Move; rate?: number; from?: number; hold?: number }
const latest = (steps: Step[], s: number) => steps.reduce((now, x) => (x.at <= s ? x : now), steps[0])

export type Pose = {
  x: number
  y: number
  z: number
  /** Heading in radians: 0 faces the camera, +π/2 faces right. */
  turn: number
  /** Leaning back (+) or into the blow (−). */
  lean: number
  move: Move
  /** Seconds into the move. */
  clip: number
}
const FACE = Math.PI / 2

/** The attack itself: when the blow is swung so that it lands exactly on the impact. */
const SWING: Record<Style, (impact: number) => Step[]> = {
  blade: (i) => [{ at: i - 230, move: 'slash', rate: 1.15 }],
  bow: (i) => [{ at: 0, move: 'aim' }, { at: i - 330, move: 'shoot', from: 0.3 }],
  magic: (i) => [{ at: 0, move: 'raise', rate: 1.8, hold: 0.9 }, { at: i - 400, move: 'cast', rate: 1.3 }],
  ink: (i) => [{ at: Math.max(0, i - 930), move: 'throw', rate: 1.15 }],
}
export const isMelee = (style: Style) => style === 'blade'

function hitAttacker(s: number, style: Style): Pose {
  const base = { y: 0, z: 0, turn: FACE, lean: 0 }
  if (!isMelee(style)) {
    const step = latest([{ at: 0, move: 'ready' }, ...SWING[style](HIT.impact), { at: HIT.back, move: 'ready' }], s)
    // A small step back from the kick of the shot.
    const kick = out(span(s, HIT.impact - 260, HIT.impact)) * (1 - both(span(s, HIT.impact + 200, HIT.back)))
    return { ...base, x: -HOME - 0.25 * kick, ...clipAt(step, s) }
  }
  const near = HOME - 1.95
  const x = s < HIT.back ? mix(-HOME, near, both(span(s, HIT.dash, HIT.impact - 170))) : mix(near, -HOME, both(span(s, HIT.back, HIT.back + 480)))
  const y = Math.sin(Math.PI * span(s, HIT.back, HIT.back + 480)) * 0.8
  const step = latest([{ at: 0, move: 'ready' }, { at: HIT.dash - 60, move: 'run', rate: 1.6 }, ...SWING.blade(HIT.impact), { at: HIT.back, move: 'dodge', rate: 0.8 }, { at: HIT.back + 480, move: 'ready' }], s)
  return { ...base, x, y, lean: -0.22 * span(s, HIT.dash, HIT.dash + 120) * (1 - span(s, HIT.impact - 60, HIT.impact + 120)), ...clipAt(step, s) }
}

function hitVictim(s: number): Pose {
  const push = out(span(s, HIT.impact, HIT.impact + 320)) * (1 - both(span(s, HIT.back + 100, HIT.back + 600)))
  const step = latest([{ at: 0, move: 'ready' }, { at: HIT.impact, move: 'hurt', rate: 0.9 }, { at: HIT.pet, move: 'hurt', from: 0.05 }, { at: HIT.back + 420, move: 'ready' }], s)
  return { x: HOME + 0.75 * push, y: Math.sin(Math.PI * span(s, HIT.impact, HIT.impact + 300)) * 0.25, z: 0, turn: -FACE, lean: 0.12 * push * (1 - span(s, HIT.impact + 200, HIT.back)), ...clipAt(step, s) }
}

/** Where the winner stands after the last blow. */
export const KO_SPOT = { blade: HOME - 2.1, bow: -0.6, magic: -0.6, ink: -0.6 } satisfies Record<Style, number>
function koAttacker(s: number, style: Style): Pose {
  const spot = KO_SPOT[style]
  const land = koStory(KO.land)
  const pose = koStory(KO.pose)
  const up = 3.9
  const rise = out(span(s, KO.leap + 150, KO.dive))
  const hover = both(span(s, KO.charge + 300, KO.leap)) * 0.35 * (1 - span(s, KO.leap, KO.leap + 150))
  let x = mix(-HOME, isMelee(style) ? -0.4 : spot, rise)
  let y = hover + up * rise
  if (isMelee(style)) {
    const dive = into(span(s, KO.dive, KO.impact))
    x = mix(x, spot, dive)
    y *= 1 - dive
  } else y *= 1 - into(span(s, land - 420, land))
  const strike: Step[] = isMelee(style)
    ? [{ at: KO.leap + 420, move: 'chop', rate: 1.38, hold: 1.0 }]
    : style === 'bow'
      ? [{ at: KO.leap + 380, move: 'aim' }, { at: KO.impact - 420, move: 'shoot', from: 0.3 }, { at: land - 420, move: 'air' }, { at: land, move: 'land' }]
      : style === 'magic'
        ? [{ at: KO.leap + 380, move: 'raise', from: 0.4, hold: 0.8 }, { at: KO.impact - 400, move: 'cast', rate: 1.2, hold: 0.7 }, { at: land - 420, move: 'air' }, { at: land, move: 'land' }]
        : [{ at: KO.leap + 380, move: 'throw', from: 0.35, rate: 0.65, hold: 1.2 }, { at: land - 420, move: 'air' }, { at: land, move: 'land' }]
  const step = latest([{ at: 0, move: 'ready' }, { at: KO.charge - 250, move: 'raise', hold: 1.0 }, { at: KO.leap - 60, move: 'jump', rate: 1.3 }, ...strike, { at: pose, move: 'cheer' }], s)
  return { x, y, z: 0, turn: mix(FACE, 0.12, both(span(s, land + 150, pose + 150))), lean: isMelee(style) ? -0.45 * span(s, KO.dive, KO.impact) * (1 - span(s, KO.impact, KO.impact + 120)) : 0, ...clipAt(step, s) }
}

function koVictim(s: number): Pose {
  const thrown = out(span(s, KO.impact, KO.impact + 620))
  const brace = both(span(s, KO.charge + 200, KO.leap))
  const step = latest([{ at: 0, move: 'ready' }, { at: KO.impact, move: 'fall' }], s)
  return { x: HOME + 0.3 * brace + 1.5 * thrown, y: Math.sin(Math.PI * span(s, KO.impact, KO.impact + 520)) * 1.0, z: 0, turn: -FACE, lean: 0.12 * brace * (1 - thrown), ...clipAt(step, s) }
}

function clipAt(step: Step, s: number) {
  const clip = (step.from ?? 0) + (Math.max(0, s - step.at) / 1000) * (step.rate ?? 1)
  return { move: step.move, clip: step.hold === undefined ? clip : Math.min(clip, step.hold) }
}

/** Where a fighter is and what they do, `t` real milliseconds into a cutscene (or, with no cutscene, on guard). */
export function fighterPose(cut: Cut | null, side: Side, t: number, style: Style): Pose {
  const s = cut ? storyTime(cut, t) : t
  const flip = (p: Pose): Pose => ({ ...p, x: -p.x, turn: -p.turn })
  const guard: Pose = { x: -HOME, y: 0, z: 0, turn: FACE, lean: 0, move: 'ready', clip: t / 1000 }
  if (cut?.kind === 'intro') {
    // Out of the gate at a run, to their place, then on guard.
    const k = span(s, 300, 2100)
    const go = both(k)
    const run: Pose = { ...guard, x: mix(-GATE.x, -HOME, go), z: mix(-GATE.z, 0, go), turn: k < 1 ? mix(Math.atan2(GATE.x - HOME, GATE.z), FACE, both(span(k, 0.75, 1))) : FACE, move: k > 0.02 && k < 0.95 ? 'run' : 'ready', clip: s / 1000 }
    return side === 'me' ? run : flip(run)
  }
  if (cut?.kind === 'end') {
    const won = cut.by === null ? 'wave' : cut.by === side ? 'cheer' : 'idle'
    const p: Pose = { ...guard, turn: mix(FACE, 0.35, both(span(s, 0, 500))), move: won === 'wave' && s > 1400 ? 'idle' : won, clip: s / 1000 }
    return side === 'me' ? p : flip(p)
  }
  if (!cut || !cut.by) return side === 'me' ? guard : flip(guard)
  const attacks = cut.by === side
  const p = cut.kind === 'hit' ? (attacks ? hitAttacker(s, style) : hitVictim(s)) : attacks ? koAttacker(s, style) : koVictim(s)
  return cut.by === 'me' ? p : flip(p)
}

/** The pet beside its fighter: it leaps in for the second half of a blow, and dances when its fighter has won. */
export function petPose(cut: Cut | null, side: Side, t: number, spot = 0): { x: number; y: number; z: number; turn: number; size: number } {
  const home = { size: 1, x: -HOME - 0.82, y: Math.abs(Math.sin(t / 420)) * 0.05, z: -0.55, turn: FACE * 0.8 }
  const flip = (p: typeof home) => (side === 'me' ? p : { ...p, x: -p.x, turn: -p.turn })
  const s = cut ? storyTime(cut, t) : t
  if (cut?.kind === 'intro') {
    const k = both(span(s, 500, 2350))
    return flip({ size: 1, x: mix(-GATE.x - 0.6, home.x, k), y: s < 2350 ? Math.abs(Math.sin(s / 110)) * 0.16 : home.y, z: mix(-GATE.z - 0.4, home.z, k), turn: mix(0.6, home.turn, k) })
  }
  if (cut?.by === side && cut.kind === 'hit') {
    const go = span(s, HIT.pet - 330, HIT.pet)
    const back = span(s, HIT.pet + 60, HIT.pet + 560)
    const far = HOME - 0.55
    return flip({ size: 1, x: back > 0 ? mix(far, home.x, both(back)) : mix(home.x, far, go), y: home.y + Math.sin(Math.PI * (back > 0 ? back : go * 0.75)) * 1.5, z: mix(home.z, 0.35, back > 0 ? 1 - back : go), turn: home.turn })
  }
  // For the last blow the pet turns into its own great spirit (drawn by the effects), and comes back to celebrate.
  if (cut?.by === side && cut.kind === 'ko' && t > KO.charge && t < KO.pose - 200) return flip({ ...home, size: 1 - span(t, KO.charge, KO.charge + 250) })
  const won = cut?.by === side && ((cut.kind === 'ko' && t > KO.pose - 200) || cut.kind === 'end')
  if (won) {
    const x = cut.kind === 'ko' ? spot - 1.25 : home.x
    return flip({ size: cut.kind === 'ko' ? out(span(t, KO.pose - 200, KO.pose + 150)) : 1, x, y: Math.abs(Math.sin(t / 150)) * 0.35, z: 0.35, turn: 0.3 + Math.sin(t / 300) * 0.4 })
  }
  return flip(home)
}

export type View = { pos: [number, number, number]; look: [number, number, number]; fov: number }
const blend = (a: View, b: View, k: number): View => ({
  pos: [0, 1, 2].map((i) => mix(a.pos[i], b.pos[i], k)) as View['pos'],
  look: [0, 1, 2].map((i) => mix(a.look[i], b.look[i], k)) as View['look'],
  fov: mix(a.fov, b.fov, k),
})

/** While answering: both fighters at the sides of the screen, whatever its shape, with the question between them. */
export function guardView(aspect: number): View {
  const wide = 0.7 * aspect
  const d = Math.min(8.4, Math.max(6.2, HOME / (wide * Math.tan((17 * Math.PI) / 180))))
  const fov = (Math.atan(HOME / (wide * d)) * 360) / Math.PI
  return { pos: [0, 1.95, d], look: [0, 1.32, 0], fov: Math.min(74, Math.max(30, fov)) }
}

/** `cut: true` jumps straight to the shot; otherwise the camera glides there from the one before. */
type Shot = View & { at: number; cut?: boolean }
const HIT_SHOTS: Shot[] = [
  { at: 300, pos: [-5.0, 1.75, 2.9], look: [0.2, 1.15, 0], fov: 40 },
  { at: 780, pos: [0.6, 1.2, 5.0], look: [1.7, 1.25, 0], fov: 40 },
  { at: 960, pos: [1.0, 1.05, 4.2], look: [2.2, 1.3, 0], fov: 38 },
  { at: 1750, pos: [4.4, 1.6, 4.9], look: [2.2, 1.2, 0], fov: 40 },
]
const KO_SHOTS: Shot[] = [
  { at: 0, pos: [-1.15, 1.35, 2.0], look: [-2.9, 1.62, 0], fov: 34, cut: true },
  { at: 880, pos: [-1.35, 1.5, 1.55], look: [-2.95, 1.66, 0], fov: 32 },
  { at: 890, pos: [-1.6, 0.6, 5.2], look: [-2.2, 1.9, -0.6], fov: 48, cut: true },
  { at: 2080, pos: [-1.0, 0.45, 6.2], look: [-1.9, 2.5, -0.6], fov: 54 },
  { at: 2090, pos: [4.6, 0.5, 4.6], look: [-0.4, 3.4, 0], fov: 56, cut: true },
  { at: 2650, pos: [4.9, 0.5, 5.0], look: [0.3, 4.9, 0], fov: 62 },
  { at: 3040, pos: [5.2, 0.8, 5.4], look: [1.8, 1.8, 0], fov: 56 },
  { at: 3050, pos: [1.0, 2.3, 8.2], look: [2.9, 1.7, 0], fov: 44, cut: true },
  { at: 4390, pos: [6.3, 1.6, 6.0], look: [3.4, 1.3, 0], fov: 42 },
]

/** The camera at real time `t`. `spot`: where the winner poses, so the last shot frames them beside the results. */
export function cutView(cut: Cut | null, t: number, aspect: number, spot = 0): View & { shake: number } {
  const guard = guardView(aspect)
  if (!cut) return { ...guard, shake: 0 }
  // Narrow screens need a wider lens to keep the same people in the picture.
  const lens = Math.min(1.5, Math.max(1, 1.5 / aspect))
  if (cut.kind === 'intro') {
    const k = both(span(t, 200, 2500))
    const a = -1.1 * (1 - k)
    const far: View = { pos: [Math.sin(a) * 8.2, mix(5.4, guard.pos[1], k), Math.cos(a) * 8.2], look: [0, mix(3.2, guard.look[1], k), mix(-3, 0, k)], fov: 58 }
    return { ...blend(far, guard, both(span(t, 1300, 2800))), shake: 0 }
  }
  if (cut.kind === 'end') return { ...guard, shake: 0 }
  const m = cut.by === 'them' ? -1 : 1
  const mirror = (v: View): View => ({ ...v, pos: [v.pos[0] * m, v.pos[1], v.pos[2]], look: [v.look[0] * m, v.look[1], v.look[2]] })
  if (cut.kind === 'hit') return { ...mirror(play([{ at: 0, ...mirror(guard) }, ...HIT_SHOTS.map((s) => ({ ...s, fov: s.fov * lens })), { at: 2350, ...mirror(guard) }], t)), shake: shake(t, HIT.impact, 300) + shake(t, HIT.pet + HIT.freeze, 180) * 0.5 }
  // After the blow the camera comes round to the winner, who stands a little to one side: the results go on the other.
  const portrait: Shot[] = [
    { at: 4900, pos: [spot + 1.6, 1.0, 4.9], look: [spot + 0.5, 1.75, 0], fov: 40 },
    { at: KO.length, pos: [spot + 1.15, 1.35, 5.4], look: [spot + 1.15, 1.45, 0], fov: 40 },
  ]
  return { ...mirror(play([...KO_SHOTS, ...portrait].map((s) => ({ ...s, fov: s.fov * lens })), t)), shake: shake(t, KO.impact, 700) * 1.6 + 0.12 * span(t, KO.charge, KO.leap) * (t < KO.leap ? 1 : 0) }
}
const shake = (t: number, at: number, ms: number) => (t >= at && t < at + ms ? (1 - (t - at) / ms) ** 2 : 0)
function play(shots: Shot[], t: number): View {
  let i = 0
  while (i + 1 < shots.length && shots[i + 1].at <= t) i++
  const a = shots[i]
  const b = shots[i + 1]
  return !b || b.cut || t < a.at ? a : blend(a, b, both(span(t, a.at, b.at)))
}

/** How dark the arena goes round the fighters (0 day, 1 dark) while the last blow gathers. */
export const gloom = (cut: Cut | null, t: number) => (cut?.kind === 'ko' ? both(span(t, 0, 500)) * (1 - both(span(t, KO.slowTo, KO.land + 300))) * 0.95 : cut?.kind === 'hit' ? both(span(t, 0, 250)) * (1 - both(span(t, 1300, 2000))) * 0.35 : 0)
/** How wildly the crowd jumps (0 sitting, 1 on its feet). */
export const crowdJoy = (cut: Cut | null, t: number) => (cut?.kind === 'ko' ? 0.25 + 0.75 * span(t, KO.impact, KO.impact + 900) : cut?.kind === 'hit' ? 0.25 + 0.75 * span(t, HIT.impact, HIT.impact + 200) * (1 - span(t, 1900, 2500)) : cut?.kind === 'intro' ? 0.6 : cut?.kind === 'end' ? 1 : 0.2)
