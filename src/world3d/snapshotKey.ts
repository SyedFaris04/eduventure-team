import { PART_ORDER, type Appearance, type AppearancePart } from '../features/character/appearance'
import type { BossId, MonsterKind } from '../game/map'
import type { Pet } from '../features/pet/petRules'

/** What a still picture shows. Kept apart from the renderer so pages can key pictures without loading three.js. */
export type Subject = { kind: 'hero'; appearance: Appearance; /** The part to look at closely (a shoe, a hat); the whole hero without it. */ focus?: AppearancePart } | { kind: 'monster'; monster: MonsterKind } | { kind: 'boss'; boss: BossId }
  | { kind: 'pet'; pet: Pick<Pet, 'species' | 'stage' | 'form' | 'look'> }
  | { kind: 'islandItem'; id: string }

export function snapshotKey(s: Subject): string {
  if (s.kind === 'hero') return `hero:${s.focus ?? ''}:${PART_ORDER.map((p) => s.appearance[p]).join('|')}`
  if (s.kind === 'islandItem') return `island:${s.id}`
  if (s.kind === 'pet') return `pet:${[s.pet.species, s.pet.stage, s.pet.form, s.pet.look.hat, s.pet.look.neck, s.pet.look.dye, s.pet.look.skin].join('|')}`
  return s.kind === 'monster' ? `monster:${s.monster}` : `boss:${s.boss}`
}

/** Height ÷ width of each kind of picture. */
export const aspect = (s: Subject) => (s.kind === 'hero' ? 1.4 : 1)
