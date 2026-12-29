import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BackSide, BoxGeometry, Color, CylinderGeometry, InstancedMesh, MeshBasicMaterial, Object3D, OctahedronGeometry, PlaneGeometry, ShaderMaterial, type BufferGeometry, type Material } from 'three'
import type { GameMap } from '../game/map'
import type { WorldSim } from '../game/sim'
import { toon } from './art/toon'
import { cableRuns } from './cables'
import { THEMES } from './themes'
import { windTime } from './wind'

// The cybersecurity look of every island, in the blue magic of the loading picture's gate: a shield around the shore,
// light running along the roads in a stone channel, and malware bits
// buzzing round each monster. Seven draw calls in all, whatever the size of the island.

const WALL_H = 5
const OUT = 1.6 // how far off the shore the firewall stands

/** Hexagons that glow in waves. Only the far sides are drawn (BackSide), so the wall never covers the player. */
function wallMaterial(colour: string) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: BackSide,
    blending: AdditiveBlending,
    uniforms: { uWindTime: windTime, uColour: { value: new Color(colour) } },
    vertexShader: `varying vec3 vPos;
void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uWindTime; uniform vec3 uColour; varying vec3 vPos;
float hexEdge(vec2 p) {
  vec2 r = vec2(1.0, 1.7320508), h = r * 0.5;
  vec2 a = mod(p, r) - h, b = mod(p - h, r) - h;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  g = abs(g);
  return 0.5 - max(dot(g, normalize(vec2(1.0, 1.7320508))), g.x);
}
void main() {
  float up = vPos.y / ${WALL_H.toFixed(1)} + 0.5;
  float along = vPos.x + vPos.z;
  float d = hexEdge(vec2(along, vPos.y) * 0.9);
  float edge = 1.0 - smoothstep(0.02, 0.07, d);
  float wave = 0.5 + 0.5 * sin(along * 0.5 - uWindTime * 1.6 + vPos.y);
  float a = (edge * (0.30 + 0.45 * wave) + 0.05 + 0.07 * wave) * pow(1.0 - up, 1.6);
  gl_FragColor = vec4(uColour, a);
}`,
  })
}

/** Light flowing along a channel: pulses that travel, brightest in the middle, with a soft glow on the ground around. */
function flowMaterial(colour: string) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uWindTime: windTime, uColour: { value: new Color(colour) } },
    vertexShader: `varying vec2 vAt; varying float vSide;
void main() {
  vec3 size3 = vec3(length(instanceMatrix[0].xyz), 0.0, length(instanceMatrix[2].xyz));
  bool x = size3.x > size3.z;
  vAt = vec2((x ? position.x * size3.x : position.z * size3.z), instanceMatrix[3].x + instanceMatrix[3].z);
  vSide = (x ? position.z : position.x) * 2.0;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `uniform float uWindTime; uniform vec3 uColour; varying vec2 vAt; varying float vSide;
void main() {
  float d = abs(vSide);
  float pulse = pow(0.5 + 0.5 * sin(vAt.x * 1.1 - uWindTime * 2.4 + vAt.y * 3.0), 3.0);
  float core = 1.0 - smoothstep(0.08, 0.20, d);
  float halo = pow(1.0 - d, 2.2);
  vec3 c = mix(uColour * vec3(0.55, 0.85, 1.05), vec3(1.0), core * pulse * 0.75);
  gl_FragColor = vec4(c, max(core * 0.95, halo * (0.20 + 0.28 * pulse)));
  #include <colorspace_fragment>
}`,
  })
}

const box = new BoxGeometry(1, 1, 1)
const strand = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
const disc = new CylinderGeometry(0.2, 0.25, 0.12, 6)
const gem = new OctahedronGeometry(0.13)
const KERB = toon({ color: '#cfc6e2' })

type Place = (o: Object3D, i: number) => void
/** Many copies of one shape; `still` places them once, `each` places them every frame. */
function Copies({ geometry, material, count, still, each }: { geometry: BufferGeometry; material: Material; count: number; still?: Place; each?: Place }) {
  const ref = useRef<InstancedMesh>(null)
  const o = useMemo(() => new Object3D(), [])
  const put = (place: Place) => {
    const m = ref.current
    if (!m) return
    for (let i = 0; i < count; i++) {
      place(o, i)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  }
  useLayoutEffect(() => {
    if (still) put(still)
  })
  useFrame(() => {
    if (each) put(each)
  })
  return <instancedMesh key={count} ref={ref} args={[geometry, material, count]} frustumCulled={false} />
}

export function CyberLayer({ map, sim, moving }: { map: GameMap; sim: WorldSim; moving: boolean }) {
  const neon = THEMES[map.theme].neon
  const wall = useMemo(() => wallMaterial(neon), [neon])
  const core = useMemo(() => new MeshBasicMaterial({ color: neon, toneMapped: false }), [neon])
  const flow = useMemo(() => flowMaterial(neon), [neon])
  const runs = useMemo(() => cableRuns(map), [map])
  /** A strip along run `r`, `wide` across. */
  const strip =
    (wide: number, y: number, high: number): Place =>
    (o, i) => {
      const r = runs[i]
      const x = r.along === 'x'
      o.position.set(r.x + (x ? r.length / 2 : 0.5), y, r.y + (x ? 0.5 : r.length / 2))
      o.scale.set(x ? r.length : wide, high, x ? wide : r.length)
    }
  /** The junction at either end of a run. */
  const end = (i: number) => {
    const r = runs[i >> 1]
    const at = i % 2 ? r.length - 0.5 : 0.5
    return r.along === 'x' ? [r.x + at, r.y + 0.5] : [r.x + 0.5, r.y + at]
  }
  const time = () => (moving ? windTime.value : 0)

  return (
    <group>
      <mesh position={[map.width / 2, WALL_H / 2 - 0.6, map.height / 2]} material={wall}>
        <boxGeometry args={[map.width + OUT * 2, WALL_H, map.height + OUT * 2]} />
      </mesh>
      {runs.length > 0 && (
        <>
          <Copies geometry={box} material={KERB} count={runs.length} still={strip(0.17, 0.001, 0.02)} />
          <Copies geometry={strand} material={flow} count={runs.length} still={strip(0.72, 0.022, 1)} />
          <Copies
            geometry={gem}
            material={core}
            count={runs.length}
            each={(o, i) => {
              // Packets run there and back, eased at the ends, each at its own moment.
              const r = runs[i]
              const x = r.along === 'x'
              const at = 0.5 + (0.5 - 0.5 * Math.cos(((time() * 1.6) / r.length + i * 0.37) * Math.PI)) * (r.length - 1)
              o.position.set(x ? r.x + at : r.x + 0.5, 0.16 + Math.sin(time() * 3 + i) * 0.03, x ? r.y + 0.5 : r.y + at)
              o.rotation.set(0, time() * 2 + i, 0)
              o.scale.setScalar(0.55)
            }}
          />
          <Copies
            geometry={disc}
            material={KERB}
            count={runs.length * 2}
            still={(o, i) => {
              const [x, z] = end(i)
              o.position.set(x, 0.05, z)
            }}
          />
          <Copies
            geometry={gem}
            material={core}
            count={runs.length * 2}
            each={(o, i) => {
              const [x, z] = end(i)
              o.position.set(x, 0.45 + Math.sin(time() * 1.8 + i) * 0.07, z)
              o.rotation.y = time() + i
            }}
          />
        </>
      )}
      <Malware sim={sim} moving={moving} />
    </group>
  )
}

const BITS = 3 // of each colour
const RED = new MeshBasicMaterial({ color: '#ff3358', toneMapped: false })
const PINK = new MeshBasicMaterial({ color: '#b43dff', toneMapped: false })

/** Little corrupted cubes that circle each monster until it is beaten. */
function Malware({ sim, moving }: { sim: WorldSim; moving: boolean }) {
  return (
    <>
      {[RED, PINK].map((mat, half) => (
        <Copies
          key={half}
          geometry={box}
          material={mat}
          count={sim.monsters.length * BITS}
          each={(o, n) => {
            const t = moving ? windTime.value : 0
            const i = n * 2 + half
            const s = sim.monsters[Math.floor(n / BITS)]
            const a = t * 1.5 + (i * Math.PI) / BITS
            // Stepped heights make them jump like a broken picture.
            const jump = Math.floor(t * 5 + i * 1.7) % 4
            o.position.set(s.pos.x + Math.cos(a) * 0.75, 0.3 + ((i * 0.37) % 0.9) + jump * 0.05, s.pos.y + Math.sin(a) * 0.75)
            o.rotation.set(a, a * 0.7, 0)
            o.scale.setScalar(s.alive ? 0.08 + (jump === 0 ? 0.07 : 0) : 0)
          }}
        />
      ))}
    </>
  )
}
