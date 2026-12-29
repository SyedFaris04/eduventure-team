import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree, type ThreeElements } from '@react-three/fiber'
import { BackSide, Color, InstancedMesh, Object3D, ShaderMaterial, SphereGeometry, Vector3, type Group } from 'three'
import { DEFAULT_APPEARANCE, type Appearance } from '../../features/character/appearance'
import { HeroModel, type OneShot } from '../hero/HeroModel'
import { windTime } from '../wind'
import { buildCreature } from './creature'
import { StoryLight } from './StoryLight'
import { toon } from './toon'
import { WORLD, worldMaterial, worldShape } from './world'

/**
 * The loading picture as a living scene, built from the game's own models: friends on a flowery hill, a gentle T-rex,
 * the magic gate, and a castle among floating islands. The Welcome page and the website show it live; the menus and
 * Cyber HQ use stills of it (scripts/story-stills.mjs).
 */
export type StoryMood = 'day' | 'evening'
type Props = { mood?: StoryMood; /** Without the friends: a calm view for behind menus. */ empty?: boolean; still?: boolean; active?: boolean; /** Moves the friends to the right by this much, leaving room for words on the left of a wide screen. */ shift?: number }

const SKY: Record<StoryMood, { top: string; low: string; sun: string; stars: number }> = {
  day: { top: '#3f9df0', low: '#d9f3ff', sun: '#fff6d8', stars: 0 },
  evening: { top: '#10133d', low: '#6f62c4', sun: '#e8a0d8', stars: 1 },
}

const HILL = { x: 10.5, y: 2.6, z: 5.6 }
/** Height of the hill at (x, z). */
const hill = (x: number, z: number) => HILL.y * Math.sqrt(Math.max(0, 1 - (x / HILL.x) ** 2 - (z / HILL.z) ** 2)) - HILL.y
const rnd = (i: number, k = 0) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return s - Math.floor(s)
}

const hero = (look: Partial<Appearance>): Appearance => ({ ...DEFAULT_APPEARANCE, ...look })
/** The boy with the red scarf, the girl with the book, and two friends on their way to the gate. */
const FRIENDS: { look: Appearance; x: number; z: number; turn: number; s: number; wave?: number }[] = [
  { look: hero({ hairStyle: 'spiky', hairColour: '#2b1d14', eyes: 'sparkle', face: 'grin', top: 'scarf_red', weapon: 'wooden_sword', backpack: 'explorer' }), x: -1.75, z: 1.35, turn: 0.32, s: 1, wave: 0 },
  { look: hero({ hairStyle: 'hijab', hairColour: '#e88fb4', skin: '#ffe0c4', eyes: 'happy', face: 'smile', top: 'dress_pink', bottom: 'leggings_blue', accessory: 'flower', weapon: 'quill', backpack: 'book_bag' }), x: 0.35, z: 1.7, turn: -0.12, s: 0.95 },
  { look: hero({ hairStyle: 'bob', hairColour: '#a0612f', skin: '#f7d0ae', eyes: 'round', face: 'smile', top: 'robe_purple', accessory: 'wizard_hat', weapon: 'apprentice_staff', backpack: 'none' }), x: 5.35, z: 0.55, turn: 0.5, s: 0.86 },
]

const put = (name: string, p: ThreeElements['mesh'], key?: string | number, tint?: string) => <mesh key={key} geometry={worldShape(name, tint)} material={worldMaterial(name)} castShadow receiveShadow {...p} />

function Backdrop({ mood }: { mood: StoryMood }) {
  const mat = useMemo(() => {
    const s = SKY[mood]
    return new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { uTop: { value: new Color(s.top) }, uLow: { value: new Color(s.low) }, uSun: { value: new Color(s.sun) }, uStars: { value: s.stars } },
      vertexShader: 'varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uTop, uLow, uSun; uniform float uStars; varying vec3 vP;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 c = mix(uLow, uTop, smoothstep(-0.02, 0.42, vP.y));
  float sun = max(dot(vP, normalize(vec3(-0.45, 0.42, -1.0))), 0.0);
  c += uSun * (pow(sun, 90.0) * 0.55 + pow(sun, 8.0) * 0.16);
  vec2 g = vP.xy / abs(vP.z) * 42.0;
  vec2 i = floor(g);
  float d = length(fract(g) - 0.5 - (vec2(h(i), h(i + 3.1)) - 0.5) * 0.6);
  c += uStars * step(0.80, h(i + 9.7)) * (1.0 - smoothstep(0.03, 0.13, d)) * smoothstep(0.0, 0.25, vP.y) * 0.95;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
    })
  }, [mood])
  return (
    <mesh material={mat} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[150, 32, 20]} />
    </mesh>
  )
}

/** A ribbon of falling water, brightest at its edges, that breaks into mist at the foot. */
function Falls({ h, w, ...p }: { h: number; w: number } & ThreeElements['mesh']) {
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uWindTime: windTime },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uWindTime; varying vec2 vUv;
float h(float x) { return fract(sin(x * 91.7) * 4375.5); }
void main() {
  float lane = floor(vUv.x * 9.0);
  float run = fract(vUv.y * 1.6 + uWindTime * (0.35 + 0.2 * h(lane)) + h(lane));
  float streak = smoothstep(0.55, 0.95, run) * step(0.35, h(lane + 2.0));
  float side = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
  vec3 c = mix(vec3(0.62, 0.86, 0.99), vec3(1.0), max(streak, 1.0 - side) * 0.9);
  gl_FragColor = vec4(c, side * smoothstep(0.0, 0.22, vUv.y) * 0.92);
  #include <colorspace_fragment>
}`,
      }),
    [],
  )
  return (
    <mesh material={mat} {...p}>
      <planeGeometry args={[w, h]} />
    </mesh>
  )
}

/** Islands in the sky: [x, y, z, size], with a grove, and sometimes a waterfall. */
const ISLES: [number, number, number, number][] = [
  [-15.5, 4.9, -23, 6.2], [-3.4, 6.2, -24, 3.1], [3.2, 4.6, -24, 4.0], [8.6, 7.4, -20, 2.7], [14.5, 5.2, -23, 3.6], [-19.5, 7.8, -25, 3.0], [5.0, 9.8, -30, 2.4],
]
function Isles({ still }: { still: boolean }) {
  const ref = useRef<Group>(null)
  useFrame(() => {
    if (still) return
    ref.current?.children.forEach((g, i) => (g.position.y = ISLES[i][1] + Math.sin(windTime.value * 0.4 + i * 1.9) * 0.14))
  })
  return (
    <group ref={ref}>
      {ISLES.map(([x, y, z, s], i) => (
        <group key={i} position={[x, y, z]} scale={s}>
          {put('isle', { rotation: [0, i, 0] })}
          {i === 0 && WORLD.has('castle') && put('castle', { position: [0, 0.04, -0.05], scale: 0.46, rotation: [0, 0.32, 0] })}
          {i === 2 && put('castle', { position: [0, 0.04, -0.1], scale: 0.36, rotation: [0, -0.2, 0] })}
          {Array.from({ length: 7 }, (_, k) => {
            const a = k * 2.399 + i
            const r = i === 0 || i === 2 ? 0.80 : 0.25 + rnd(k, i) * 0.5
            return put(['tree_a', 'tree_b', 'bush_flowers'][k % 3], { position: [Math.cos(a) * r, 0.04, Math.sin(a) * r * 0.8], scale: 0.15 + rnd(k, i + 4) * 0.07, rotation: [0, a, 0] }, k)
          })}
          {(i === 0 || i === 2 || i === 4) && <Falls h={2.0} w={0.30} position={[i === 0 ? 0.52 : -0.35, -0.94, 0.90]} />}
          {i === 0 && <Falls h={1.7} w={0.20} position={[-0.60, -0.80, 0.86]} />}
        </group>
      ))}
    </group>
  )
}

function Clouds({ still, mood }: { still: boolean; mood: StoryMood }) {
  const ref = useRef<Group>(null)
  const tint = mood === 'day' ? '#ffffff' : '#c9a9e6'
  const mat = useMemo(() => toon({ color: tint, vertexColors: true, rim: 0.1 }), [tint])
  useFrame(() => {
    if (still) return
    ref.current?.children.forEach((c, i) => (c.position.x = ((c.userData.x + windTime.value * (0.05 + 0.02 * (i % 3)) + 30) % 60) - 30))
  })
  return (
    <group ref={ref}>
      {Array.from({ length: 15 }, (_, i) => {
        const x = -28 + rnd(i) * 56
        return <mesh key={i} geometry={worldShape('cloud')} material={mat} userData={{ x }} position={[x, i < 8 ? 0.4 + rnd(i, 2) * 2.6 : 5 + rnd(i, 2) * 8, -17 - rnd(i, 3) * 22]} scale={2.2 + rnd(i, 4) * 3.4} />
      })}
    </group>
  )
}

/** Grass and flowers over the front hill, thicker near the edges of the picture. */
function Meadow() {
  const spots = useMemo(() => {
    const out: Record<string, { x: number; z: number; s: number; ry: number; c?: string }[]> = {}
    for (let i = 0; i < 900; i++) {
      const x = (rnd(i) * 2 - 1) * 9.6
      const z = -1.6 + rnd(i, 1) * 5.8
      if ((x / HILL.x) ** 2 + (z / HILL.z) ** 2 > 0.96) continue
      const k = rnd(i, 2)
      const name = k < 0.62 ? 'grass' : k < 0.74 ? 'grass_tall' : k < 0.83 ? 'flower_pink' : k < 0.92 ? 'flower_white' : 'flower_gold'
      ;(out[name] ??= []).push({ x, z, s: 0.85 + rnd(i, 3) * 0.7, ry: rnd(i, 4) * 6.3, c: name.startsWith('grass') ? `hsl(${94 + rnd(i, 5) * 14}, 44%, ${40 + rnd(i, 6) * 8}%)` : undefined })
    }
    return out
  }, [])
  return (
    <>
      {Object.entries(spots).map(([name, items]) => (
        <Scatter key={name} name={name} items={items} />
      ))}
    </>
  )
}
function Scatter({ name, items }: { name: string; items: { x: number; z: number; s: number; ry: number; c?: string }[] }) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const o = new Object3D()
    const c = new Color()
    items.forEach((p, i) => {
      o.position.set(p.x, hill(p.x, p.z) - 0.01, p.z)
      o.rotation.set(0, p.ry, 0)
      o.scale.setScalar(p.s)
      o.updateMatrix()
      ref.current!.setMatrixAt(i, o.matrix)
      if (p.c) ref.current!.setColorAt(i, c.set(p.c))
    })
    ref.current!.instanceMatrix.needsUpdate = true
  }, [items])
  return <instancedMesh ref={ref} args={[worldShape(name), worldMaterial(name), items.length]} frustumCulled={false} receiveShadow />
}

/** A mascot that breathes, nods and wags its tail. */
function Companion({ name, still, ...p }: { name: string; still: boolean } & ThreeElements['group']) {
  const model = useMemo(() => buildCreature(name), [name])
  useFrame(() => {
    if (still) return
    const t = windTime.value
    const head = model.getObjectByName('head')
    const tail = model.getObjectByName('tail')
    model.scale.y = 1 + Math.sin(t * 1.7) * 0.012
    if (head) head.rotation.z = Math.sin(t * 0.9) * 0.02
    if (tail) tail.rotation.y = Math.sin(t * 1.6) * 0.09
  })
  return (
    <group {...p}>
      <primitive object={model} />
    </group>
  )
}

/** One of the friends; the two in front wave now and then. */
function Friend({ f, still }: { f: (typeof FRIENDS)[number]; still: boolean }) {
  const [shot, setShot] = useState<OneShot | null>(null)
  useEffect(() => {
    if (still || f.wave === undefined) return
    const go = () => setShot((s) => ({ action: rnd((s?.seq ?? 0) + f.wave!, 3) > 0.5 ? 'cheer' : 'wave', seq: (s?.seq ?? 0) + 1 }))
    const first = setTimeout(go, 1200 + f.wave * 600)
    const again = setInterval(go, 9000 + f.wave * 700)
    return () => {
      clearTimeout(first)
      clearInterval(again)
    }
  }, [f, still])
  return <HeroModel appearance={f.look} position={[f.x, hill(f.x, f.z) + 0.02, f.z]} rotation={[0, f.turn, 0]} scale={f.s} oneShot={shot} reducedMotion={still} />
}

function Hill() {
  const geo = useMemo(() => new SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), [])
  const mat = useMemo(() => toon({ color: '#62a546', rim: 0.1 }), [])
  const rock = useMemo(() => toon({ color: '#a79bb8' }), [])
  return (
    <>
      <mesh geometry={geo} material={mat} position={[0, -HILL.y, 0]} scale={[HILL.x, HILL.y, HILL.z]} receiveShadow />
      <mesh material={rock} position={[0, -HILL.y - 2, 0]} scale={[HILL.x, 4, HILL.z]}>
        <cylinderGeometry args={[1, 0.7, 1, 40]} />
      </mesh>
    </>
  )
}

/** Moves the camera a little with the pointer, and keeps the friends in frame on narrow screens. */
function Eye({ still, empty, shift }: { still: boolean; empty: boolean; shift: number }) {
  const at = useMemo(() => new Vector3(), [])
  const size = useThree((s) => s.size)
  const first = useRef(true)
  useFrame(({ camera, pointer, clock }, dt) => {
    windTime.value = still ? 6 : clock.elapsedTime
    const wide = size.width / Math.max(1, size.height)
    const aside = wide > 1.25 ? shift : 0
    const tall = Math.max(0, 1.5 - wide) // 0 on wide screens, about 1 on an upright phone
    const z = (empty ? 14 : 11.6 + aside * 0.75) + tall * 6
    const k = still || first.current ? 1 : Math.min(1, dt * 2)
    first.current = false
    camera.position.x += (-aside + (still ? 0 : pointer.x * 0.7) - camera.position.x) * k
    camera.position.y += ((empty ? 3.6 : 2.5) + (still ? 0 : pointer.y * 0.25) - camera.position.y) * k
    camera.position.z += (z - camera.position.z) * k
    // Upright phones show the friends in the upper half, with the meadow behind the words below.
    camera.lookAt(at.set(0.5 - aside, (empty ? 3.2 : 1.95) - tall * (shift ? 3.4 : 0), 0))
  })
  return null
}


export function StoryWorld({ mood = 'day', empty = false, still = false, shift = 0 }: Props) {
  return (
    <>
      <Backdrop mood={mood} />
      <fog attach="fog" args={[SKY[mood].low, 18, mood === 'day' ? 78 : 70]} />
      {mood === 'day' ? (
        <StoryLight />
      ) : (
        <>
          <hemisphereLight args={['#8f9cff', '#5a46a8', 1.25]} />
          <directionalLight position={[-3, 5, 4]} intensity={0.95} color="#ffc9b0" />
          <pointLight position={[6.2, 2.4, 0.9]} intensity={9} distance={11} color="#7fdcff" />
        </>
      )}
      <Eye still={still} empty={empty} shift={shift} />
      <Clouds still={still} mood={mood} />
      <Isles still={still} />
      {put('airship', { position: [-10.5, 9.6, -17], rotation: [0, 0.35, 0.04], scale: 1.7 })}
      <Hill />
      <Meadow />
      {/* Trees and flowers frame the hill; fences lead to the gate. */}
      {([[-7.6, -1.2, 'tree_a', 1.9], [-9.0, 0.6, 'tree_b', 1.7], [-6.0, -2.4, 'bush_flowers', 1.7], [8.6, -1.6, 'tree_a', 2.0], [7.7, 1.4, 'bush_flowers', 1.5], [-5.2, 0.9, 'rock_c', 1.3], [9.4, 0.8, 'tree_c', 1.6], [2.3, 2.9, 'rock_a', 0.8]] as const).map(([x, z, n, s], i) => put(n, { position: [x, hill(x, z), z], scale: s, rotation: [0, i * 1.3, 0] }, i))}
      {([[-6.4, 2.0, 0.25], [-5.3, 2.25, 0.15], [-4.25, 2.42, 0.1]] as const).map(([x, z, r], i) => put('fence', { position: [x, hill(x, z), z], rotation: [0, r, (hill(x + 0.5, z) - hill(x - 0.5, z)) * 0.8], scale: 1.05 }, `f${i}`))}
      {put('signpost', { position: [-4.7, hill(-4.7, 1.1), 1.1], scale: 1.35, rotation: [0, 0.35, 0] })}
      {put('academy', { position: [6.5, hill(6.5, -1.2) - 0.05, -1.2], rotation: [0, -0.42, 0], scale: 1.15 })}
      {!empty && (
        <>
          <Companion name="trex" still={still} position={[3.15, hill(3.15, -0.7) - 0.08, -0.7]} rotation={[0, -0.34, 0]} scale={1.12} />
          <Companion name="cat" still={still} position={[-3.1, hill(-3.1, 1.75), 1.75]} rotation={[0, 0.35, 0]} scale={1.15} />
          {/* Her storybook floats open in front of her. */}
          {put('open_book', { position: [0.27, hill(0.35, 1.7) + 0.98, 2.28], rotation: [0.75, -0.12, 0], scale: 1.0 })}
          <Companion name="slime" still={still} position={[1.75, hill(1.75, 2.45), 2.45]} rotation={[0, -0.35, 0]} scale={0.95} />
          <Suspense fallback={null}>
            {FRIENDS.map((f) => (
              <Friend key={f.x} f={f} still={still} />
            ))}
          </Suspense>
        </>
      )}
    </>
  )
}

/** The scene in its own canvas. `active`: drawn only while it can be seen. */
export default function StoryScene({ active = true, still = false, ...scene }: Props) {
  return (
    <Canvas flat dpr={[1, 1.75]} frameloop={active ? 'always' : 'never'} camera={{ position: [0, scene.empty ? 3.6 : 2.5, scene.empty ? 14 : 11.6], fov: 34, near: 0.1, far: 320 }} gl={{ alpha: true, antialias: true, preserveDrawingBuffer: still }}>
      <StoryWorld still={still} {...scene} />
    </Canvas>
  )
}
