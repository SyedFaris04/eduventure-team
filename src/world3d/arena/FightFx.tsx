import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, ExtrudeGeometry, Mesh, MeshBasicMaterial, Object3D, OctahedronGeometry, PlaneGeometry, ShaderMaterial, Shape, SRGBColorSpace,
  Group, type BufferGeometry, type InstancedMesh, type Material, type PointLight,
} from 'three'
import { addModel } from '../art/creature'
import { buildPet } from '../pet/buildPet'
import { skinOf } from '../pet/petSkins'
import { arenaMaterial, arenaShape } from './kit'
import { fighterPose, HIT, HOME, isMelee, KO, other, span, storyTime, type Side, type Style } from './cuts'
import type { Fight } from './fight'
import type { PetLooks } from './Fighter'

const out = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3
const rnd = (i: number, k = 0) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const glow = (opacity = 0, color = '#ffffff') => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, forceSinglePass: true, toneMapped: false })

/** One edge of a keris's wavy blade. (A straight sword standing on its point looked like a religious cross.) */
const kerisEdge = (side: 1 | -1) =>
  Array.from({ length: 18 }, (_, i): [number, number] => {
    const y = (i + 1) * 0.2
    return [Math.sin(y * 4.2) * 0.2 + side * (0.08 + y * 0.125), y]
  })

/** The outline of the great weapon of light that lands the last blow, pointing down (+y is the grip). */
function greatShape(style: Style): Shape {
  const s = new Shape()
  const pts: Record<Style, [number, number][]> = {
    blade: [[0, 0], ...kerisEdge(1), [1.25, 3.62], [1.1, 3.86], [0.3, 3.98], [0.3, 4.4], [0.52, 4.72], [0.98, 4.86], [1.04, 5.16], [0.6, 5.36], [0.1, 5.2], [-0.2, 4.8], [-0.26, 3.98], [-0.8, 3.86], [-0.82, 3.66], ...kerisEdge(-1).reverse()],
    bow: [[0, 0], [0.62, 1.1], [0.16, 0.95], [0.16, 3.9], [0.60, 4.4], [0.60, 5.0], [0, 4.6], [-0.60, 5.0], [-0.60, 4.4], [-0.16, 3.9], [-0.16, 0.95], [-0.62, 1.1]],
    magic: [[0, 0], [0.75, 1.5], [0.62, 2.7], [0, 3.6], [-0.62, 2.7], [-0.75, 1.5]],
    ink: [[0, 0], [0.14, 0.75], [0.62, 1.6], [0.50, 2.2], [0.72, 2.5], [0.62, 3.4], [0.30, 4.6], [-0.10, 5.1], [-0.34, 4.0], [-0.30, 2.6], [-0.46, 2.3], [-0.24, 1.5], [-0.08, 0.75]],
  }
  pts[style].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  s.closePath()
  return s
}
const greatGeo = (style: Style) => new ExtrudeGeometry(greatShape(style), { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }).translate(0, 0, -0.08)

/** Draws a picture once for an effect. White takes the fighter's colour. Null without a 2D canvas (tests). */
function draw(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): CanvasTexture | null {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  if (!g) return null
  g.translate(w / 2, h / 2)
  g.fillStyle = g.strokeStyle = '#fff'
  paint(g)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}
const TAU = Math.PI * 2
/** A soft round glow. */
const haloTexture = () => draw(128, 128, (g) => {
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 64)
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(-64, -64, 128, 128)
})
/** The circle of light under a fighter gathering power: rings, a square, a lock, and ones and noughts. */
const sealTexture = () => draw(512, 512, (g) => {
  const circle = (r: number, w: number) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke() }
  circle(244, 7); circle(222, 3); circle(150, 5); circle(92, 4)
  g.lineWidth = 5
  for (const turn of [0, Math.PI / 4]) { g.save(); g.rotate(turn); g.strokeRect(-106, -106, 212, 212); g.restore() }
  g.font = 'bold 27px monospace'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (let i = 0; i < 28; i++) { g.save(); g.rotate((i / 28) * TAU); g.fillText(i % 3 ? String(i % 2) : '★', 0, -186); g.restore() }
  g.beginPath(); g.roundRect(-34, -14, 68, 52, 9); g.fill()
  g.lineWidth = 12
  g.beginPath(); g.arc(0, -14, 22, Math.PI, 0); g.stroke()
})
/** A comic-book burst: a jagged star. */
const burstTexture = (points: number, inner: number) => draw(256, 256, (g) => {
  g.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner * (0.8 + rnd(i) * 0.35) : 88 + rnd(i, 1) * 38
    g.lineTo(Math.sin((i / points) * Math.PI) * r, -Math.cos((i / points) * Math.PI) * r)
  }
  g.fill()
})
/** The sweep of a blade: a crescent, sharp at the outer edge and thinning to nothing behind. */
const crescentTexture = () => draw(512, 512, (g) => {
  const r = g.createRadialGradient(0, 0, 130, 0, 0, 252)
  r.addColorStop(0, 'rgba(255,255,255,0.1)'); r.addColorStop(0.55, 'rgba(255,255,255,0.65)'); r.addColorStop(1, 'rgba(255,255,255,1)')
  g.fillStyle = r
  g.beginPath()
  g.arc(0, 0, 252, -2.5, 1.2)
  for (let i = 60; i >= 0; i--) {
    const k = i / 60
    const a = -2.5 + k * 3.7
    const w = 252 - 112 * Math.sin(Math.PI * k ** 1.5) ** 0.9
    g.lineTo(Math.cos(a) * w, Math.sin(a) * w)
  }
  g.fill()
})
/** A ring of force: bright at the rim, soft inside. */
const ringTexture = () => draw(256, 256, (g) => {
  const r = g.createRadialGradient(0, 0, 60, 0, 0, 126)
  r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.72, 'rgba(255,255,255,0.28)'); r.addColorStop(0.9, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(-128, -128, 256, 256)
})
/** Light streaming upwards, fading out at the top. */
const streamTexture = () => draw(256, 256, (g) => {
  for (let i = 0; i < 46; i++) {
    const h = 90 + rnd(i) * 160
    const grad = g.createLinearGradient(0, 128, 0, 128 - h)
    grad.addColorStop(0, 'rgba(255,255,255,0.75)'); grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(-128 + rnd(i, 1) * 250, 128 - h, 2 + rnd(i, 2) * 9, h)
  }
  const base = g.createLinearGradient(0, 128, 0, -60)
  base.addColorStop(0, 'rgba(255,255,255,0.6)'); base.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = base
  g.fillRect(-128, -128, 256, 256)
})
/** A four-pointed twinkle. */
const twinkleTexture = () => draw(64, 64, (g) => {
  g.beginPath()
  for (let i = 0; i < 8; i++) g.lineTo(Math.sin((i / 4) * Math.PI) * (i % 2 ? 8 : 31), -Math.cos((i / 4) * Math.PI) * (i % 2 ? 8 : 31))
  g.fill()
})
/** Cracks in the floor under the last blow. */
const crackTexture = () => draw(512, 512, (g) => {
  g.lineJoin = 'round'
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + rnd(i) * 0.4
    const far = 130 + rnd(i, 1) * 115
    let x = 0, y = 0
    for (let k = 1; k <= 5; k++) {
      const r = (far * k) / 5
      const nx = Math.cos(a + (rnd(i, k + 2) - 0.5) * 0.45) * r
      const ny = Math.sin(a + (rnd(i, k + 2) - 0.5) * 0.45) * r
      g.strokeStyle = 'rgba(60,32,30,0.85)'
      g.lineWidth = 15 - k * 2.6
      g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke()
      if (k === 3) { g.lineWidth = 4; g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(a + 0.9) * 45, ny + Math.sin(a + 0.9) * 45); g.stroke() }
      x = nx; y = ny
    }
  }
})

const SPARKS = 46
const MOTES = 26
const CHUNKS = 14
const RINGS = 4
const PAPERS = 130
const STRIKES = 7
const PAPER_COLOURS = ['#ffd15c', '#ff7d8f', '#6fd4ff', '#8fe86a', '#ffffff', '#b58cff']

type Props = { fight: Fight; pets: Record<Side, PetLooks | null>; low: boolean }

/** Every light and spark of a fight, drawn from the timeline. One set of meshes, reused by every blow. */
export function FightFx({ fight, pets, low }: Props) {
  const m = useMemo(() => {
    const halo = haloTexture()
    const light = (map: CanvasTexture | null) => { const x = glow(); x.map = map; return x }
    // Painted effects keep their colour in front of a bright arena, where added light would only turn white.
    const paint = (map: CanvasTexture | null) => new MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide, forceSinglePass: true, toneMapped: false })
    const ghost = new ShaderMaterial({
      transparent: true, // it hides its own far side, so the spirit has a clear shape
      uniforms: { uColour: { value: new Color() }, uPower: { value: 0 }, uTime: { value: 0 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main() { vY = position.y; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform vec3 uColour; uniform float uPower, uTime; varying vec3 vN; varying vec3 vV; varying float vY; void main() { float rim = pow(1.0 - abs(dot(vN, vV)), 1.5); float band = 0.5 + 0.5 * sin(vY * 38.0 - uTime * 5.0); gl_FragColor = vec4(mix(uColour * (0.95 + 0.55 * max(vN.y, 0.0) + 0.25 * band), vec3(1.0), rim * 0.8), (0.74 + 0.10 * band + rim * 0.26) * uPower); \n#include <colorspace_fragment>\n }',
    })
    const burst = burstTexture(13, 46)
    const crescent = crescentTexture()
    const stream = streamTexture()
    const ring = ringTexture()
    return {
      spark: paint(twinkleTexture()), mote: paint(twinkleTexture()), arc: paint(crescent), arc2: paint(crescent), trail: light(halo), halo: light(halo), burst: paint(burst), burst2: paint(burst), beam: light(stream), beamCore: light(stream), aura: light(stream), seal: light(sealTexture()), great: paint(null), greatCore: paint(null), greatHalo: light(halo), shot: paint(null), shotCore: paint(null), shotHalo: light(halo), ghost,
      rings: Array.from({ length: RINGS }, () => light(ring)),
      crack: new MeshBasicMaterial({ map: crackTexture(), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
      shade: [0, 1].map(() => new MeshBasicMaterial({ map: halo, color: '#2a1626', transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })),
      star: new MeshBasicMaterial({ map: twinkleTexture(), color: '#ffdf5e', toneMapped: false, transparent: true, opacity: 0, side: DoubleSide, forceSinglePass: true }),
      paper: new MeshBasicMaterial({ color: '#ffffff', side: DoubleSide, forceSinglePass: true, toneMapped: false }),
    }
  }, [])
  const geo = useMemo(() => {
    const greats: Record<Style, BufferGeometry> = { blade: greatGeo('blade'), bow: greatGeo('bow'), magic: greatGeo('magic'), ink: greatGeo('ink') }
    return {
      greats, gem: new OctahedronGeometry(0.09), flat: new PlaneGeometry(1, 1), disc: new CircleGeometry(1, 40), pillar: new CylinderGeometry(1, 1, 14, 28, 1, true).translate(0, 7, 0), aura: new CylinderGeometry(1.35, 0.85, 3.4, 32, 1, true).translate(0, 1.7, 0), paper: new PlaneGeometry(0.11, 0.16),
    }
  }, [])

  const r = {
    sparks: useRef<InstancedMesh>(null), motes: useRef<InstancedMesh>(null), chunks: useRef<InstancedMesh>(null), papers: useRef<InstancedMesh>(null),
    arc: useRef<Group>(null), trail: useRef<Mesh>(null), halo: useRef<Mesh>(null), burst: useRef<Group>(null), light: useRef<PointLight>(null), beam: useRef<Group>(null), aura: useRef<Mesh>(null), seal: useRef<Mesh>(null), great: useRef<Group>(null), shot: useRef<Group>(null), ghost: useRef<Group>(null), crack: useRef<Mesh>(null), stars: useRef<Group>(null), rings: useRef<Group>(null), shades: useRef<Group>(null), strikes: useRef<Group>(null),
  }
  const ghosts = useMemo(() => {
    const make = (p: PetLooks | null) => {
      if (!p) return null
      const g = buildPet(p.species, 'adult', p.form ?? 'seimbang', p.look)
      g.traverse((o) => {
        if (!(o instanceof Mesh)) return
        if (o.name === 'line' || o.name === 'mouth') o.visible = false
        else if (o.name !== 'eyes') o.material = m.ghost
      })
      return g
    }
    return { me: make(pets.me), them: make(pets.them) }
  }, [pets.me, pets.them, m])
  // What a pet with a skin strikes with, a handful of each.
  const strikes = useMemo(() => {
    const make = (p: PetLooks | null) => {
      const g = new Group()
      const skin = p && skinOf(p.look)
      for (let i = 0; skin && i < STRIKES; i++) {
        const one = new Group()
        addModel(one, `skin/${skin.kit}/shot`)
        g.add(one)
      }
      return g
    }
    return [make(pets.me), make(pets.them)]
  }, [pets.me, pets.them])
  const o = useMemo(() => new Object3D(), [])
  const tint = useMemo(() => new Color(), [])

  useFrame(({ camera }) => {
    const { cut, t, now } = fight
    const s = cut ? storyTime(cut, t) : 0
    const by = cut?.by ?? 'me'
    const side = by === 'me' ? 1 : -1 // which way the blow goes
    const { style, colour } = fight.style[by]
    const hit = cut?.kind === 'hit'
    const ko = cut?.kind === 'ko'
    const pet = pets[by]
    const skin = pet ? skinOf(pet.look) : undefined
    const petColour = skin?.colour ?? colour // a skin has a light of its own
    const paint = (...x: MeshBasicMaterial[]) => x.forEach((q) => q.color.set(colour))
    paint(m.mote, m.arc, m.trail, m.halo, m.burst, m.beam, m.aura, m.seal, m.great, m.greatHalo, m.shot, m.shotHalo, ...m.rings)
    const foe = fighterPose(cut, other(by), t, 'blade')
    const hero = fighterPose(cut, by, t, style)
    const face = (x: Object3D | null) => x?.quaternion.copy(camera.quaternion)

    // Round shadows under both fighters.
    r.shades.current?.children.forEach((c, i) => {
      const p = fighterPose(cut, i ? 'them' : 'me', t, fight.style[i ? 'them' : 'me'].style)
      c.position.set(p.x, 0.02, p.z)
      const k = Math.max(0.35, 1 - p.y * 0.16)
      c.scale.setScalar(0.85 * k)
      ;(m.shade[i] as MeshBasicMaterial).opacity = 0.6 * k
    })

    // Power gathering: motes spiralling in, a pillar of aura and the seal on the floor.
    const charge = hit ? span(s, 0, isMelee(style) ? 420 : HIT.impact - 300) : ko ? span(t, KO.charge - 300, KO.leap) : 0
    const charging = charge > 0 && charge < 1
    const motes = r.motes.current
    if (motes) {
      motes.visible = charging
      if (charging)
        for (let i = 0; i < MOTES; i++) {
          const k = (charge * (ko ? 5 : 1.6) + rnd(i)) % 1
          const a = rnd(i, 1) * 6.28 + k * 5
          const far = (ko ? 3.4 : 1.7) * (1 - out(k))
          o.position.set(hero.x + Math.sin(a) * far, hero.y + 0.3 + rnd(i, 2) * 1.8 * (1 - k * 0.4), hero.z + Math.cos(a) * far)
          o.quaternion.copy(camera.quaternion)
          o.scale.setScalar((ko ? 0.46 : 0.3) * (0.4 + k))
          o.updateMatrix()
          motes.setMatrixAt(i, o.matrix)
        }
      motes.instanceMatrix.needsUpdate = true
      m.mote.opacity = 0.95
    }
    const aura = r.aura.current
    if (aura) {
      const p = ko ? span(t, KO.charge, KO.charge + 400) * (1 - span(t, KO.dive, KO.impact)) : 0
      aura.visible = p > 0
      aura.position.set(hero.x, hero.y - 0.15, hero.z)
      aura.scale.set(1 + Math.sin(now / 70) * 0.06, 1 + p * 0.5 + Math.sin(now / 50) * 0.05, 1 + Math.sin(now / 70) * 0.06)
      aura.rotation.y = now / 300
      m.aura.opacity = p * 0.85
    }
    const seal = r.seal.current
    if (seal) {
      const p = ko ? out(span(t, KO.charge - 100, KO.charge + 500)) * (1 - span(t, KO.leap + 300, KO.dive)) : hit && !isMelee(style) ? out(span(s, 0, 300)) * (1 - span(s, HIT.impact, HIT.impact + 250)) : 0
      seal.visible = p > 0
      seal.position.set(-HOME * side, 0.04, 0)
      seal.scale.setScalar((ko ? 2.6 : 1.3) * p)
      seal.rotation.set(-Math.PI / 2, 0, now / 900)
      m.seal.opacity = p * 0.95
    }

    // The pet's spirit rises, huge, behind its fighter (with no pet, the great weapon stands there instead).
    const spirit = ko ? out(span(t, KO.charge + 150, KO.charge + 950)) * (1 - span(t, KO.dive - 100, KO.impact + 40)) : 0
    if (r.ghost.current) {
      const g = r.ghost.current
      g.visible = spirit > 0 && Boolean(ghosts[by])
      g.children.forEach((c, i) => (c.visible = (i === 0) === (by === 'me')))
      const leap = out(span(t, KO.leap, KO.dive))
      g.position.set((-HOME + 1.9 + 0.6 * leap) * side, 0.1 + leap * 2.4 + Math.sin(now / 260) * 0.08, -2.6)
      g.scale.setScalar(5.2 * (0.55 + 0.45 * spirit))
      g.rotation.y = side * 0.45
      m.ghost.uniforms.uPower.value = spirit * 0.85
      m.ghost.uniforms.uTime.value = now / 1000
      m.ghost.uniforms.uColour.value.set(petColour)
    }
    const great = r.great.current
    if (great) {
      const wait = ko && !ghosts[by] ? spirit : 0
      const form = ko ? out(span(t, KO.leap + 60, KO.leap + 420)) : 0
      const fall = ko ? span(t, KO.dive, KO.impact) : 0
      const gone = ko ? span(t, KO.impact + KO.freeze + 350, KO.impact + 1250) : 0
      great.visible = form > 0 ? gone < 1 : wait > 0
      ;(great.children as Mesh[]).slice(0, 2).forEach((c) => (c.geometry = geo.greats[style]))
      if (form > 0) {
        const k = fall ** 2.4
        great.position.set((0.7 + (HOME - 0.4) * k) * side, 4.3 * (1 - k) - 0.7 * k, -0.4 * (1 - k))
        great.rotation.set(0, 0, (0.95 * (1 - k) + 0.40 * k) * -side)
        great.scale.setScalar(1.15 * form)
      } else {
        great.position.set((-HOME + 1.2) * side, 0.5, -1.8)
        great.rotation.set(0, 0, 0)
        great.scale.setScalar(0.9 * wait)
      }
      const power = (form > 0 ? 0.45 + 0.3 * form : 0.5 * wait) * (1 - gone)
      m.great.opacity = power * 1.25
      m.greatCore.opacity = power * 1.2
      m.greatHalo.opacity = power * 0.9
      great.rotation.y = style === 'magic' ? now / 200 : 0
    }

    // A flying shot (bow, magic, ink), or the streak behind a dash.
    const shot = r.shot.current
    if (shot) {
      const k = hit && !isMelee(style) ? span(s, HIT.impact - 260, HIT.impact) : 0
      shot.visible = k > 0 && k < 1
      shot.position.set((-HOME + 0.9 + (2 * HOME - 1.1) * k) * side, 1.15 + (style === 'ink' ? Math.sin(k * 9) * 0.22 : 0), 0.1)
      const arrow = style === 'bow'
      shot.scale.set(arrow ? 6.5 : 3.6, arrow ? 0.7 : 3.6, arrow ? 0.7 : 3.6)
      shot.rotation.set(arrow ? 0 : now / 60, 0, 0)
      m.shot.opacity = 1
      m.shotHalo.opacity = 0.9
      m.shotCore.opacity = 1
    }
    const trail = r.trail.current
    if (trail) {
      const dash = hit ? (isMelee(style) ? span(s, HIT.dash, HIT.dash + 160) * (1 - span(s, HIT.impact - 40, HIT.impact + 180)) : span(s, HIT.impact - 230, HIT.impact - 60) * (1 - span(s, HIT.impact, HIT.impact + 180))) : 0
      const dive = ko ? span(t, KO.dive, KO.dive + 120) * (1 - span(t, KO.impact, KO.impact + 200)) : 0
      trail.visible = dash + dive > 0
      if (dive > 0) {
        trail.position.set((HOME - 1.4) * side, 2.6, -0.1)
        trail.scale.set(2.2, 7.5, 1)
        trail.rotation.set(0, 0, 0.42 * -side)
      } else {
        const head = isMelee(style) ? hero.x : shot?.position.x ?? 0
        trail.position.set(head - 1.35 * side, 1.05, -0.05)
        trail.scale.set(4.2, isMelee(style) ? 2.0 : 0.9, 1)
        trail.rotation.set(0, 0, 0)
      }
      m.trail.opacity = 0.75 * (dash + dive)
    }

    // The swing of a blade: two crossing arcs.
    const arc = r.arc.current
    if (arc) {
      const at = hit ? HIT.impact : KO.impact
      const time = hit ? s : t
      const k = (hit && isMelee(style)) || ko ? span(time, at - 110, at + 60) : 0
      const fade = 1 - span(time, at + 60, at + (ko ? 420 : 300))
      arc.visible = k > 0 && fade > 0
      arc.position.set((HOME - 0.35) * side, 1.15, 0.25)
      arc.scale.setScalar((ko ? 6.4 : 3.5) * (0.8 + 0.3 * out(k)))
      arc.rotation.y = side > 0 ? 0 : Math.PI
      arc.children[0].rotation.set(0.45, -0.25, 2.4 - out(k) * 2.9)
      arc.children[1].rotation.set(0.45, -0.25, 2.3 - out(k) * 2.9)
      m.arc.opacity = fade
      m.arc2.opacity = 0.9 * fade
    }

    // The blow: a flash, shock rings, sparks; for the last one a pillar of light, broken floor and cracks.
    const landed = hit ? HIT.impact : KO.impact
    const age = hit || ko ? (t - landed) / 1000 : -1
    const slowAge = hit || ko ? (s - landed) / 1000 : -1
    const big = ko ? 1 : 0
    const petAge = hit ? (s - HIT.pet) / 1000 : -1
    const halo = r.halo.current
    if (halo) {
      const k = age >= 0 ? 1 - Math.min(1, age / (0.4 + big * 0.7)) : 0
      halo.visible = k > 0
      halo.position.set(foe.x, 1.1, -0.4)
      halo.scale.setScalar((3.6 + big * 7) * (1.2 - k * 0.4))
      face(halo)
      m.halo.opacity = k * 0.7
    }
    const burst = r.burst.current
    if (burst) {
      const long = 0.26 + big * 0.3
      const main = age >= 0 && age < long
      const second = petAge >= 0 && petAge < 0.24 && Boolean(pet)
      const k = main ? age / long : second ? petAge / 0.24 : 1
      if (!main) m.burst.color.set(petColour)
      burst.visible = main || second
      burst.position.set((main ? (hit ? HOME : HOME + 0.3) : HOME + 0.1) * side, main ? 1.15 + big * 0.3 : 1.5, 0.75)
      face(burst)
      burst.rotateZ(Math.floor(k * 3) * 0.5)
      burst.scale.setScalar((main ? 3.0 + big * 3.6 : 1.9) * (0.55 + 0.45 * out(k * 2.2)))
      m.burst.opacity = 1 - k ** 3
      m.burst2.opacity = 1 - k ** 2
    }
    // The fighter gathering power, and the blow, light up everything near them.
    const lamp = r.light.current
    if (lamp) {
      const flash = age >= 0 ? Math.max(0, 1 - age / (0.5 + big * 0.6)) : 0
      const lit = ko ? Math.max(0.5 * span(t, 0, 200), 1.0 * span(t, KO.charge, KO.charge + 700)) * (1 - span(t, KO.slowTo, KO.land)) : 0
      lamp.color.set(ko && age < 0 && t < KO.charge ? '#fff0dd' : colour)
      lamp.intensity = flash > 0 ? flash * (26 + big * 60) : lit * (t < KO.charge ? 16 : 34)
      lamp.position.set(flash > 0 ? foe.x : hero.x + 1.3 * side, (flash > 0 ? 1.4 : hero.y + 1.7), 1.6)
    }
    r.rings.current?.children.forEach((c, i) => {
      const from = i < 3 ? i * 0.11 : 0
      const k = i === 3 && hit ? (petAge >= 0 && pet ? Math.min(1, petAge / 0.45) : 0) : age >= 0 ? Math.max(0, Math.min(1, (age - from) / (0.55 + big * 0.7))) : 0
      c.visible = k > 0 && k < 1
      const flat = i !== 1
      c.position.set(ko ? (HOME + 0.3) * side : foe.x, flat ? 0.06 + i * 0.01 : 1.1, 0.1)
      if (flat) c.rotation.set(-Math.PI / 2, 0, 0)
      else face(c as Mesh)
      c.scale.setScalar(2 * (0.3 + out(k) * ((i === 3 ? 1.5 : 2.2 + i * 0.5) + big * (3.2 + i))))
      m.rings[i].opacity = 0.85 * (1 - k)
    })
    m.rings[3].color.set(petColour)
    // A skin's own strike: ice and fire burst out of the floor; lightning, stars and swords come down from the sky.
    const strikeAge = ko ? age : petAge
    const strikeEnd = ko ? 2.0 : 0.85
    r.strikes.current?.children.forEach((g, i) => {
      g.visible = Boolean(skin) && (i === 0) === (by === 'me') && (hit || ko) && strikeAge > -0.16 && strikeAge < strikeEnd
      if (!g.visible) return
      g.position.set((HOME + 0.35) * side, 0, 0.1)
      g.children.forEach((c, n) => {
        const a = n * 2.4
        const far = n ? (0.55 + 0.35 * rnd(n)) * (ko ? 1.7 : 1) : 0
        const come = out((strikeAge + 0.16 - n * 0.03) / 0.17)
        const size = (ko ? 1.9 : 1.15) * (n ? 0.55 + 0.45 * rnd(n, 1) : 1.15) * (1 - span(strikeAge, strikeEnd - 0.3, strikeEnd))
        c.position.set(Math.cos(a) * far, skin?.strike === 'rise' ? -1.15 * size * (1 - come) : 6 * (1 - come), Math.sin(a) * far * 0.75)
        c.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35 * (n ? 1 : 0))
        c.scale.setScalar(Math.max(0.001, size * (skin?.strike === 'rise' ? 0.4 + 0.6 * come : 1)))
      })
    })
    const sparks = r.sparks.current
    if (sparks) {
      const life = 0.75 + big * 0.7
      const second = petAge >= 0 && petAge < 0.6 && Boolean(pet)
      const a = second ? petAge : slowAge
      sparks.visible = a >= 0 && a < life
      if (sparks.visible)
        for (let i = 0; i < SPARKS; i++) {
          const ang = rnd(i) * 6.28
          const speed = (2.2 + rnd(i, 1) * 4.2) * (1 + big * 0.9)
          const lift = 1.6 + rnd(i, 2) * 3.4 * (1 + big * 0.8)
          o.position.set(foe.x + Math.cos(ang) * speed * a + side * a * 1.4, Math.max(0.03, 1.1 + lift * a - 6.5 * a * a), Math.sin(ang) * speed * a * 0.8)
          o.quaternion.copy(camera.quaternion)
          o.rotateZ(a * 5 + i)
          o.scale.setScalar((0.34 + big * 0.22) * (0.6 + rnd(i, 3)) * Math.max(0, 1 - a / life))
          o.updateMatrix()
          sparks.setMatrixAt(i, o.matrix)
          sparks.setColorAt(i, tint.set(i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? (second ? petColour : colour) : '#ffd34d'))
        }
      sparks.instanceMatrix.needsUpdate = true
      if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true
      m.spark.opacity = 1
    }
    const beam = r.beam.current
    if (beam) {
      const k = ko && age >= 0 ? Math.min(1, age / 1.5) : 0
      beam.visible = k > 0 && k < 1
      beam.position.set((HOME + 0.3) * side, 0, 0)
      const w = (1.9 - out(k) * 1.3) * (1 + Math.sin(now / 35) * 0.05)
      beam.scale.set(w, 1, w)
      beam.rotation.y = now / 400
      m.beam.opacity = 0.75 * (1 - k)
      m.beamCore.opacity = 0.75 * (1 - k)
    }
    const chunks = r.chunks.current
    if (chunks) {
      chunks.visible = ko && slowAge >= 0
      if (chunks.visible)
        for (let i = 0; i < CHUNKS; i++) {
          const ang = (i / CHUNKS) * 6.28 + rnd(i)
          const sp = 1.6 + rnd(i, 1) * 3.2
          const lift = 4.2 + rnd(i, 2) * 4
          const land = lift / 9
          const a = Math.min(slowAge, land)
          o.position.set((HOME + 0.3) * side + Math.cos(ang) * (0.5 + sp * a), Math.max(0.08, 0.1 + lift * a - 9 * a * a), Math.sin(ang) * (0.5 + sp * a))
          o.rotation.set(a * 8 * rnd(i, 4) + i, a * 6, i)
          o.scale.setScalar(0.7 + rnd(i, 5) * 1.3)
          o.updateMatrix()
          chunks.setMatrixAt(i, o.matrix)
        }
      chunks.instanceMatrix.needsUpdate = true
    }
    const crack = r.crack.current
    if (crack) {
      const k = ko && age >= 0 ? out(age / 0.18) : 0
      crack.visible = k > 0
      crack.position.set((HOME + 0.3) * side, 0.015, 0)
      crack.scale.setScalar(3.6 * k)
      m.crack.opacity = 0.9 * k
    }
    // Little stars circle a fighter who has been knocked down: dizzy, not hurt.
    const stars = r.stars.current
    if (stars) {
      const k = ko ? span(s, KO.impact + 560, KO.impact + 800) : 0
      stars.visible = k > 0
      stars.position.set(foe.x + 1.15 * side, 0.75, 0.1)
      stars.rotation.y = now / 420
      stars.scale.setScalar(k)
      m.star.opacity = k
    }
    const papers = r.papers.current
    if (papers) {
      const a = ko ? (t - KO.slowTo) / 1000 : cut?.kind === 'end' && cut.by ? t / 1000 : -1
      papers.visible = a > 0 && !low
      if (papers.visible)
        for (let i = 0; i < PAPERS; i++) {
          const y = 7.5 + rnd(i, 1) * 5 - ((a * (0.9 + rnd(i, 2) * 0.8)) % 10)
          o.position.set((rnd(i, 3) - 0.5) * 13 + Math.sin(a * 1.5 + i) * 0.35, y > 0.02 ? y : 0.02, (rnd(i, 4) - 0.6) * 7)
          o.rotation.set(a * 3 * rnd(i, 5) + i, a * 2.5 + i, a * rnd(i, 6) * 4)
          o.scale.setScalar(y > 0.02 ? 1.15 : 1)
          o.updateMatrix()
          papers.setMatrixAt(i, o.matrix)
        }
      papers.instanceMatrix.needsUpdate = true
    }
  })

  // Moved every frame: without this the graphics chip stops for a third of a second when they first move.
  useLayoutEffect(() => {
    for (const { current: x } of [r.sparks, r.motes, r.chunks, r.papers]) {
      x?.instanceMatrix.setUsage(DynamicDrawUsage)
      x?.instanceColor?.setUsage(DynamicDrawUsage)
    }
  })
  // A colour per copy has to exist before the first draw.
  const colourSparks = (mesh: InstancedMesh | null) => {
    r.sparks.current = mesh
    mesh?.setColorAt(0, tint.set('#ffffff'))
  }
  const colourPapers = (mesh: InstancedMesh | null) => {
    r.papers.current = mesh
    if (mesh && !mesh.instanceColor) for (let i = 0; i < PAPERS; i++) mesh.setColorAt(i, tint.set(PAPER_COLOURS[i % PAPER_COLOURS.length]))
  }
  const many = (ref: RefObject<InstancedMesh | null>, shape: BufferGeometry, mat: Material, n: number) => <instancedMesh ref={ref} args={[shape, mat, n]} frustumCulled={false} visible={false} />
  return (
    <>
      <group ref={r.shades}>
        {m.shade.map((x, i) => <mesh key={i} geometry={geo.disc} material={x} rotation={[-Math.PI / 2, 0, 0]} />)}
      </group>
      <instancedMesh ref={colourSparks} args={[geo.flat, m.spark, SPARKS]} frustumCulled={false} visible={false} />
      {many(r.motes, geo.flat, m.mote, MOTES)}
      {many(r.chunks, arenaShape('chunk'), arenaMaterial(), CHUNKS)}
      <instancedMesh ref={colourPapers} args={[geo.paper, m.paper, PAPERS]} frustumCulled={false} visible={false} />
      <mesh ref={r.crack} geometry={geo.flat} material={m.crack} rotation={[-Math.PI / 2, 0, 0]} visible={false} />
      <mesh ref={r.seal} geometry={geo.flat} material={m.seal} visible={false} />
      <mesh ref={r.aura} geometry={geo.aura} material={m.aura} visible={false} />
      <group ref={r.ghost} visible={false}>
        <group>{ghosts.me && <primitive object={ghosts.me} />}</group>
        <group>{ghosts.them && <primitive object={ghosts.them} />}</group>
      </group>
      <group ref={r.strikes}>
        {strikes.map((g, i) => <primitive key={i} object={g} visible={false} />)}
      </group>
      <group ref={r.great} visible={false}>
        <mesh material={m.great} renderOrder={1} />
        <mesh material={m.greatCore} renderOrder={2} scale={[0.6, 0.94, 1.15]} position={[0, 0.12, 0]} />
        <mesh geometry={geo.flat} material={m.greatHalo} scale={[4.6, 8, 1]} position={[0, 2.4, -0.2]} />
      </group>
      <mesh ref={r.trail} geometry={geo.flat} material={m.trail} visible={false} />
      <group ref={r.shot} visible={false}>
        <mesh geometry={geo.gem} material={m.shot} />
        <mesh geometry={geo.gem} material={m.shotCore} scale={0.6} renderOrder={1} />
        <mesh geometry={geo.flat} material={m.shotHalo} scale={0.45} />
      </group>
      <group ref={r.arc} visible={false}>
        <mesh geometry={geo.flat} material={m.arc} />
        <mesh geometry={geo.flat} material={m.arc2} scale={0.93} position={[0, 0, 0.02]} />
      </group>
      <group ref={r.rings}>
        {m.rings.map((x, i) => <mesh key={i} geometry={geo.flat} material={x} visible={false} />)}
      </group>
      <mesh ref={r.halo} geometry={geo.flat} material={m.halo} visible={false} />
      <group ref={r.burst} visible={false}>
        <mesh geometry={geo.flat} material={m.burst} />
        <mesh geometry={geo.flat} material={m.burst2} scale={0.68} position={[0, 0, 0.01]} />
      </group>
      <pointLight ref={r.light} intensity={0} distance={11} />
      <group ref={r.beam} visible={false}>
        <mesh geometry={geo.pillar} material={m.beam} />
        <mesh geometry={geo.pillar} material={m.beamCore} scale={[0.55, 1, 0.55]} />
      </group>
      <group ref={r.stars} visible={false}>
        {[0, 1, 2, 3].map((i) => <mesh key={i} geometry={geo.flat} material={m.star} scale={0.3} position={[Math.sin(i * 1.57) * 0.55, Math.sin(i * 2.1) * 0.05, Math.cos(i * 1.57) * 0.55]} />)}
      </group>
    </>
  )
}
