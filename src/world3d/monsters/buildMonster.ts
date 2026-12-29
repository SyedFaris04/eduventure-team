import { Group, Mesh } from 'three'
import type { BossId, MonsterKind } from '../../game/map'
import { buildCreature } from '../art/creature'
import { geometry, glow } from '../hero/materials'
import type { Shape } from '../hero/parts'

export const MONSTER_KINDS: MonsterKind[] = ['sproutling', 'pebblewing', 'dinobud', 'hornbill', 'tapir', 'pangolin', 'cubelet', 'hexowl', 'pisnake', 'bugsy', 'bytebot', 'loopy', 'wordworm', 'alphabat', 'commaleon']
export const BOSS_IDS: BossId[] = ['guardian', 'raja_rafflesia', 'abacus_titan', 'glitch_golem', 'lexicon_dragon']

/** Our own monsters (art/creatures.py), one world unit ≈ one tile. Feet on y = 0, facing +z. */
export const buildMonster = (kind: MonsterKind | BossId): Group => buildCreature(kind)

/** The golden ring and floating star over a Returning monster (a topic come back for review). */
export function buildReturningMarker(): Group {
  const g = new Group()
  const parts: [Shape, string, [number, number, number], [number, number, number]][] = [
    ['ring', '#ffd54f', [0, 0.03, 0], [1.1, 1.1, 0.3]],
    ['octa', '#ffe082', [0, 1.25, 0], [0.15, 0.22, 0.15]],
    ['sphere', '#fff3c4', [0, 1.25, 0], [0.08, 0.08, 0.08]],
  ]
  for (const [shape, colour, at, size] of parts) {
    const m = new Mesh(geometry(shape), glow(colour))
    m.position.set(...at)
    m.scale.set(...size)
    if (shape === 'ring') m.rotation.x = Math.PI / 2
    g.add(m)
  }
  return g
}
