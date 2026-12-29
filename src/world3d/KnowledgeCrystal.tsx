import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, CylinderGeometry, MeshBasicMaterial, OctahedronGeometry, SphereGeometry, type Group } from 'three'
import type { GameMap } from '../game/map'
import { useStoryStore } from '../features/story/storyApi'
import { toon } from './art/toon'
import { crystalLook, crystalRestored } from './crystalLook'

const plinth = new CylinderGeometry(0.42, 0.5, 0.32, 8)
const plinthMat = toon({ color: '#b9b4c8' })
const gem = new OctahedronGeometry(0.34)
const puff = new SphereGeometry(0.5, 12, 8)

/**
 * Greenhaven's Knowledge Crystal: corrupted until the player wins the chapter's crystal quest, then restored for good.
 * Drawn on its own, not with the instanced props, because its look follows the story.
 */
export function KnowledgeCrystal({ map, reduced }: { map: GameMap; reduced: boolean }) {
  const at = useMemo(() => map.props.find((p) => p.kind === 'knowledge_crystal'), [map])
  const restored = useStoryStore((s) => crystalRestored(s.state?.done ?? []))
  const look = crystalLook(restored)
  const gemMat = useMemo(() => toon({ color: look.color, emissive: look.color, emissiveIntensity: look.glow }), [look.color, look.glow])
  const haloMat = useMemo(() => new MeshBasicMaterial({ color: look.color, transparent: true, opacity: restored ? 0.22 : 0.08, blending: AdditiveBlending, depthWrite: false }), [look.color, restored])
  const fogMat = useMemo(() => new MeshBasicMaterial({ color: '#4a2370', transparent: true, opacity: 0.28, depthWrite: false }), [])
  const spin = useRef<Group>(null)
  const fog = useRef<Group>(null)

  useFrame(() => {
    if (reduced) return
    const t = performance.now() / 1000
    if (spin.current) {
      spin.current.rotation.y = t * (restored ? 0.8 : 0.2)
      spin.current.position.y = 1.05 + Math.sin(t * 1.5) * 0.06
    }
    // A corrupted crystal flickers, as if it can't hold its light.
    if (!restored) gemMat.emissiveIntensity = look.glow + Math.max(0, Math.sin(t * 7.3) * Math.sin(t * 2.1)) * look.flicker
    if (fog.current) fog.current.rotation.y = -t * 0.3
  })

  if (!at) return null
  return (
    <group position={[at.x + 0.5, 0, at.y + 0.5]} name={restored ? 'knowledge-crystal-restored' : 'knowledge-crystal-corrupted'}>
      <mesh geometry={plinth} material={plinthMat} position={[0, 0.16, 0]} castShadow receiveShadow />
      <group ref={spin} position={[0, 1.05, 0]}>
        <mesh geometry={gem} material={gemMat} scale={[1, 1.7, 1]} castShadow />
        <mesh geometry={puff} material={haloMat} scale={restored ? 1.5 : 1.1} />
      </group>
      {look.fog && (
        <group ref={fog}>
          {[0, 2.1, 4.2].map((a) => (
            <mesh key={a} geometry={puff} material={fogMat} position={[Math.cos(a) * 0.45, 0.6 + (a % 1) * 0.3, Math.sin(a) * 0.45]} scale={[0.8, 0.55, 0.8]} />
          ))}
        </group>
      )}
    </group>
  )
}
