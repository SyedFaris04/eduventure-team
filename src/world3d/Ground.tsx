import { useLayoutEffect, useMemo, useRef } from 'react'
import { BoxGeometry, Color, InstancedMesh, Object3D, type BufferGeometry, type Material } from 'three'
import type { GameMap } from '../game/map'
import { toon } from './art/toon'
import { worldMaterial, worldShape } from './art/world'
import { groundMaterial } from './groundPaint'
import { geometry } from './hero/materials'
import { THEMES, tileColour } from './themes'

export const GROUND_DEPTH = 0.6 // the island is a slab from y −0.6 to 0; ponds sit at −0.15 and the sea at −0.5

// Small stable hash so the world looks the same on every visit.
const hash = (x: number, y: number, k = 0) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453
  return s - Math.floor(s)
}

type Inst = { x: number; y: number; z: number; sx?: number; sy?: number; sz?: number; ry?: number; colour?: string }
/** One InstancedMesh for many copies of the same shape. */
function Instances({ geometry, material, items, castShadow = false, receiveShadow = true }: { geometry: BufferGeometry; material: Material; items: Inst[]; castShadow?: boolean; receiveShadow?: boolean }) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new Object3D()
    const c = new Color()
    items.forEach((it, i) => {
      o.position.set(it.x, it.y, it.z)
      o.rotation.set(0, it.ry ?? 0, 0)
      o.scale.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      if (it.colour) m.setColorAt(i, c.set(it.colour))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [items])
  if (!items.length) return null
  return <instancedMesh key={items.length} ref={ref} args={[geometry, material, items.length]} castShadow={castShadow} receiveShadow={receiveShadow} frustumCulled={false} />
}

const FLOWERS = ['flower_pink', 'flower_white', 'flower_gold', 'flower_blue'] as const
const PLANKS = ['#c18f5e', '#b47f50', '#cb9b69']

/**
 * A place's ground: one painted sheet (groundPaint.ts) with banks at the water, cliffs around the island, wooden bridges
 * and the jetty, and on top of it grass and flowers. `lush` (High graphics) grows a thick meadow.
 */
export function Ground({ map, lush = false }: { map: GameMap; lush?: boolean }) {
  const top = useMemo(() => groundMaterial(map), [map])
  const bank = useMemo(() => groundMaterial(map, '#9a7358'), [map])
  const mat = useMemo(() => ({ wood: toon({}), post: toon({ color: '#8a5a38' }), earth: toon({ color: '#8b7894' }), bed: toon({ color: THEMES[map.theme].bed }) }), [map.theme])
  const unit = useMemo(() => new BoxGeometry(1, 1, 1), [])

  const parts = useMemo(() => {
    const planks: Inst[] = []
    const posts: Inst[] = []
    const walls: Inst[] = []
    const cliffs: Inst[] = []
    const flowers: Record<string, Inst[]> = {}
    const wet = (x: number, y: number) => ['water', 'jetty', 'bridge'].includes(map.cells[y]?.[x]?.tile ?? '')
    const open = (x: number, y: number) => ['water', 'jetty'].includes(map.cells[y]?.[x]?.tile ?? '')
    // Cliffs along the island's edge, left open where water or the jetty meets the sea.
    const edge = (x: number, z: number, ry: number, k: number) => cliffs.push({ x, y: 0, z, ry, sy: 0.9 + hash(k, ry) * 0.25, sx: 1.04 })
    for (let x = 0; x < map.width; x++) {
      if (!open(x, 0)) edge(x + 0.5, -0.02, Math.PI, x)
      if (!open(x, map.height - 1)) edge(x + 0.5, map.height + 0.02, 0, x)
    }
    for (let y = 0; y < map.height; y++) {
      if (!open(0, y)) edge(-0.02, y + 0.5, -Math.PI / 2, y)
      if (!open(map.width - 1, y)) edge(map.width + 0.02, y + 0.5, Math.PI / 2, y)
    }
    map.cells.forEach((row, y) =>
      row.forEach((cell, x) => {
        const cx = x + 0.5
        const cz = y + 0.5
        const colour = () => PLANKS[Math.floor(hash(x, y, planks.length % 7) * PLANKS.length)]
        if (cell.tile === 'jetty') {
          // Jetty boards run across the way you walk out to sea, on posts standing in the water.
          for (let i = 0; i < 4; i++) planks.push({ x: cx + (hash(x, y, i) - 0.5) * 0.05, y: -0.02, z: y + 0.125 + i * 0.25, sx: 1.06, sy: 0.075, sz: 0.215, colour: colour() })
          for (const side of [-1, 1]) posts.push({ x: cx + side * 0.49, y: -0.32, z: cz, sx: 0.13, sy: 0.95, sz: 0.13 })
        }
        if (cell.tile === 'bridge') {
          // Planks lie across the way you walk (the bridge runs along the row), with a small gap between them.
          for (let i = 0; i < 4; i++) planks.push({ x: x + 0.125 + i * 0.25, y: 0.0, z: cz + (hash(x, y, i) - 0.5) * 0.05, sx: 0.215, sy: 0.075, sz: 1.16, colour: colour() })
          for (const side of [-1, 1]) posts.push({ x: cx, y: 0.12, z: cz + side * 0.58, sx: 0.11, sy: 0.56, sz: 0.11 }, { x: cx, y: 0.32, z: cz + side * 0.58, sx: 1.02, sy: 0.065, sz: 0.065 }, { x: cx, y: 0.16, z: cz + side * 0.58, sx: 1.02, sy: 0.05, sz: 0.05 })
        }
        if (wet(x, y)) return
        // Earth walls under the turf, set back a little, wherever land meets water.
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (wet(x + dx, y + dy)) walls.push({ x: cx + dx * 0.36, y: -0.36, z: cz + dy * 0.36, sx: dx ? 0.2 : 1.2, sy: 0.66, sz: dy ? 0.2 : 1.2 })
        const blooms = cell.tile === 'flowers' ? 4 : cell.tile === 'grass' && !cell.prop && hash(x, y, 5) > 0.86 ? 1 : 0
        for (let i = 0; i < blooms; i++) {
          // Flowers of a kind grow together.
          const kind = FLOWERS[Math.floor(hash(x >> 2, y >> 2, 3) * 3.99 + (hash(x, y, i + 3) > 0.7 ? 1 : 0)) % 4]
          const s = 0.85 + hash(x, y, i + 12) * 0.5
          ;(flowers[kind] ??= []).push({ x: x + 0.12 + hash(x, y, i) * 0.76, y: 0, z: y + 0.12 + hash(x, y, i + 9) * 0.76, ry: hash(x, y, i + 6) * 6, sx: s, sy: s, sz: s })
        }
      }),
    )
    return { planks, posts, walls, cliffs, flowers }
  }, [map])

  const grass = useMemo(() => {
    const short: Inst[] = []
    const tall: Inst[] = []
    const green = new Color(tileColour(map.theme, 'grass'))
    map.cells.forEach((row, y) =>
      row.forEach((cell, x) => {
        if ((cell.tile !== 'grass' && cell.tile !== 'flowers') || cell.prop) return
        const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !['grass', 'flowers'].includes(map.cells[y + dy]?.[x + dx]?.tile ?? 'grass'))
        const n = lush ? 3 : hash(x, y, 2) > 0.45 ? 1 : 0
        for (let i = 0; i < n; i++) {
          const c = green.clone().offsetHSL(-0.01 + hash(x, y, i + 61) * 0.02, 0.02, -0.035 + hash(x, y, i + 60) * 0.09)
          const s = 0.75 + hash(x, y, i + 90) * 0.55
          const pad = near ? 0.24 : 0.04 // stay off the paths
          const at = { x: x + pad + hash(x, y, i + 50) * (1 - pad * 2), y: 0, z: y + pad + hash(x, y, i + 70) * (1 - pad * 2), ry: hash(x, y, i + 80) * 6.3, sx: s, sy: s, sz: s, colour: `#${c.getHexString()}` }
          ;(hash(x, y, i + 33) > 0.82 ? tall : short).push(at)
        }
      }),
    )
    return { short, tall }
  }, [map, lush])

  const sheet = (y: number, m: Material) => (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[map.width / 2, y, map.height / 2]} material={m} receiveShadow>
      <planeGeometry args={[map.width, map.height]} />
    </mesh>
  )
  return (
    <group>
      {sheet(0, top)}
      {sheet(-0.05, bank)}
      {sheet(-0.1, bank)}
      <Instances geometry={unit} material={mat.earth} items={parts.walls} />
      <Instances geometry={worldShape('grass')} material={worldMaterial('grass')} items={grass.short} />
      <Instances geometry={worldShape('grass_tall')} material={worldMaterial('grass_tall')} items={grass.tall} />
      {Object.entries(parts.flowers).map(([kind, items]) => (
        <Instances key={kind} geometry={worldShape(kind)} material={worldMaterial(kind)} items={items} />
      ))}
      <Instances geometry={geometry('box')} material={mat.wood} items={parts.planks} castShadow />
      <Instances geometry={geometry('box')} material={mat.post} items={parts.posts} castShadow />
      {/* The bed under the ponds, and mossy cliffs on all four sides dropping into the sea. */}
      <mesh position={[map.width / 2, -GROUND_DEPTH - 0.7, map.height / 2]} material={mat.bed}>
        <boxGeometry args={[map.width, 1.4, map.height]} />
      </mesh>
      <Instances geometry={worldShape('cliff', tileColour(map.theme, 'grass'))} material={worldMaterial('cliff')} items={parts.cliffs} />
    </group>
  )
}
