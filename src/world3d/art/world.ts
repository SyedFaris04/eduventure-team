import { BufferGeometry, Group, Mesh, type MeshToonMaterial } from 'three'
import { addSeeThrough } from '../seeThrough'
import { addWind } from '../wind'
import { join, Kit, type KitFile } from './kit'
import { outline, toon } from './toon'
import worldKit from './world-kit.json'

/** Trees, rocks, houses and set pieces (art/world.py). */
export const WORLD = new Kit(worldKit as unknown as KitFile)

const shapes = new Map<string, BufferGeometry>()
export function worldShape(name: string, tint = '#ffffff'): BufferGeometry {
  const key = `${name}|${tint}`
  let g = shapes.get(key)
  if (!g) shapes.set(key, (g = join([{ mesh: WORLD.mesh(name), tint }])))
  return g
}

/** How much each plant sways; everything else stands still. */
const SWAY: Record<string, number> = { tree_a: 0.045, tree_b: 0.035, tree_c: 0.045, bush: 0.05, bush_flowers: 0.05, fern: 0.12, palm: 0.05, mangrove: 0.035, scroll_tree: 0.03, fruit_tree: 0.04, herbs: 0.05, sprout: 0.1, holo_tree: 0.03, grass: 0.5, grass_tall: 0.45, flower_pink: 0.3, flower_white: 0.3, flower_gold: 0.3, flower_blue: 0.3 }
const materials = new Map<number, MeshToonMaterial>()
/** The painted material for a world model, with its sway in the wind, cut away in front of the hero. */
export function worldMaterial(name: string): MeshToonMaterial {
  const sway = SWAY[name] ?? 0
  let m = materials.get(sway)
  if (!m) {
    m = toon({ vertexColors: true, glow: true, rim: sway ? 0.12 : 0.22 })
    if (sway) addWind(m, sway)
    materials.set(sway, addSeeThrough(m))
  }
  return m
}

/** One world model on its own (pictures, the welcome scene). `line`: with an ink line, for things close to the camera. */
export function buildWorld(name: string, { line = false, tint }: { line?: boolean; tint?: string } = {}): Group {
  const g = new Group()
  g.name = name
  const shape = worldShape(name, tint)
  const body = new Mesh(shape, worldMaterial(name))
  body.castShadow = body.receiveShadow = true
  g.add(body)
  if (line) g.add(new Mesh(shape, outline()))
  return g
}
