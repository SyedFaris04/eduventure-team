import type { BufferGeometry, MeshToonMaterial } from 'three'
import arenaKit from '../art/arena-kit.json'
import { join, Kit, type KitFile } from '../art/kit'
import { toon } from '../art/toon'

/** The colosseum and the training robot (art/arena.py). Only the arena page loads this file. */
export const ARENA = new Kit(arenaKit as unknown as KitFile)

const shapes = new Map<string, BufferGeometry>()
export function arenaShape(name: string, tint = '#ffffff'): BufferGeometry {
  const key = `${name}|${tint}`
  let g = shapes.get(key)
  if (!g) shapes.set(key, (g = join([{ mesh: ARENA.mesh(name), tint }])))
  return g
}
let clay: MeshToonMaterial | null = null
export const arenaMaterial = () => (clay ??= toon({ vertexColors: true, glow: true, rim: 0.16 }))
