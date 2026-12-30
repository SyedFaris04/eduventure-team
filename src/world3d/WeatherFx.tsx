import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BoxGeometry, Color, DoubleSide, Fog, IcosahedronGeometry, MeshBasicMaterial, Object3D, OctahedronGeometry, PlaneGeometry, type BufferGeometry, type InstancedMesh } from 'three'
import { setRaining } from '../audio/director'
import type { Theme } from '../game/map'
import type { WorldSim } from '../game/sim'
import type { QualityLevel } from './quality'
import { skyGrey } from './Sky'
import { THEMES } from './themes'
import { WEATHER, particleAt, weatherAt, weatherCount, type Weather } from './weather'

const GREY = new Color('#8d99a3')
const FADE_S = 3 // seconds for one spell's particles to fade out and the next to fade in

// `?weather=rain` (or snow, mist, petals, leaves, sparks, clear) shows one weather, to check how it looks.
const forced = (() => {
  const w = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('weather')
  return w && w in WEATHER ? (w as Weather) : null
})()

function parts(kind: Weather): { geo: BufferGeometry; mat: MeshBasicMaterial; colours?: string[] } {
  switch (kind) {
    case 'rain':
      return { geo: new BoxGeometry(0.035, 0.6, 0.035), mat: new MeshBasicMaterial({ color: '#d6ecff', transparent: true, opacity: 0.6, depthWrite: false }) }
    case 'snow':
      return { geo: new IcosahedronGeometry(0.075), mat: new MeshBasicMaterial({ color: '#ffffff' }) }
    case 'petals':
      return { geo: new PlaneGeometry(0.2, 0.13), mat: new MeshBasicMaterial({ side: DoubleSide }), colours: ['#f7a8c4', '#fbd0de', '#f48fb1'] }
    case 'leaves':
      return { geo: new PlaneGeometry(0.22, 0.13), mat: new MeshBasicMaterial({ side: DoubleSide }), colours: ['#8bc34a', '#c0ca33', '#f0a040'] }
    default:
      return { geo: new OctahedronGeometry(0.07), mat: new MeshBasicMaterial({ color: '#8ff7ff', toneMapped: false }) }
  }
}

/** The island's weather: falling particles round the player (High and Normal), and fog and sky that follow it (all). */
export function WeatherFx({ sim, theme, level, reduced }: { sim: WorldSim; theme: Theme; level: QualityLevel; reduced: boolean }) {
  const scene = useThree((s) => s.scene)
  const [shown, setShown] = useState<Weather>(() => forced ?? weatherAt(theme, Date.now()))
  const amount = useRef(reduced ? 1 : 0) // 0 to 1: how much of the shown weather is drawn
  const fog = useRef({ factor: 1, grey: 0 })
  const look = THEMES[theme]
  const base = useMemo(() => new Color(look.haze), [look.haze])

  useFrame((_, dt) => {
    const target = forced ?? weatherAt(theme, Date.now())
    const step = reduced ? 1 : Math.min(dt, 0.1) / FADE_S
    amount.current = target === shown ? Math.min(1, amount.current + step) : Math.max(0, amount.current - step)
    if (amount.current === 0 && target !== shown) setShown(target)
    // Fog and sky ease towards the weather on screen, scaled by how much of it there is.
    const want = WEATHER[shown]
    const f = 1 + (want.fog - 1) * amount.current
    const g = want.grey * amount.current
    const ease = reduced ? 1 : Math.min(1, dt * 2)
    fog.current.factor += (f - fog.current.factor) * ease
    fog.current.grey += (g - fog.current.grey) * ease
    if (scene.fog instanceof Fog) {
      scene.fog.near = look.fog[0] * fog.current.factor
      scene.fog.far = look.fog[1] * fog.current.factor
      scene.fog.color.copy(base).lerp(GREY, fog.current.grey)
    }
    skyGrey.value = fog.current.grey
    if (scene.background instanceof Color) scene.background.copy(base).lerp(GREY, fog.current.grey)
  })

  const count = weatherCount(shown, level, reduced)
  // Rain is heard only where it is seen.
  const rain = shown === 'rain' && count > 0
  useEffect(() => {
    setRaining(rain)
    return () => setRaining(false)
  }, [rain])
  return count > 0 ? <Particles key={shown} kind={shown} count={count} sim={sim} amount={amount} /> : null
}

function Particles({ kind, count, sim, amount }: { kind: Weather; count: number; sim: WorldSim; amount: { current: number } }) {
  const mesh = useRef<InstancedMesh>(null)
  const { geo, mat, colours } = useMemo(() => parts(kind), [kind])
  const seeds = useMemo(() => Array.from({ length: count }, () => [Math.random(), Math.random(), Math.random(), Math.random()] as const), [count])
  const dummy = useMemo(() => new Object3D(), [])

  useLayoutEffect(() => {
    const m = mesh.current
    if (m && colours) {
      const c = new Color()
      for (let i = 0; i < count; i++) m.setColorAt(i, c.set(colours[i % colours.length]))
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    return () => {
      geo.dispose()
      mat.dispose()
    }
  }, [geo, mat, colours, count])

  useFrame(({ clock, camera }) => {
    const m = mesh.current
    if (!m) return
    const t = clock.elapsedTime
    const eye = camera.position
    const around = { x: sim.hero.pos.x, z: sim.hero.pos.y }
    const n = Math.floor(count * amount.current)
    for (let i = 0; i < n; i++) {
      const p = particleAt(kind, seeds[i], t, around)
      dummy.position.set(p.x, p.y, p.z)
      // Right in front of the lens a flake would fill the screen: hide it until it falls past.
      dummy.scale.setScalar(dummy.position.distanceToSquared(eye) < 12 ? 0 : 1)
      if (kind === 'rain') dummy.rotation.set(0, 0, 0.12)
      else dummy.rotation.set(p.spin, p.spin * 0.7, seeds[i][3] * 6.28)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.count = n
    m.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={mesh} args={[geo, mat, count]} frustumCulled={false} name={`weather-${kind}`} />
}
