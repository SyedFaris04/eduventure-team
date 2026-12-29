import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshBasicMaterial, OctahedronGeometry, type Group } from 'three'
import type { GameMap } from '../game/map'
import { worldMaterial, worldShape } from './art/world'

const sparkGeo = new OctahedronGeometry(0.07)
const spark = new MeshBasicMaterial({ color: '#fff3a0' })

/** The island's hidden treasure chests (decision #71): closed ones twinkle, opened ones stay open. Not instanced: few. */
export function TreasureChests({ map, opened, reduced }: { map: GameMap; opened: Set<string>; reduced: boolean }) {
  const chests = useMemo(() => map.props.filter((p) => p.kind === 'treasure_chest'), [map])
  return (
    <>
      {chests.map((c) => (
        <Chest key={`${c.x},${c.y}`} x={c.x + 0.5} z={c.y + 0.5} open={opened.has(`${c.x},${c.y}`)} reduced={reduced} />
      ))}
    </>
  )
}

function Chest({ x, z, open, reduced }: { x: number; z: number; open: boolean; reduced: boolean }) {
  const twinkle = useRef<Group>(null)
  useFrame(() => {
    if (!twinkle.current || reduced) return
    const t = performance.now() / 1000
    twinkle.current.rotation.y = t * 1.5
    twinkle.current.position.y = 0.78 + Math.sin(t * 3) * 0.06
  })
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI / 4, 0]} name={open ? 'chest-open' : 'chest-closed'}>
      <mesh geometry={worldShape('chest')} material={worldMaterial('chest')} castShadow receiveShadow />
      {/* The lid hinges at the back: closed it sits on top, open it leans back. */}
      <mesh geometry={worldShape('chest_lid')} material={worldMaterial('chest_lid')} position={[0, 0.4, -0.21]} rotation={[open ? -1.9 : 0, 0, 0]} castShadow />
      {!open && (
        <group ref={twinkle} position={[0, 0.78, 0]}>
          <mesh geometry={sparkGeo} material={spark} />
        </group>
      )}
    </group>
  )
}
