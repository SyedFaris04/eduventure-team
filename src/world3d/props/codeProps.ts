import type { Group } from 'three'
import type { PropKind } from '../../game/map'
import { buildWorld } from '../art/world'

/** Buildings, monuments and plants that stand on the map as they are, each with a model of the same name (art/world.py). */
export const CODE_PROP_KINDS = ['palm', 'kampung_house', 'stall', 'fern', 'mangrove', 'mushroom', 'pine_snow', 'pillar', 'sundial', 'abacus_gate', 'server_tower', 'neon_lamp', 'robot_statue', 'holo_tree', 'academy', 'library_tower', 'signpost', 'scroll_tree', 'letter_block', 'language_hall'] as const satisfies readonly PropKind[]
export type CodePropKind = (typeof CODE_PROP_KINDS)[number]
export const isCodeProp = (k: PropKind): k is CodePropKind => (CODE_PROP_KINDS as readonly string[]).includes(k)

/** One prop as a plain group; its shape and paint are shared with every other copy. */
export const buildCodeProp = (kind: CodePropKind): Group => buildWorld(kind)
