import { Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Sparkles } from '@react-three/drei'
import { Group } from 'three'
import type { Pet } from '../../features/pet/petRules'
import { addModel } from '../art/creature'
import { StoryLight } from '../art/StoryLight'
import { toon } from '../art/toon'
import { qualityLevel, useQuality } from '../qualityStore'
import { buildPet } from './buildPet'
import { skinOf } from './petSkins'

export type PetLooks = Pick<Pet, 'species' | 'stage' | 'form' | 'look'>
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
const out = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3
const SHOTS = 8

/** The pet turning on its stand. A new skin arrives with a spin, and with its own strike bursting up or down all round. */
function Performer({ pet }: { pet: PetLooks }) {
  const model = useMemo(() => buildPet(pet.species, pet.stage, pet.form, pet.look), [pet.species, pet.stage, pet.form, pet.look])
  const skin = skinOf(pet.look)
  const shots = useMemo(() => {
    const all = new Group()
    for (let i = 0; skin && i < SHOTS; i++) {
      const one = new Group()
      addModel(one, `skin/${skin.kit}/shot`)
      all.add(one)
    }
    return all
  }, [skin])
  const body = useRef<Group>(null)
  const seen = useRef({ model, since: -10 }) // the first pet is simply there
  useFrame(({ clock }) => {
    if (seen.current.model !== model) seen.current = { model, since: clock.elapsedTime }
    const still = reduced()
    const age = still ? 10 : clock.elapsedTime - seen.current.since
    const g = body.current
    if (g) {
      g.rotation.y = 0.35 + (still ? 0 : Math.sin(clock.elapsedTime * 0.55) * 0.85) - (1 - out(age / 1.1)) * Math.PI * 2
      g.position.y = 0.02 + (still ? 0 : Math.sin(clock.elapsedTime * 1.8) * 0.018) + Math.sin(Math.PI * Math.min(1, age / 0.7)) * 0.35
      g.scale.setScalar(1.5 * (0.7 + 0.3 * out(age / 0.5)))
    }
    shots.visible = age < 1.5
    if (shots.visible)
      shots.children.forEach((c, i) => {
        const a = (i / SHOTS) * Math.PI * 2
        const come = out((age - i * 0.04) / 0.25)
        const size = 0.75 * (1 - out((age - 1.05) / 0.4))
        c.position.set(Math.cos(a) * 1.15, skin?.strike === 'rise' ? -1.2 * (1 - come) - 0.1 : 3.5 * (1 - come) - 0.1, Math.sin(a) * 1.15)
        c.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3)
        c.scale.setScalar(Math.max(0.001, size))
      })
  })
  return (
    <>
      <group ref={body}>
        <primitive object={model} />
      </group>
      <primitive object={shots} />
    </>
  )
}

const STAND = toon({ color: '#4b3d78' })
const RIM = toon({ color: '#f5b93c' })

/** A pet on its stand, in the light of its skin. Drag to turn it round. Lazy-loaded with three.js. */
export default function PetStage({ pet }: { pet: PetLooks }) {
  const low = useQuality(qualityLevel) === 'low'
  const colour = skinOf(pet.look)?.colour ?? '#fff0c9'
  return (
    <Canvas flat dpr={low ? 1 : [1, 2]} camera={{ position: [0, 1.5, 4.7], fov: 33 }} gl={{ alpha: true, antialias: true }}>
      <StoryLight />
      <pointLight position={[0, 2.4, -1.6]} intensity={14} color={colour} />
      <group position={[0, -0.18, 0]}>
        <mesh material={STAND}><cylinderGeometry args={[0.88, 0.98, 0.3, 48]} /></mesh>
        <mesh material={RIM} position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.88, 0.03, 10, 60]} /></mesh>
        <mesh position={[0, 0.155, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.66, 0.73, 60]} /><meshBasicMaterial color={colour} toneMapped={false} /></mesh>
      </group>
      <Suspense fallback={null}><Performer pet={pet} /></Suspense>
      {!low && !reduced() && <Sparkles count={34} scale={[2.8, 2.2, 2]} position={[0, 1.1, 0]} size={5} speed={0.45} color={colour} />}
      <OrbitControls target={[0, 0.72, 0]} enableZoom={false} enablePan={false} minPolarAngle={Math.PI / 3.2} maxPolarAngle={Math.PI / 2.05} />
    </Canvas>
  )
}
