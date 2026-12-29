import { useLayoutEffect, useMemo, useRef } from 'react'
import { InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type Material } from 'three'
import type { GameMap, PropKind } from '../game/map'
import { addSeeThrough } from './seeThrough'
import { worldMaterial, worldShape } from './art/world'
import { isCodeProp } from './props/codeProps'

export const hash = (x: number, y: number, k = 0) => {
  const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453
  return s - Math.floor(s)
}

type Placement = { model: string; x: number; z: number; ry: number; s: number }

/** Plants turn freely; buildings and monuments keep their fronts toward the camera side. */
const SPIN = new Set<PropKind>(['palm', 'fern', 'mangrove', 'mushroom', 'pine_snow', 'scroll_tree', 'holo_tree'])
/** Tiles covered from the top-left cell, for everything wider than one. */
const TILES: Partial<Record<PropKind, number>> = { house: 2, kampung_house: 2, academy: 3, language_hall: 3 }

/** Which model stands where: a prop kind can have several, chosen by its spot, so no two groves look the same. */
export function placements(map: GameMap): Placement[] {
  const at = (x: number, y: number) => map.cells[y]?.[x]?.prop
  return map.props.flatMap((p) => {
    const h = hash(p.x, p.y)
    const size = hash(p.x, p.y, 1)
    const half = (TILES[p.kind] ?? 1) / 2
    const put = (model: string, ry = 0, s = 1) => [{ model, x: p.x + half, z: p.y + half, ry, s }]
    switch (p.kind) {
      case 'tree': {
        const blossom = map.theme === 'kingdom' && hash(p.x, p.y, 4) > 0.5
        return put(blossom ? 'tree_c' : h > 0.45 ? 'tree_a' : 'tree_b', h * 6.283, 0.88 + size * 0.34)
      }
      case 'bush':
        return put(size > 0.5 ? 'bush_flowers' : 'bush', h * 6.283, 0.92 + h * 0.3)
      case 'rock':
        return put(['rock_a', 'rock_b', 'rock_c'][Math.floor(h * 3)], h * 6.283, 0.95 + h * 0.3)
      case 'house':
        return put(h > 0.5 ? 'house_a' : 'house_b')
      case 'well':
        return put('well')
      case 'fence': // along a row, unless the neighbours above or below are fences too
        return put('fence', at(p.x, p.y - 1) === 'fence' || at(p.x, p.y + 1) === 'fence' ? Math.PI / 2 : 0)
      default:
        return isCodeProp(p.kind) ? put(p.kind, SPIN.has(p.kind) ? h * 6.283 : 0, SPIN.has(p.kind) ? 0.88 + size * 0.3 : 1) : []
    }
  })
}

const STILL = new Matrix4()
export function PartInstances({ part, items, shadows }: { part: { geometry: BufferGeometry; material: Material; local: Matrix4 }; items: { x: number; z: number; ry: number; s: number }[]; shadows: boolean }) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const world = new Matrix4()
    items.forEach((it, i) => {
      world.compose(new Vector3(it.x, 0, it.z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), it.ry), new Vector3(it.s, it.s, it.s))
      m.setMatrixAt(i, world.multiply(part.local))
    })
    m.instanceMatrix.needsUpdate = true
    m.computeBoundingSphere()
  }, [items, part])
  // Scenery in front of the hero is cut away in a small circle, so trees and roofs never hide them.
  return <instancedMesh ref={ref} args={[part.geometry, addSeeThrough(part.material), items.length]} castShadow={shadows} receiveShadow frustumCulled={false} />
}

/** Every tree, house, rock and fence of a place: one draw per model, however many there are. */
export function Props({ map, shadows }: { map: GameMap; shadows: boolean }) {
  const groups = useMemo(() => {
    const by = new Map<string, Placement[]>()
    for (const p of placements(map)) by.set(p.model, [...(by.get(p.model) ?? []), p])
    return [...by].map(([model, items]) => ({ model, items, part: { geometry: worldShape(model), material: worldMaterial(model), local: STILL } }))
  }, [map])
  return (
    <group>
      {groups.map(({ model, items, part }) => (
        <PartInstances key={`${model}-${items.length}`} part={part} items={items} shadows={shadows} />
      ))}
    </group>
  )
}
