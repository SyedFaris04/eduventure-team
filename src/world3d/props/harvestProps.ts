import { Euler, Matrix4, type BufferGeometry, type Material } from 'three'
import type { CampBuild, PropKind } from '../../game/map'
import { worldMaterial, worldShape } from '../art/world'
import { geometry, glow, leafColour, material } from '../hero/materials'
import type { Shape } from '../hero/parts'

type V3 = [number, number, number]
export type Part = [Shape, Material, V3, V3, V3?]
export type HarvestKind = 'harvest_tree' | 'harvest_rock' | 'crystal' | 'herb'
export type ModelPart = { geometry: BufferGeometry; material: Material; local: Matrix4 }

const m = material

/** Harvest nodes, ready and regrowing. Ready trees carry fruit and herbs carry flowers, so players learn what to tap. */
const NODES: Record<HarvestKind, { ready: string; regrowing: string }> = {
  harvest_tree: { ready: 'fruit_tree', regrowing: 'stump' },
  harvest_rock: { ready: 'ore', regrowing: 'pebbles' },
  crystal: { ready: 'crystals', regrowing: 'pebbles' },
  herb: { ready: 'herbs', regrowing: 'sprout' },
}

/** The workbench and the camp builds (drawn once an island has built them). */
const CAMP: Record<'workbench' | CampBuild, () => Part[]> = {
  workbench: () => [
    ['box', m('#9c6b3c'), [0, 0.55, 0], [1.0, 0.1, 0.6]],
    ...([[-0.42, -0.24], [0.42, -0.24], [-0.42, 0.24], [0.42, 0.24]] as const).map(([x, z]): Part => ['box', m('#7a4f2a'), [x, 0.27, z], [0.08, 0.54, 0.08]]),
    ['box', m('#b8bec6'), [-0.2, 0.63, 0.05], [0.34, 0.03, 0.12]], // saw blade
    ['cylinder', m('#5a3d30'), [0.25, 0.65, -0.05], [0.05, 0.3, 0.05], [0, 0, Math.PI / 2]], // hammer handle
    ['box', m('#6f7680'), [0.38, 0.65, -0.05], [0.08, 0.1, 0.14]],
  ],
  camp_bench: () => [
    ['box', m('#9c6b3c'), [0, 0.38, 0], [1.1, 0.08, 0.36]],
    ['box', m('#8a5a33'), [0, 0.62, -0.16], [1.1, 0.26, 0.06]],
    ...([-0.45, 0.45] as const).map((x): Part => ['box', m('#7a4f2a'), [x, 0.19, 0], [0.08, 0.38, 0.3]]),
  ],
  camp_lantern: () => [
    ['cylinder', m('#5a3d30'), [0, 0.7, 0], [0.07, 1.4, 0.07]],
    ['box', m('#5a3d30'), [0.15, 1.38, 0], [0.32, 0.05, 0.05]],
    ['sphere', glow('#ffd54f'), [0.28, 1.22, 0], [0.16, 0.2, 0.16]],
  ],
  camp_flag: () => [
    ['cylinder', m('#cfd6df'), [0, 1.0, 0], [0.05, 2.0, 0.05]],
    ['box', m('#e85a4f'), [0.3, 1.75, 0], [0.55, 0.32, 0.02]],
    ['box', m('#f2c14e'), [0.3, 1.75, 0.012], [0.2, 0.12, 0.01]],
  ],
  whiteboard: () => [
    ...([-0.55, 0.55] as const).map((x): Part => ['box', m('#8a96a8'), [x, 0.7, 0], [0.06, 1.4, 0.06]]),
    ['box', m('#f7f9fc'), [0, 1.05, 0.03], [1.2, 0.75, 0.04]],
    ['box', m('#8a96a8'), [0, 0.66, 0.08], [1.2, 0.04, 0.12]],
    ['box', m('#4fa3d9'), [-0.25, 1.15, 0.06], [0.4, 0.03, 0.01]],
    ['box', m('#e85a4f'), [0.15, 0.98, 0.06], [0.5, 0.03, 0.01]],
    // Sticky notes, so the camp board looks used.
    ['box', m('#ffe66d'), [-0.4, 0.88, 0.06], [0.16, 0.16, 0.01]],
    ['box', m('#ff9ecd'), [0.42, 1.25, 0.06], [0.16, 0.16, 0.01]],
    ['box', m('#9be38b'), [0.38, 0.86, 0.06], [0.16, 0.16, 0.01]],
    ['box', m('#8fd3ff'), [-0.08, 1.28, 0.06], [0.16, 0.16, 0.01]],
  ],
}

export function toParts(parts: Part[]): ModelPart[] {
  return parts.map(([shape, mat, at, size, rot]) => ({
    // A round lump of leaves is a real crown of leaves.
    ...(shape === 'sphere' && leafColour(mat) ? { geometry: worldShape('puff', leafColour(mat)), material: worldMaterial('puff') } : { geometry: geometry(shape), material: mat }),
    local: new Matrix4().makeTranslation(...at).multiply(new Matrix4().makeRotationFromEuler(new Euler(...(rot ?? [0, 0, 0])))).multiply(new Matrix4().makeScale(...size)),
  }))
}

const STILL = new Matrix4()
export const harvestParts = (kind: HarvestKind, ready: boolean): ModelPart[] => {
  const name = NODES[kind][ready ? 'ready' : 'regrowing']
  return [{ geometry: worldShape(name), material: worldMaterial(name), local: STILL }]
}
const cache = new Map<string, ModelPart[]>()
export function campParts(kind: 'workbench' | CampBuild): ModelPart[] {
  let p = cache.get(kind)
  if (!p) cache.set(kind, (p = toParts(CAMP[kind]())))
  return p
}

export const HARVEST_KINDS: HarvestKind[] = ['harvest_tree', 'harvest_rock', 'crystal', 'herb']
export const isHarvestKind = (k: PropKind): k is HarvestKind => (HARVEST_KINDS as string[]).includes(k)
