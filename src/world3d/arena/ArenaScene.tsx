import { Suspense, useEffect, useMemo, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { InstancedMesh, type Object3D, type PerspectiveCamera } from 'three'
import { qualityLevel, sampleAutoQuality, useQuality } from '../qualityStore'
import { Colosseum } from './Colosseum'
import { cutView, KO_SPOT, styleOf, type Cut } from './cuts'
import type { Fight } from './fight'
import { Fighter, FighterPet, type FighterLook } from './Fighter'
import { FightFx } from './FightFx'

export type Stage = { me: FighterLook; them: FighterLook | null; cut: (Cut & { startedAt: number }) | null }
type Props = Stage & {
  /** Without the cutscenes' camera moves, shaking and flashes. */
  reduced?: boolean
  /** Called once everything has loaded and the first picture is about to be drawn. */
  onReady?: () => void
  /** Development only: holds the scene at this moment. */
  freezeAt?: RefObject<number | null>
}

/** Sets the fight's clock and the camera before anything else is drawn. */
function Director({ fight, cut, reduced, freezeAt }: { fight: Fight } & Pick<Props, 'cut' | 'reduced' | 'freezeAt'>) {
  const size = useThree((s) => s.size)
  useFrame(({ camera }, delta) => {
    sampleAutoQuality(delta * 1000)
    fight.now = performance.now()
    fight.cut = cut
    fight.t = freezeAt?.current ?? (cut ? fight.now - cut.startedAt : fight.now)
    const aspect = size.width / Math.max(1, size.height)
    // Reduced motion: the fighters still act, but the camera keeps still.
    const v = cutView(reduced ? null : cut, fight.t, aspect, cut?.by ? KO_SPOT[fight.style[cut.by].style] : 0)
    const shake = reduced ? 0 : v.shake * 0.16
    camera.position.set(v.pos[0] + Math.sin(fight.now * 0.093) * shake, v.pos[1] + Math.sin(fight.now * 0.127) * shake, v.pos[2])
    camera.lookAt(v.look[0], v.look[1], v.look[2])
    camera.rotateZ(Math.sin(fight.now * 0.071) * shake * 0.12)
    const lens = camera as PerspectiveCamera
    if (Math.abs(lens.fov - v.fov) > 0.01) {
      lens.fov = v.fov
      lens.updateProjectionMatrix()
    }
  })
  return null
}

/** Draws every effect once, before anyone sees the arena, so none makes the graphics chip pause in the middle of a blow. */
function WarmUp({ onReady }: { onReady?: () => void }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    const was: [Object3D, boolean, boolean][] = []
    scene.traverse((o) => void was.push([o, o.visible, o.frustumCulled]))
    for (const [o] of was) Object.assign(o, { visible: true, frustumCulled: false })
    gl.render(scene, camera)
    for (const [o, visible, culled] of was) {
      Object.assign(o, { visible, frustumCulled: culled })
      // Their positions get a fresh buffer at first use: rewriting the one drawn here would itself make the chip wait.
      if (!visible && o instanceof InstancedMesh) o.dispose()
    }
    onReady?.()
  }, [gl, scene, camera, onReady])
  return null
}

/** The duel in 3D: the colosseum, both fighters with their pets, and the cutscenes. Lazy-loaded with three.js. */
export default function ArenaScene({ me, them, cut, reduced = false, onReady, freezeAt }: Props) {
  const low = useQuality(qualityLevel) === 'low'
  const fight = useMemo<Fight>(() => ({ cut: null, t: 0, now: 0, style: { me: styleOf(undefined), them: styleOf(undefined) } }), [])
  useEffect(() => {
    fight.style.me = styleOf(me.appearance.weapon)
    fight.style.them = them?.robot ? { style: 'blade', colour: '#ff9a4d' } : styleOf(them?.appearance.weapon)
  }, [fight, me, them])
  const pets = useMemo(() => ({ me: me.pet, them: them?.pet ?? null }), [me.pet, them?.pet])
  return (
    <Canvas flat dpr={low ? 1 : [1, 1.75]} camera={{ position: [0, 5, 8.2], fov: 40, near: 0.1, far: 140 }} gl={{ antialias: !low }}>
      <Director fight={fight} cut={cut} reduced={reduced} freezeAt={freezeAt} />
      <Colosseum fight={fight} low={low} />
      <Suspense fallback={null}>
        <Fighter fight={fight} side="me" look={me} />
        {me.pet && <FighterPet fight={fight} side="me" pet={me.pet} />}
        {them && <Fighter fight={fight} side="them" look={them} />}
        {them?.pet && <FighterPet fight={fight} side="them" pet={them.pet} />}
        <FightFx fight={fight} pets={pets} low={low} />
        <WarmUp onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}
