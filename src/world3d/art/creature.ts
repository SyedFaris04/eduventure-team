import { BufferAttribute, Group, Mesh, type BufferGeometry, type Material } from 'three'
import { faceMaterial } from '../hero/materials'
import creatureKit from './creature-kit.json'
import { join, Kit, type KitFile } from './kit'
import { outline, toon } from './toon'

/** Pets, mascots, monsters and bosses (art/creatures.py). */
export const ZOO = new Kit(creatureKit as unknown as KitFile)
const FACES = creatureKit.faces as Record<string, Record<string, string>>

let clay: ReturnType<typeof toon> | null = null
const clayMaterial = () => (clay ??= toon({ vertexColors: true, glow: true }))

const shapes = new Map<string, BufferGeometry>()
/** One kit mesh in a colour. Shapes are shared, and there are few of them, so they stay for the whole visit. */
function shape(name: string, tint = '#ffffff'): BufferGeometry {
  const key = `${name}|${tint}`
  let g = shapes.get(key)
  if (!g) {
    const m = ZOO.mesh(name)
    g = join([{ mesh: m, tint }])
    if (m.uv) g.setAttribute('uv', new BufferAttribute(m.uv, 2))
    // Where the pet's own colour goes, for the coats of pet skins.
    if (m.tint) g.setAttribute('coat', new BufferAttribute(Float32Array.from(m.tint), 1))
    shapes.set(key, g)
  }
  return g
}

/** A model and its ink line, added to a group. */
export function addModel(to: Group, name: string, tint?: string, material: Material = clayMaterial()) {
  const g = shape(name, tint)
  const body = new Mesh(g, material)
  body.castShadow = true
  body.name = name
  const line = new Mesh(g, outline())
  line.name = 'line'
  to.add(body, line)
}

/** A creature standing on y = 0 and facing +z. Its parts are named groups (body, head, tail…), so they can move alone. */
export function buildCreature(name: string, tint?: string, skip: string[] = [], material?: Material): Group {
  const root = new Group()
  root.name = name
  for (const full of ZOO.names()) {
    const [owner, part] = full.split('/')
    if (owner !== name || part.includes('.') || skip.includes(part)) continue
    const g = new Group()
    g.name = part
    addModel(g, full, tint, material)
    for (const [key, style] of Object.entries(FACES[name] ?? {})) {
      const [on, kind] = key.split('.')
      if (on !== part) continue
      const face = new Mesh(shape(`${name}/${key}`), faceMaterial(`${kind as 'eyes'}:${style}`))
      face.name = kind
      face.renderOrder = 1
      g.add(face)
    }
    root.add(g)
  }
  return root
}
