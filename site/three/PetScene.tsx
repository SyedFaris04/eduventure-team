import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { buildCreature } from '../../src/world3d/art/creature'
import { StoryLight } from '../../src/world3d/art/StoryLight'
import { buildPet, PET_SCALE } from '../../src/world3d/pet/buildPet'
import { PET_SPECIES } from '../../src/features/pet/petRules'
import type { PetStage } from '../Still'

function Pet({ stage }: { stage: PetStage }) {
  const model = useMemo(() => (stage === 'egg' ? buildCreature('egg') : buildPet(PET_SPECIES[0], stage, stage === 'adult' ? 'science' : null, {})), [stage])
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.7) * 0.6
      ref.current.position.y = Math.abs(Math.sin(clock.elapsedTime * 2)) * 0.06
    }
  })
  // Stage sizes as in the game, with the adult filling the frame.
  return (
    <group ref={ref} scale={stage === 'egg' ? 0.95 : PET_SCALE[stage] / PET_SCALE.adult}>
      <primitive object={model} />
    </group>
  )
}

/** The game's knowledge pet at a stage (an egg first). */
export default function PetScene({ stage, active }: { stage: PetStage; active: boolean }) {
  return (
    <Canvas flat dpr={[1, 2]} frameloop={active ? 'always' : 'never'} camera={{ position: [0, 0.9, 3], fov: 35 }} gl={{ alpha: true, antialias: true }}>
      <StoryLight />
      <group position={[0, -0.4, 0]}>
        <Pet stage={stage} />
      </group>
    </Canvas>
  )
}
