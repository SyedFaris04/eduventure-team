import { useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeElements } from '@react-three/fiber'
import { BackSide, Color, ShaderMaterial, type Group, type Mesh } from 'three'
import type { GameMap } from '../game/map'
import { WORLD, worldMaterial, worldShape } from './art/world'
import { hash } from './Props'
import { THEMES } from './themes'
import { windTime } from './wind'

/** 0 to 1: how much a storm greys the sky (set by WeatherFx). */
export const skyGrey = { value: 0 }

/** The sky of the loading picture: deep blue overhead, pale at the horizon. It travels with the camera and never fades. */
export function Sky({ map }: { map: GameMap }) {
  const look = THEMES[map.theme]
  const camera = useThree((s) => s.camera)
  const ref = useRef<Mesh>(null)
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { uTop: { value: new Color(look.sky) }, uLow: { value: new Color(look.haze) }, uGrey: skyGrey },
        vertexShader: 'varying float vUp; void main() { vUp = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 uTop; uniform vec3 uLow; uniform float uGrey; varying float vUp;
void main() {
  vec3 c = mix(uLow, uTop, smoothstep(0.0, 0.55, vUp));
  gl_FragColor = vec4(mix(c, vec3(0.42, 0.48, 0.53), uGrey), 1.0);
  #include <colorspace_fragment>
}`,
      }),
    [look],
  )
  useFrame(() => ref.current?.position.copy(camera.position))
  return (
    <mesh ref={ref} material={mat} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[120, 24, 16]} />
    </mesh>
  )
}

/** Floating islands with their own little groves, a castle on the biggest, and clouds: the far view of the loading picture. */
export function FarIslands({ map, moving }: { map: GameMap; moving: boolean }) {
  const all = useRef<Group>(null)
  const clouds = useRef<Group>(null)
  const w = map.width
  const h = map.height
  const isles = useMemo(
    () =>
      [
        [-11, 0.16, 2.6], [-9, 0.62, 1.9], [w + 10, 0.28, 2.4], [w + 12, 0.78, 3], [0.2 * w, -11, 2.4], [0.72 * w, -10, 2], [0.12 * w, h + 10, 2.1], [0.86 * w, h + 11, 2.6],
      ].map(([a, b, s], i) => ({ x: i < 4 ? a : a, z: i < 4 ? b * h : b, s, y: 0.9 + hash(i, 3) * 1.4, ry: hash(i, 5) * 6 })),
    [w, h],
  )
  useFrame(() => {
    if (!moving) return
    const t = windTime.value
    all.current?.children.forEach((g, i) => (g.position.y = isles[i].y + Math.sin(t * 0.35 + i * 1.7) * 0.22))
    clouds.current?.children.forEach((c, i) => (c.position.x = ((c.userData.x + t * (0.25 + 0.06 * i)) % (w + 60)) - 30))
  })
  const model = (name: string, props: ThreeElements['mesh'], key?: number) => <mesh key={key} geometry={worldShape(name)} material={worldMaterial(name)} {...props} />
  return (
    <>
      <group ref={all}>
        {isles.map((p, i) => (
          <group key={i} position={[p.x, p.y, p.z]} rotation={[0, p.ry, 0]} scale={p.s}>
            {model('isle', {})}
            {i === 4 && WORLD.has('castle') ? model('castle', { position: [0, 0.06, 0], scale: 0.42, rotation: [0, -p.ry, 0] }) : [0, 1, 2].map((k) => model(k === 2 ? 'bush_flowers' : k ? 'tree_b' : 'tree_a', { position: [Math.cos(k * 2.2 + i) * 0.5, 0.06, Math.sin(k * 2.2 + i) * 0.5], scale: 0.34 + 0.06 * hash(i, k) }, k))}
          </group>
        ))}
      </group>
      <group ref={clouds}>
        {[0, 1, 2, 3, 4].map((i) => {
          const x = hash(i, 9) * (w + 60)
          return model('cloud', { userData: { x }, position: [x - 30, 3.5 + hash(i, 2) * 2, i % 2 ? -13 - i * 2 : h + 12 + i * 2], scale: 3 + hash(i, 4) * 2 }, i)
        })}
      </group>
    </>
  )
}
