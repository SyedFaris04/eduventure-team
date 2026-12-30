import { describe, expect, it } from 'vitest'
import { APPEARANCE_OPTIONS, shopValues } from '../../features/character/appearance'
import { cutLength, cutView, fighterPose, GATE, HIT, HOME, INTRO, KO, KO_SPOT, petPose, storyTime, styleOf, WEAPON_STYLE, type Cut, type Style } from './cuts'
import { FLOOR_R, seats, STAND_R } from './layout'

const hit: Cut = { id: 'h', kind: 'hit', by: 'me' }
const ko: Cut = { id: 'k', kind: 'ko', by: 'me' }
const intro: Cut = { id: 'i', kind: 'intro', by: null }
const STYLES: Style[] = ['blade', 'bow', 'magic', 'ink']
const every = (ms: number, step: number) => Array.from({ length: Math.ceil(ms / step) }, (_, i) => i * step)

describe('the timelines of a fight', () => {
  it('every weapon in the game has a way of fighting', () => {
    for (const w of [...APPEARANCE_OPTIONS.weapon, ...shopValues('weapon')]) expect(WEAPON_STYLE, w).toHaveProperty(w)
    expect(styleOf(undefined).style).toBe('blade')
  })

  it('the world stops for a beat on a blow, then goes on; the last one plays in slow motion', () => {
    expect(storyTime(hit, HIT.impact + HIT.freeze)).toBe(HIT.impact)
    expect(storyTime(ko, KO.impact + KO.freeze)).toBe(KO.impact)
    const slow = storyTime(ko, KO.slowTo) - storyTime(ko, KO.impact + KO.freeze)
    expect(slow).toBeCloseTo((KO.slowTo - KO.impact - KO.freeze) * KO.slow)
    for (const cut of [hit, ko]) every(cutLength(cut), 10).reduce((last, t) => (expect(storyTime(cut, t)).toBeGreaterThanOrEqual(last), storyTime(cut, t)), 0)
  })

  it('nobody jumps from place to place, leaves the ring or sinks into the floor', () => {
    for (const cut of [intro, hit, ko])
      for (const style of STYLES)
        for (const side of ['me', 'them'] as const) {
          let last = fighterPose(cut, side, 0, style)
          for (const t of every(cutLength(cut), 10)) {
            const p = fighterPose(cut, side, t, style)
            const at = `${cut.kind} ${style} ${side} ${t}`
            expect(Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z), at).toBeLessThan(0.45)
            expect(Math.hypot(p.x, p.z), at).toBeLessThan(FLOOR_R)
            expect(p.y, at).toBeGreaterThanOrEqual(0)
            last = p
          }
        }
  })

  it('they come out of their gates and end the walk and a blow on guard, face to face', () => {
    expect(fighterPose(intro, 'me', 0, 'blade').x).toBeCloseTo(-GATE.x)
    for (const [cut, t] of [[intro, INTRO.length], [hit, HIT.length]] as const)
      for (const style of STYLES) {
        const [a, b] = (['me', 'them'] as const).map((side) => fighterPose(cut, side, t, style))
        expect(a.x).toBeCloseTo(-HOME, 1)
        expect(b.x).toBeCloseTo(HOME, 1)
        expect(a.turn).toBeCloseTo(-b.turn, 2)
      }
  })

  it('when the other player attacks, the same scene plays in a mirror', () => {
    for (const t of every(KO.length, 200)) {
      const mine = fighterPose(ko, 'me', t, 'magic')
      const theirs = fighterPose({ ...ko, by: 'them' }, 'them', t, 'magic')
      expect([theirs.x, theirs.y, theirs.turn]).toEqual([-mine.x || 0, mine.y, -mine.turn].map((v) => v || 0))
      const [a, b] = [cutView(ko, t, 1.78, KO_SPOT.magic), cutView({ ...ko, by: 'them' }, t, 1.78, KO_SPOT.magic)]
      expect(b.pos[0]).toBeCloseTo(-a.pos[0])
      expect(b.pos[1]).toBeCloseTo(a.pos[1])
    }
  })

  it('at the end the loser is down, and the winner stands, with the pet, to one side of the results', () => {
    for (const style of STYLES) {
      expect(fighterPose(ko, 'them', KO.length, style).move).toBe('fall')
      expect(fighterPose(ko, 'me', KO.length, style)).toMatchObject({ move: 'cheer', y: 0 })
      const view = cutView(ko, KO.length, 1.78, KO_SPOT[style])
      expect(view.look[0]).toBeGreaterThan(KO_SPOT[style] + 0.5) // the camera looks past them: they are on the left
      expect(petPose(ko, 'me', KO.length, KO_SPOT[style]).size).toBe(1)
    }
  })

  it('both fighters stay in the picture while answering, on any screen', () => {
    for (const aspect of [4 / 3, 16 / 9, 2.16, 2.4]) {
      const v = cutView(null, 0, aspect)
      const half = Math.tan((v.fov * Math.PI) / 360) * v.pos[2] * aspect
      expect(HOME / half, String(aspect)).toBeLessThan(0.85)
      expect(HOME / half, String(aspect)).toBeGreaterThan(0.5)
    }
  })
})

describe('the crowd', () => {
  it('sits in the stands, nobody on anybody’s lap', () => {
    const all = seats(300, 5)
    expect(all.length).toBeGreaterThan(200)
    all.forEach((s, i) => {
      const r = Math.hypot(s.x, s.z)
      expect(r).toBeGreaterThan(FLOOR_R)
      expect(r).toBeLessThan(STAND_R)
      for (const o of all.slice(i + 1)) expect(Math.hypot(o.x - s.x, o.z - s.z)).toBeGreaterThan(0.4)
    })
  })
})
