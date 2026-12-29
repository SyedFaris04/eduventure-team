import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { AnimationMixer, Matrix4, PropertyBinding, Skeleton, SkinnedMesh, type AnimationAction, type Bone, type Group, type Object3D } from 'three'
import { withBase } from '../../app/base'
import type { Appearance } from '../../features/character/appearance'
import type { Pet } from '../../features/pet/petRules'
import { join } from '../art/kit'
import { outline } from '../art/toon'
import { buildHero, heroMaterial, JOINTS, REST } from '../hero/buildHero'
import { useRig } from '../hero/useRig'
import { buildPet, PET_SCALE } from '../pet/buildPet'
import { fighterPose, KO_SPOT, LOOPS, MOVE, petPose, type Move, type Side } from './cuts'
import type { Fight } from './fight'
import { ARENA } from './kit'

const FIGHT_URL = withBase('/assets/models/fight.glb')
export type PetLooks = Pick<Pet, 'species' | 'stage' | 'form' | 'look'>
/** Who fights: a player's own hero, or the training robot. */
export type FighterLook = { appearance: Appearance; pet: PetLooks | null; robot?: boolean }

/** Puts the training robot and its foam sword on a skeleton, the same way a hero's outfit goes on. */
function buildRobot(rig: Object3D) {
  const bones = JOINTS.map((n) => rig.getObjectByName(PropertyBinding.sanitizeNodeName(n)) as Bone)
  const skeleton = new Skeleton(bones, REST.map((m) => m.clone()))
  const shape = join([{ mesh: ARENA.mesh('robot') }, { mesh: ARENA.mesh('foam_sword') }])
  const parts = [heroMaterial(), outline()].map((mat) => {
    const m = new SkinnedMesh(shape, mat)
    m.bind(skeleton, new Matrix4())
    m.frustumCulled = false
    rig.add(m)
    return m
  })
  return {
    blink: () => {},
    dispose() {
      for (const m of parts) m.removeFromParent()
      shape.dispose()
      skeleton.dispose()
    },
  }
}

const FADE_MS = 110

/** One fighter. Every frame the timeline says where they are and what they do, so slow motion and hit-stops just work. */
export function Fighter({ fight, side, look }: { fight: Fight; side: Side; look: FighterLook }) {
  const { rig, clips } = useRig()
  const moves = useGLTF(FIGHT_URL, false, false).animations
  const root = useRef<Group>(null)
  const body = useRef<{ blink: (shut: boolean) => void; dispose: () => void } | null>(null)
  const key = look.robot ? 'robot' : JSON.stringify(look.appearance)
  useEffect(() => {
    const b = key === 'robot' ? buildRobot(rig) : buildHero(JSON.parse(key) as Appearance, rig)
    body.current = b
    return b.dispose
  }, [key, rig])

  const mixer = useMemo(() => new AnimationMixer(rig), [rig])
  const actions = useMemo(() => {
    const found = new Map([...clips, ...moves].map((c) => [c.name, c]))
    return Object.fromEntries(Object.entries(MOVE).map(([k, name]) => [k, mixer.clipAction(found.get(name)!)])) as Record<Move, AnimationAction>
  }, [clips, moves, mixer])
  useEffect(() => () => void mixer.stopAllAction(), [mixer])
  const now = useRef<{ move: Move; before: Move | null; since: number }>({ move: 'ready', before: null, since: 0 })

  useFrame(() => {
    const g = root.current
    if (!g) return
    const p = fighterPose(fight.cut, side, fight.t, fight.style[side].style)
    g.position.set(p.x, p.y, p.z)
    g.rotation.set(0, p.turn, 0)
    rig.rotation.x = -p.lean
    const n = now.current
    if (p.move !== n.move) {
      if (n.before) actions[n.before].stop()
      n.before = n.move
      n.move = p.move
      n.since = fight.now
    }
    const k = Math.min(1, (fight.now - n.since) / FADE_MS)
    const a = actions[n.move].play()
    const length = a.getClip().duration
    a.time = LOOPS.has(n.move) ? p.clip % length : Math.min(p.clip, length - 0.001)
    a.setEffectiveWeight(k)
    if (n.before) {
      if (k >= 1) {
        actions[n.before].stop()
        n.before = null
      } else actions[n.before].setEffectiveWeight(1 - k)
    }
    mixer.update(0)
    body.current?.blink(fight.now % (side === 'me' ? 3700 : 4300) < 130)
  })
  return (
    <group ref={root}>
      <primitive object={rig} />
    </group>
  )
}

/** The fighter's pet, waiting beside them and joining in. */
export function FighterPet({ fight, side, pet }: { fight: Fight; side: Side; pet: PetLooks }) {
  const root = useRef<Group>(null)
  const model = useMemo(() => buildPet(pet.species, pet.stage, pet.form, pet.look), [pet.species, pet.stage, pet.form, pet.look])
  useFrame(() => {
    const g = root.current
    if (!g) return
    const p = petPose(fight.cut, side, fight.t, KO_SPOT[fight.style[side].style])
    g.position.set(p.x, p.y, p.z)
    g.rotation.y = p.turn
    g.scale.setScalar(Math.max(0.001, PET_SCALE[pet.stage] * 1.25 * p.size))
  })
  return (
    <group ref={root}>
      <primitive object={model} />
    </group>
  )
}
