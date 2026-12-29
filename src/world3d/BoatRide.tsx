import { Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import type { Group, Mesh } from 'three'
import type { Appearance } from '../features/character/appearance'
import type { Theme } from '../game/map'
import { HeroModel } from './hero/HeroModel'
import { geometry, material } from './hero/materials'
import { worldMaterial, worldShape } from './art/world'
import { HERO_SCALE } from './Actors'
import { THEMES, tileColour } from './themes'
import { waterMaterial } from './Water'
import { windTime } from './wind'

/** Two gulls circling over the boat. */
function Gulls() {
  const ref = useRef<Group>(null)
  useFrame(() => {
    if (ref.current) ref.current.rotation.y = windTime.value * 0.5
  })
  const white = material('#ffffff')
  return (
    <group ref={ref} position={[0, 4.2, 0]}>
      {[3, -3.6].map((x, i) => (
        <group key={i} position={[x, i * 0.6, 0]}>
          <mesh geometry={geometry('box')} material={white} position={[-0.22, 0, 0]} scale={[0.45, 0.04, 0.14]} rotation={[0, 0, 0.35]} />
          <mesh geometry={geometry('box')} material={white} position={[0.22, 0, 0]} scale={[0.45, 0.04, 0.14]} rotation={[0, 0, -0.35]} />
        </group>
      ))}
    </group>
  )
}

function Scene({ hero, theme, durationMs, startedAt }: { hero: Appearance; theme: Theme; durationMs: number; startedAt: number }) {
  const boat = useRef<Group>(null)
  const island = useRef<Mesh>(null)
  const sea = useMemo(() => waterMaterial({ deep: THEMES[theme].water, shallow: THEMES[theme].shallow, amp: 0.12 }), [theme])
  useFrame((state) => {
    const t = state.clock.elapsedTime
    state.camera.lookAt(-1.5, 0.9, 6)
    windTime.value = t
    const p = Math.min(1, (performance.now() - startedAt) / durationMs)
    if (boat.current) {
      boat.current.rotation.z = Math.sin(t * 1.6) * 0.05
      boat.current.rotation.x = Math.sin(t * 1.1) * 0.03
      boat.current.position.y = Math.sin(t * 1.6) * 0.06
    }
    // The destination grows on the horizon as the ride goes on.
    if (island.current) {
      island.current.position.z = 60 - p * 40
      island.current.scale.setScalar(0.8 + p * 1.6)
    }
  })
  return (
    <>
      <color attach="background" args={[THEMES[theme].haze]} />
      <fog attach="fog" args={[THEMES[theme].haze, 40, 120]} />
      <hemisphereLight args={['#eaf4ff', '#a9c8ea', 2.0]} />
      <directionalLight position={[8, 10, -7]} intensity={2.2} color="#fff1da" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 20]} material={sea}>
        <planeGeometry args={[160, 160, 70, 70]} />
      </mesh>
      <mesh ref={island} geometry={geometry('dome')} material={material(tileColour(theme, 'grass'))} position={[-6, -0.4, 60]} scale={[12, 5, 9]} />
      <group ref={boat}>
        <mesh geometry={worldShape('perahu')} material={worldMaterial('perahu')} castShadow />
        <Suspense fallback={null}>
          <HeroModel appearance={hero} position={[0, 0.42, -0.4]} rotation={[0, 1.9, 0]} scale={HERO_SCALE} reducedMotion />
        </Suspense>
      </group>
      <Gulls />
    </>
  )
}

/** The boat ride between places: a perahu rocking on the sea while the next island loads. */
export default function BoatRide({ hero, theme, durationMs, startedAt }: { hero: Appearance; theme: Theme; durationMs: number; startedAt: number }) {
  return (
    <Canvas flat dpr={[1, 1.5]} camera={{ fov: 42, position: [6.5, 3.6, -5], near: 0.5, far: 160 }}>
      <Scene hero={hero} theme={theme} durationMs={durationMs} startedAt={startedAt} />
    </Canvas>
  )
}
