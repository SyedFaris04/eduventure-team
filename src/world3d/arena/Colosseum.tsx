import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import { BackSide, CanvasTexture, Object3D, ShaderMaterial, SRGBColorSpace, type BufferGeometry, type DirectionalLight, type HemisphereLight, type InstancedMesh, type Material, type PointLight } from 'three'
import { patchShader, toon } from '../art/toon'
import { crowdJoy, gloom } from './cuts'
import type { Fight } from './fight'
import { arenaMaterial, arenaShape } from './kit'
import { BAYS, FLOOR_R, GATE_TURN, seats, STAND_Y, WALL_R } from './layout'

const SHIRTS = ['#e0525f', '#4a8fe0', '#ffc94d', '#6fbf5a', '#f7f1e6', '#a779d8']
const TAU = Math.PI * 2

type Spot = { x: number; y?: number; z: number; turn?: number; s?: number }
/** Many copies of one shape in a single draw. */
function Copies({ shape, at, material = arenaMaterial() }: { shape: BufferGeometry; at: Spot[]; material?: Material }) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const o = new Object3D()
    at.forEach((p, i) => {
      o.position.set(p.x, p.y ?? 0, p.z)
      o.rotation.set(0, p.turn ?? 0, 0)
      o.scale.setScalar(p.s ?? 1)
      o.updateMatrix()
      ref.current!.setMatrixAt(i, o.matrix)
    })
    ref.current!.instanceMatrix.needsUpdate = true
  }, [at])
  return <instancedMesh ref={ref} args={[shape, material, at.length]} frustumCulled={false} />
}
const One = ({ name, tint, ...p }: { name: string; tint?: string } & ThreeElements['mesh']) => <mesh geometry={arenaShape(name, tint)} material={arenaMaterial()} {...p} />

/** Places round the ring at radius `r`, facing the middle. Turn 0 is the far side, behind the fighters. */
const ring = (r: number, a: number, more: Partial<Spot> = {}): Spot => ({ x: Math.sin(a) * r, z: -Math.cos(a) * r, turn: -a, ...more })

/** The floor, painted once: rings of worn slabs, blue and coral sides, and the arena's shield in the middle. */
function paintFloor(): CanvasTexture | null {
  const size = 1024
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  if (!g) return null
  const m = size / 2
  const rnd = (i: number) => Math.abs(Math.sin(i * 91.7) * 4375.5) % 1
  g.fillStyle = '#e9cd9c'
  g.fillRect(0, 0, size, size)
  g.translate(m, m)
  const slab = (r0: number, r1: number, n: number, seed: number, tint: (a: number) => string) => {
    for (let i = 0; i < n; i++) {
      const a0 = ((i + seed * 0.37) / n) * TAU
      const a1 = a0 + TAU / n
      g.beginPath()
      g.arc(0, 0, r1, a0, a1)
      g.arc(0, 0, r0, a1, a0, true)
      g.closePath()
      g.fillStyle = tint((a0 + a1) / 2)
      g.fill()
      g.globalAlpha = 0.16 * rnd(i + seed * 17)
      g.fillStyle = rnd(i * 3 + seed) > 0.5 ? '#ffffff' : '#7a4f3a'
      g.fill()
      g.globalAlpha = 1
      g.strokeStyle = '#c9a270'
      g.lineWidth = 3
      g.stroke()
    }
  }
  const sand = () => '#ebcf9f'
  ;[[404, 508, 40], [316, 398, 30], [236, 312, 22]].forEach(([a, b, n], k) => slab(a, b, n, k + 1, sand))
  slab(206, 232, 48, 5, (a) => (Math.cos(a) < 0 ? '#4a8fe0' : '#e2596a')) // each fighter's own side
  slab(130, 202, 16, 6, () => '#f3dcb4')
  // The medallion: a night-blue disc with a gold rim, a star and a padlock shield.
  g.fillStyle = '#f0b63a'
  g.beginPath(); g.arc(0, 0, 128, 0, TAU); g.fill()
  g.fillStyle = '#35508f'
  g.beginPath(); g.arc(0, 0, 116, 0, TAU); g.fill()
  g.fillStyle = '#4c6fc0'
  g.beginPath()
  for (let i = 0; i < 16; i++) g.lineTo(Math.sin((i / 16) * TAU) * (i % 2 ? 52 : 112), -Math.cos((i / 16) * TAU) * (i % 2 ? 52 : 112))
  g.fill()
  g.fillStyle = '#ffd966'
  g.strokeStyle = '#8a5a1d'
  g.lineWidth = 5
  g.beginPath()
  g.moveTo(0, -66); g.quadraticCurveTo(30, -48, 54, -48); g.quadraticCurveTo(56, 24, 0, 62); g.quadraticCurveTo(-56, 24, -54, -48); g.quadraticCurveTo(-30, -48, 0, -66)
  g.fill(); g.stroke()
  g.fillStyle = '#35508f'
  g.beginPath(); g.roundRect(-22, -10, 44, 34, 7); g.fill()
  g.strokeStyle = '#35508f'
  g.lineWidth = 9
  g.beginPath(); g.arc(0, -10, 14, Math.PI, 0); g.stroke()
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

const skyShader = {
  vertexShader: 'varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uDim; varying vec3 vP;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  float y = vP.y;
  vec3 c = mix(vec3(1.0, 0.72, 0.42), vec3(0.96, 0.46, 0.45), smoothstep(-0.02, 0.20, y));
  c = mix(c, vec3(0.47, 0.30, 0.62), smoothstep(0.14, 0.42, y));
  c = mix(c, vec3(0.13, 0.13, 0.40), smoothstep(0.36, 0.85, y));
  float sun = max(dot(vP, normalize(vec3(0.35, 0.20, -1.0))), 0.0);
  c += vec3(1.0, 0.80, 0.50) * (pow(sun, 220.0) * 0.9 + pow(sun, 10.0) * 0.30);
  vec2 g = vP.xz / max(y, 0.05) * 16.0;
  vec2 i = floor(g);
  float d = length(fract(g) - 0.5 - (vec2(h(i), h(i + 3.1)) - 0.5) * 0.6);
  c += step(0.78, h(i + 9.7)) * (1.0 - smoothstep(0.03, 0.12, d)) * smoothstep(0.30, 0.6, y);
  c = mix(c, vec3(0.05, 0.04, 0.16), uDim);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
}

/** The arena at sunset: floor, stands, arcade, gates, the champion's balcony, fires and the crowd. */
export function Colosseum({ fight, low }: { fight: Fight; low: boolean }) {
  const sky = useMemo(() => new ShaderMaterial({ side: BackSide, depthWrite: false, uniforms: { uDim: { value: 0 } }, ...skyShader }), [])
  const floor = useMemo(() => toon({ map: paintFloor(), rim: 0 }), [])
  const crowd = useMemo(() => {
    const joy = { uTime: { value: 0 }, uJoy: { value: 0 } }
    const mat = patchShader(toon({ vertexColors: true, glow: true, rim: 0.12 }), 'crowd', (s) => {
      Object.assign(s.uniforms, joy)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uJoy;').replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  float who = instanceMatrix[3][0] * 3.7 + instanceMatrix[3][2] * 5.3;
  transformed.y += abs(sin(uTime * (3.0 + fract(who) * 2.0) + who)) * 0.34 * uJoy;
  transformed.x += sin(uTime * 2.2 + who) * 0.05 * transformed.y * (0.4 + uJoy);`,
      )
    })
    const spots = seats(low ? 110 : 300, SHIRTS.length)
    const groups = new Map<string, Spot[]>()
    for (const s of spots) {
      const key = `fan_${'abc'[s.kind]}|${SHIRTS[s.shirt]}`
      groups.set(key, [...(groups.get(key) ?? []), { x: s.x, y: s.y, z: s.z, turn: s.turn, s: s.size }])
    }
    return { joy, mat, groups: [...groups] }
  }, [low])
  const lights = useRef<{ sky: HemisphereLight | null; sun: DirectionalLight | null; fires: (PointLight | null)[] }>({ sky: null, sun: null, fires: [] })

  const bays = useMemo(() => Array.from({ length: BAYS }, (_, i) => ring(WALL_R, (i / BAYS) * TAU, { y: STAND_Y })), [])
  const rails = useMemo(() => Array.from({ length: BAYS }, (_, i) => ring(FLOOR_R, (i / BAYS) * TAU)), [])
  const fires = useMemo(() => [-1.36, -0.5, 0.5, 1.36].map((a) => ring(FLOOR_R - 0.55, a, { s: 1.25 })), [])
  const turrets = useMemo(() => [-0.52, 0.52, -1.3, 1.3].map((a) => ring(WALL_R + 0.2, a, { y: STAND_Y - 0.6 })), [])
  const clouds = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ x: -34 + i * 8.5, y: 9 + ((i * 37) % 11), z: -34 - ((i * 53) % 13), s: 3 + ((i * 29) % 5) * 0.7 })), [])
  const cloudMat = useMemo(() => toon({ color: '#ffb99a', vertexColors: true, rim: 0.1 }), [])
  const flags = useMemo(() => [-1.08, -0.67, -0.33, 0.33, 0.67, 1.08].map((a, i) => ({ ...ring(FLOOR_R + 5.1, a), y: STAND_Y + 0.4, tint: i < 3 ? '#4a8fe0' : '#e2596a' })), [])

  useFrame(() => {
    const { cut, t, now } = fight
    const dim = gloom(cut, t)
    sky.uniforms.uDim.value = dim
    crowd.joy.uTime.value = now / 1000
    crowd.joy.uJoy.value += (crowdJoy(cut, t) - crowd.joy.uJoy.value) * 0.12
    const l = lights.current
    if (l.sky) l.sky.intensity = 1.75 * (1 - dim * 0.78)
    if (l.sun) l.sun.intensity = 2.05 * (1 - dim * 0.9)
    l.fires.forEach((f, i) => f && (f.intensity = (5 + Math.sin(now / 90 + i * 2) * 1.6 + Math.sin(now / 47 + i) * 1.1) * (1 + dim)))
  })

  return (
    <>
      <mesh material={sky} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[90, 32, 20]} />
      </mesh>
      <hemisphereLight ref={(l) => void (lights.current.sky = l)} args={['#ffe2d0', '#a884c0', 1.75]} />
      <directionalLight ref={(l) => void (lights.current.sun = l)} position={[-3.5, 6, 6]} intensity={2.05} color="#ffe3bd" />
      {!low && fires.slice(1, 3).map((f, i) => <pointLight key={i} ref={(l) => void (lights.current.fires[i] = l)} position={[f.x * 0.94, 2.6, f.z * 0.94]} distance={9} color="#ff9a4d" />)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={floor}>
        <circleGeometry args={[FLOOR_R, 72]} />
      </mesh>
      <mesh geometry={arenaShape('stands')} material={arenaMaterial()} />
      <Copies shape={arenaShape('bay')} at={bays} />
      <Copies shape={arenaShape('rail')} at={rails} />
      <Copies shape={arenaShape('brazier')} at={fires} />
      <Copies shape={arenaShape('turret')} at={turrets} />
      <Copies shape={arenaShape('cloud')} at={clouds} material={cloudMat} />
      <One name="royal" position={[0, 0, -FLOOR_R + 0.2]} />
      <One name="gate_blue" position={[-Math.sin(GATE_TURN) * (FLOOR_R - 0.65), 0, -Math.cos(GATE_TURN) * (FLOOR_R - 0.65)]} rotation={[0, GATE_TURN, 0]} />
      <One name="gate_coral" position={[Math.sin(GATE_TURN) * (FLOOR_R - 0.65), 0, -Math.cos(GATE_TURN) * (FLOOR_R - 0.65)]} rotation={[0, -GATE_TURN, 0]} />
      {flags.map((f) => (
        <One key={f.turn} name="banner" tint={f.tint} position={[f.x, f.y!, f.z]} rotation={[0, f.turn!, 0]} />
      ))}
      {crowd.groups.map(([key, at]) => {
        const [name, shirt] = key.split('|')
        return <Copies key={key} shape={arenaShape(name, shirt)} at={at} material={crowd.mat} />
      })}
    </>
  )
}
