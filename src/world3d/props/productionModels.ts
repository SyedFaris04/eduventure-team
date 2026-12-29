import {
  ConeGeometry, CylinderGeometry, DodecahedronGeometry, Group, Mesh, OctahedronGeometry, SphereGeometry,
  type BufferGeometry, type Material,
} from 'three'
import type { BuildingId, Resource } from '../../game/buildings'
import { worldMaterial, worldShape } from '../art/world'
import { geometry, glow, material } from '../hero/materials'

/**
 * Production buildings on My island (decision #76), built from simple shapes like the other props. Each stands on a
 * 2 × 2 plot centred on its group's origin and gains parts as it levels up; level 0 is the empty, roped-off plot.
 */
const box = geometry('box')
const cyl = new CylinderGeometry(0.5, 0.5, 1, 10)
const roofGeo = new ConeGeometry(0.75, 0.5, 4)
const rockGeo = new DodecahedronGeometry(0.5)
const nugget = new OctahedronGeometry(0.07)
const ball = new SphereGeometry(0.5, 16, 12)

const mat = material
const M = {
  wood: mat('#8a5a32'),
  darkWood: mat('#5c3a1e'),
  roof: mat('#b5543a'),
  stone: mat('#a19d93'),
  stoneDark: mat('#7d786e'),
  leaf: mat('#5fa83a'),
  leafLight: mat('#8bc34a'),
  soil: mat('#6b4a2e'),
  gold: mat('#f2c14e'),
  rope: mat('#d8c08a'),
  board: mat('#e8d1a0'),
  dark: mat('#1d1610'),
  flag: mat('#e35d5b'),
  flower: mat('#f48fb1'),
  lamp: glow('#ffe082'),
  water: mat('#4fb0dd'),
  white: mat('#ffffff'),
}

function part(g: Group, geo: BufferGeometry, m: Material, at: [number, number, number], scale: [number, number, number], rot: [number, number, number] = [0, 0, 0]) {
  // Rounds of leaf are real leaves.
  const leafy = geo === ball && (m === M.leaf || m === M.leafLight)
  const mesh = leafy ? new Mesh(worldShape('puff', m === M.leaf ? '#6fbf4a' : '#a4dc62'), worldMaterial('puff')) : new Mesh(geo, m)
  mesh.position.set(...at)
  mesh.scale.set(...scale)
  mesh.rotation.set(...rot)
  mesh.castShadow = true
  g.add(mesh)
  return mesh
}

function flag(g: Group, x: number, y: number, z: number) {
  part(g, cyl, M.darkWood, [x, y + 0.3, z], [0.04, 0.6, 0.04])
  part(g, box, M.flag, [x + 0.14, y + 0.5, z], [0.26, 0.16, 0.02])
}

function plot(): Group {
  const g = new Group()
  g.name = 'plot'
  part(g, box, M.soil, [0, 0.01, 0], [1.7, 0.02, 1.7])
  for (const [x, z] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) part(g, cyl, M.wood, [x, 0.22, z], [0.08, 0.44, 0.08])
  part(g, box, M.rope, [0, 0.36, -0.85], [1.7, 0.03, 0.03])
  part(g, box, M.rope, [0, 0.36, 0.85], [1.7, 0.03, 0.03])
  part(g, box, M.rope, [-0.85, 0.36, 0], [0.03, 0.03, 1.7])
  part(g, box, M.rope, [0.85, 0.36, 0], [0.03, 0.03, 1.7])
  // The "for sale" sign at the front.
  part(g, cyl, M.darkWood, [0.4, 0.35, 0.5], [0.05, 0.7, 0.05])
  part(g, box, M.board, [0.4, 0.62, 0.52], [0.5, 0.3, 0.04])
  return g
}

function lumberCamp(g: Group, level: number) {
  part(g, box, M.wood, [-0.35, 0.35, -0.35], [0.9, 0.7, 0.8])
  part(g, box, M.dark, [-0.35, 0.28, 0.06], [0.28, 0.5, 0.02])
  part(g, roofGeo, M.roof, [-0.35, 0.95, -0.35], [1, 1, 1], [0, Math.PI / 4, 0])
  // The log pile grows: one more log each level.
  const logs = level + 1
  for (let i = 0; i < logs; i++) {
    const row = i < 3 ? 0 : i < 5 ? 1 : 2
    const col = i < 3 ? i : i < 5 ? i - 3 + 0.5 : 1
    part(g, cyl, M.wood, [0.55, 0.11 + row * 0.2, 0.05 + col * 0.24 - 0.24], [0.2, 0.75, 0.2], [Math.PI / 2, 0, 0])
  }
  part(g, cyl, M.darkWood, [0.45, 0.14, 0.65], [0.34, 0.28, 0.34])
  part(g, box, M.wood, [0.45, 0.38, 0.65], [0.04, 0.3, 0.04], [0, 0, 0.3])
  part(g, box, M.stoneDark, [0.41, 0.5, 0.65], [0.12, 0.08, 0.03], [0, 0, 0.3])
  if (level >= 3) {
    part(g, box, M.wood, [-0.45, 0.3, 0.6], [0.7, 0.06, 0.2])
    for (const x of [-0.7, -0.2]) part(g, box, M.darkWood, [x, 0.14, 0.6], [0.05, 0.28, 0.05])
  }
  if (level >= 4) part(g, box, M.darkWood, [-0.85, 0.25, -0.35], [0.08, 0.5, 0.7])
  if (level >= 5) flag(g, -0.35, 1.15, -0.35)
}

function stoneQuarry(g: Group, level: number) {
  const rocks: [number, number, number, number][] = [
    [-0.4, 0.3, -0.4, 0.75], [0.1, 0.22, -0.55, 0.55], [-0.6, 0.18, 0.05, 0.45], [0.35, 0.16, -0.2, 0.36], [-0.15, 0.15, -0.05, 0.32],
  ]
  rocks.slice(0, 2 + level).forEach(([x, y, z, s], i) => part(g, rockGeo, i % 2 ? M.stoneDark : M.stone, [x, y, z], [s, s * 0.8, s], [0, i, 0]))
  // A little wooden crane lifting a block.
  part(g, box, M.wood, [0.55, 0.55, 0.25], [0.08, 1.1, 0.08])
  part(g, box, M.wood, [0.3, 1.08, 0.25], [0.6, 0.07, 0.07])
  part(g, box, M.rope, [0.05, 0.85, 0.25], [0.02, 0.4, 0.02])
  part(g, box, M.stone, [0.05, 0.58, 0.25], [0.18, 0.16, 0.18])
  // The cart.
  part(g, box, M.wood, [0.05, 0.22, 0.65], [0.5, 0.2, 0.3])
  for (const [x, z] of [[-0.15, 0.5], [0.25, 0.5], [-0.15, 0.8], [0.25, 0.8]]) part(g, cyl, M.darkWood, [x, 0.08, z], [0.14, 0.04, 0.14], [Math.PI / 2, 0, 0])
  for (let i = 0; i < Math.min(level, 4); i++) part(g, rockGeo, M.stone, [-0.1 + i * 0.1, 0.36, 0.65], [0.12, 0.1, 0.12])
  if (level >= 5) flag(g, 0.55, 1.1, 0.25)
}

function herbGarden(g: Group, level: number) {
  const beds = Math.min(level + 1, 4)
  for (let b = 0; b < beds; b++) {
    const z = -0.6 + b * 0.4
    part(g, box, M.soil, [-0.1, 0.07, z], [1.1, 0.14, 0.3])
    for (let i = 0; i < 4; i++) {
      const x = -0.5 + i * 0.27
      part(g, ball, (b + i) % 2 ? M.leaf : M.leafLight, [x, 0.22, z], [0.17, 0.2, 0.17])
      if (level >= 4 && (b + i) % 3 === 0) part(g, ball, M.flower, [x + 0.04, 0.33, z], [0.07, 0.07, 0.07])
    }
  }
  // A watering can and a barrel of water.
  part(g, cyl, M.wood, [0.72, 0.22, -0.55], [0.32, 0.44, 0.32])
  part(g, cyl, M.water, [0.72, 0.45, -0.55], [0.28, 0.02, 0.28])
  part(g, cyl, M.stoneDark, [0.72, 0.1, 0.5], [0.16, 0.2, 0.16])
  part(g, cyl, M.stoneDark, [0.6, 0.15, 0.5], [0.03, 0.22, 0.03], [0, 0, 1])
  if (level >= 3) for (const z of [-0.85, 0.85]) part(g, box, M.wood, [-0.1, 0.15, z], [1.3, 0.05, 0.04])
  if (level >= 5) flag(g, 0.72, 0.45, -0.55)
}

function goldMine(g: Group, level: number) {
  // The hillside with the mine's mouth, framed in timber.
  part(g, rockGeo, M.stoneDark, [-0.15, 0.45, -0.45], [1.5, 0.9, 0.9])
  part(g, box, M.dark, [-0.15, 0.3, -0.05], [0.42, 0.55, 0.1])
  part(g, box, M.wood, [-0.4, 0.32, 0.02], [0.08, 0.64, 0.08])
  part(g, box, M.wood, [0.1, 0.32, 0.02], [0.08, 0.64, 0.08])
  part(g, box, M.wood, [-0.15, 0.66, 0.02], [0.6, 0.08, 0.1])
  // Rails out of the mine and a cart full of gold: more nuggets each level.
  for (const x of [-0.25, -0.05]) part(g, box, M.stoneDark, [x, 0.02, 0.45], [0.03, 0.03, 0.9])
  part(g, box, M.darkWood, [-0.15, 0.22, 0.55], [0.4, 0.22, 0.32])
  for (let i = 0; i < level * 2 + 1; i++) part(g, nugget, M.gold, [-0.28 + (i % 4) * 0.09, 0.37 + Math.floor(i / 4) * 0.06, 0.48 + ((i * 7) % 3) * 0.07], [1, 1, 1], [i, i, 0])
  part(g, box, M.wood, [0.6, 0.12, 0.55], [0.3, 0.24, 0.3])
  if (level >= 3) {
    part(g, cyl, M.darkWood, [0.4, 0.35, 0.05], [0.04, 0.7, 0.04])
    part(g, ball, M.lamp, [0.4, 0.74, 0.05], [0.12, 0.14, 0.12])
  }
  if (level >= 4) part(g, rockGeo, M.gold, [0.6, 0.32, 0.55], [0.14, 0.1, 0.14])
  if (level >= 5) flag(g, -0.15, 0.85, -0.45)
}

const BUILD: Record<BuildingId, (g: Group, level: number) => void> = { lumber_camp: lumberCamp, stone_quarry: stoneQuarry, herb_garden: herbGarden, gold_mine: goldMine }

/** The building at a level (0 = the empty plot), centred on its 2 × 2 plot. */
export function buildBuilding(id: BuildingId, level: number): Group {
  if (level <= 0) return plot()
  const g = new Group()
  g.name = `${id}-${level}`
  BUILD[id](g, level)
  return g
}

/** A floating bubble with what is ready to collect inside. */
export function buildBubble(resource: Resource): Group {
  const g = new Group()
  g.name = `bubble-${resource}`
  part(g, ball, M.white, [0, 0, 0], [0.5, 0.42, 0.18])
  part(g, cyl, M.white, [0, -0.24, 0], [0.08, 0.12, 0.08], [0, 0, 0.4])
  if (resource === 'gold') part(g, cyl, M.gold, [0, 0, 0.06], [0.24, 0.05, 0.24], [Math.PI / 2, 0, 0])
  if (resource === 'wood') part(g, cyl, M.wood, [0, 0, 0.06], [0.12, 0.3, 0.12], [0, 0, Math.PI / 2])
  if (resource === 'stone') part(g, rockGeo, M.stone, [0, 0, 0.06], [0.24, 0.2, 0.2])
  if (resource === 'herbs') part(g, ball, M.leaf, [0, 0, 0.06], [0.24, 0.16, 0.12], [0, 0, 0.5])
  return g
}
