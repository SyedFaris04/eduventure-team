import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float, OrbitControls, RoundedBox, Sparkles } from '@react-three/drei'
import { AdditiveBlending, Shape, type Group } from 'three'

// Palette tokens (CSS variables are not readable by WebGL materials).
const C = { wood: '#5b4a8a', cyan: '#35e0ff', mint: '#3ff2a8', pink: '#ff5fb0', gold: '#ffd257', ink: '#141033' }

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.07, 0.1, 0.4, 6]} />
        <meshToonMaterial color={C.wood} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <coneGeometry args={[0.42, 0.85, 7]} />
        <meshToonMaterial color="#23907c" />
      </mesh>
      <mesh position={[0, 1.05, 0]}>
        <coneGeometry args={[0.3, 0.6, 7]} />
        <meshToonMaterial color="#3fd0a0" />
      </mesh>
    </group>
  )
}

/** A server rack with rows of blinking lights: the thing worth protecting. */
function Server({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const lights = useRef<Group>(null)
  useFrame((state) => {
    lights.current?.children.forEach((l, i) => (l.visible = Math.sin(state.clock.elapsedTime * (2 + (i % 3)) + i * 1.7) > -0.6))
  })
  return (
    <group position={position} scale={scale}>
      <RoundedBox args={[0.62, 1.25, 0.5]} radius={0.06} position={[0, 0.62, 0]}>
        <meshStandardMaterial color="#22306e" roughness={0.45} metalness={0.3} />
      </RoundedBox>
      {[0.24, 0.5, 0.76, 1.02].map((y) => (
        <mesh key={y} position={[0, y, 0.252]}>
          <boxGeometry args={[0.5, 0.17, 0.02]} />
          <meshStandardMaterial color="#0c1440" />
        </mesh>
      ))}
      <group ref={lights}>
        {[0.24, 0.5, 0.76, 1.02].flatMap((y, r) =>
          [0, 1, 2].map((k) => (
            <mesh key={`${r}${k}`} position={[-0.16 + k * 0.1, y, 0.27]}>
              <sphereGeometry args={[0.026, 8, 8]} />
              <meshBasicMaterial color={[C.mint, C.cyan, C.pink][(r + k) % 3]} toneMapped={false} />
            </mesh>
          )),
        )}
      </group>
    </group>
  )
}

function Island() {
  return (
    <group>
      <mesh>
        <cylinderGeometry args={[2, 1.95, 0.28, 10]} />
        <meshStandardMaterial color="#2fa98f" roughness={0.8} />
      </mesh>
      <mesh position={[0, -0.2, 0]}>
        <cylinderGeometry args={[1.98, 1.85, 0.2, 10]} />
        <meshStandardMaterial color="#1d6f72" />
      </mesh>
      <mesh position={[0, -1.25, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[1.85, 2, 10]} />
        <meshStandardMaterial color="#4a3f86" flatShading />
      </mesh>
      <mesh position={[0.5, -1.4, 0.4]} rotation={[Math.PI, 0.4, 0]}>
        <coneGeometry args={[0.6, 1.1, 6]} />
        <meshStandardMaterial color="#352c66" flatShading />
      </mesh>
      {/* Data cables from the servers to the shore. */}
      {[-0.5, 0.35, 1.15].map((a) => (
        <mesh key={a} position={[Math.sin(a) * 0.95, 0.15, Math.cos(a) * 0.95]} rotation={[0, a, 0]}>
          <boxGeometry args={[0.05, 0.02, 1.5]} />
          <meshBasicMaterial color={C.cyan} toneMapped={false} />
        </mesh>
      ))}
      <Server position={[-0.62, 0.14, -0.35]} scale={1.1} />
      <Server position={[0.1, 0.14, -0.6]} scale={0.85} />
      <Server position={[0.72, 0.14, -0.3]} scale={0.65} />
      <Tree position={[-1.4, 0.14, 0.5]} />
      <Tree position={[1.35, 0.14, 0.5]} scale={0.85} />
    </group>
  )
}

/** The firewall: a dome of light whose panels turn slowly. */
function Firewall() {
  const ref = useRef<Group>(null)
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.12
  })
  return (
    <group ref={ref} position={[0, 0.1, 0]}>
      <mesh>
        <icosahedronGeometry args={[2.25, 2]} />
        <meshBasicMaterial color={C.cyan} wireframe transparent opacity={0.22} depthWrite={false} blending={AdditiveBlending} />
      </mesh>
      <mesh>
        <sphereGeometry args={[2.2, 32, 24]} />
        <meshBasicMaterial color="#2b6bff" transparent opacity={0.1} depthWrite={false} blending={AdditiveBlending} />
      </mesh>
    </group>
  )
}

function Padlock() {
  const ref = useRef<Group>(null)
  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.8) * 0.6
  })
  return (
    <group ref={ref} scale={1.15}>
      <RoundedBox args={[0.8, 0.66, 0.34]} radius={0.1}>
        <meshStandardMaterial color={C.gold} roughness={0.3} metalness={0.45} />
      </RoundedBox>
      <mesh position={[0, 0.33, 0]}>
        <torusGeometry args={[0.25, 0.07, 12, 28, Math.PI]} />
        <meshStandardMaterial color="#dfe8ff" roughness={0.25} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.04, 0.175]}>
        <circleGeometry args={[0.09, 20]} />
        <meshBasicMaterial color={C.ink} />
      </mesh>
      <mesh position={[0, -0.09, 0.175]}>
        <planeGeometry args={[0.07, 0.2]} />
        <meshBasicMaterial color={C.ink} />
      </mesh>
    </group>
  )
}

function Key() {
  const ref = useRef<Group>(null)
  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.9) * 0.7
  })
  return (
    <group ref={ref} rotation={[0, 0, -0.5]}>
      <mesh position={[0, 0.32, 0]}>
        <torusGeometry args={[0.2, 0.065, 12, 28]} />
        <meshStandardMaterial color={C.pink} roughness={0.3} metalness={0.4} />
      </mesh>
      <mesh position={[0, -0.14, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.56, 12]} />
        <meshStandardMaterial color={C.pink} roughness={0.3} metalness={0.4} />
      </mesh>
      {[-0.26, -0.38].map((y) => (
        <mesh key={y} position={[0.11, y, 0]}>
          <boxGeometry args={[0.16, 0.06, 0.07]} />
          <meshStandardMaterial color={C.pink} roughness={0.3} metalness={0.4} />
        </mesh>
      ))}
    </group>
  )
}

const shieldShape = (() => {
  const s = new Shape()
  s.moveTo(0, 0.55).quadraticCurveTo(0.28, 0.42, 0.45, 0.4).quadraticCurveTo(0.5, -0.2, 0, -0.55).quadraticCurveTo(-0.5, -0.2, -0.45, 0.4).quadraticCurveTo(-0.28, 0.42, 0, 0.55)
  return s
})()

function Shield() {
  return (
    <group rotation={[0, -0.45, 0]}>
      <mesh>
        <extrudeGeometry args={[shieldShape, { depth: 0.12, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }]} />
        <meshStandardMaterial color="#2f7bff" roughness={0.3} metalness={0.35} />
      </mesh>
      {/* The tick. */}
      <mesh position={[-0.12, -0.05, 0.2]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.09, 0.28, 0.05]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.08, 0.03, 0.2]} rotation={[0, 0, -Math.PI / 5]}>
        <boxGeometry args={[0.09, 0.46, 0.05]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  )
}

/**
 * Welcome-page hero. Lazy-loaded so three.js never ships in the first download.
 * The website adds `spin` (turns slowly, drag to rotate) and pauses it with `active` while it is off-screen.
 */
export default function HeroScene({ spin = false, active = true }: { spin?: boolean; active?: boolean }) {
  return (
    <Canvas dpr={[1, 2]} frameloop={active ? 'always' : 'never'} camera={{ position: [0, 1.1, 8.6], fov: 38 }} gl={{ alpha: true, antialias: true }}>
      {spin && <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.8} minPolarAngle={Math.PI / 3} maxPolarAngle={Math.PI / 1.9} />}
      <hemisphereLight args={['#bcd4ff', '#7a4fd0', 1.6]} />
      <directionalLight position={[4, 6, 5]} intensity={2.4} color="#fff1dc" />
      <pointLight position={[-3, 1, 3]} intensity={14} color={C.pink} />
      <Float speed={1.2} floatIntensity={0.5} rotationIntensity={0.12}>
        <group position={[0, -0.75, 0]} rotation={[0.12, -0.5, 0]} scale={0.84}>
          <Island />
          <Firewall />
        </group>
      </Float>
      <Float position={[-1.55, 1.45, 0.3]} speed={1.8} floatIntensity={1}>
        <Shield />
      </Float>
      <Float position={[0.1, 1.85, 0]} speed={1.5} floatIntensity={0.8}>
        <Padlock />
      </Float>
      <Float position={[1.6, 1.25, 0.3]} speed={1.6} floatIntensity={1}>
        <Key />
      </Float>
      <Sparkles count={40} scale={[7, 4.5, 3]} size={3} speed={0.35} color={C.cyan} />
    </Canvas>
  )
}
