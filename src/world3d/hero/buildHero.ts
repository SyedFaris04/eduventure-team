import { BufferAttribute, CanvasTexture, Matrix4, Mesh, MeshBasicMaterial, PropertyBinding, Skeleton, SkinnedMesh, SRGBColorSpace, type Bone, type BufferGeometry, type Object3D } from 'three'
import { sanitizeAppearance, type Appearance } from '../../features/character/appearance'
import heroKit from '../art/hero-kit.json'
import { join, Kit, type KitFile, type KitMesh, type Use } from '../art/kit'
import { outline, toon } from '../art/toon'
import { drawHeroFace } from './faceTexture'

/** Our own hero models (art/hero.py), and the joints they bend with. */
export const HERO_KIT = new Kit(heroKit as unknown as KitFile)
export const JOINTS = heroKit.bones
export const REST = heroKit.rest.map((m) => new Matrix4().fromArray(m))

const BODY_WIDTH: Record<string, number> = { a: 1, b: 1.12, c: 0.9 }
const TRUNK = 3 // hips, spine and chest come first in the joint list
const HATS = new Set(['grad_cap', 'wizard_hat', 'woodcutter_hat', 'holiday_sunhat', 'lion_dance_hat', 'golden_crown', 'songkok', 'cap_blue'])

/** Tops and skirts with a long hem, and the height from which the legs under them are hidden. */
const LONG_ROBES: Record<string, number> = { robe_purple: 0.2, dress_pink: 0.34, baju_kurung: 0.34 }
const LONG_SKIRTS: Record<string, number> = { kain_batik: 0.2 }

/** Tops whose sleeves cover the whole arm. */
const LONG_SLEEVES = new Set(['hoodie_orange', 'robe_purple', 'scholar_coat', 'knight_tabard', 'songket_top', 'star_cloak', 'baju_melayu', 'baju_kurung', 'cyber_jacket', 'varsity_jacket'])
const ARM_Y = 1.107

/** Which models an appearance is made of. Slots the look leaves empty ("none") have no model. */
export function heroUses(input: Appearance): (Use & { name: string })[] {
  const a = sanitizeAppearance(input)
  const w = BODY_WIDTH[a.body] ?? 1
  // A broader or slimmer body only widens the trunk, so arms and legs keep their joints.
  const widen = (p: Float32Array, m: KitMesh) => {
    for (let v = 0; v < m.count; v++) if (m.joints![v * 2] < TRUNK && m.joints![v * 2 + 1] < TRUNK) p[v * 3] *= w
  }
  // Hair lies flat under a hat, and stays inside its brim.
  const flatten = (p: Float32Array, m: KitMesh) => {
    for (let v = 0; v < m.count; v++) {
      const y = p[v * 3 + 1]
      if (y > 2.1) p[v * 3 + 1] = 2.1 + (y - 2.1) * 0.12
      const out = Math.hypot(p[v * 3], p[v * 3 + 2] + 0.05)
      if (y > 2 && out > 0.5) {
        p[v * 3] *= 0.5 / out
        p[v * 3 + 2] = (p[v * 3 + 2] + 0.05) * (0.5 / out) - 0.05
      }
    }
  }
  // Under a long robe the legs are only sticks, so bent knees never poke through the cloth.
  const robe = LONG_ROBES[a.top]
  const from = robe ?? LONG_SKIRTS[a.bottom]
  const slim = (p: Float32Array, m: KitMesh) => {
    for (let v = 0; v < m.count; v++) {
      const k = 1 - 0.6 * Math.min(1, Math.max(0, (p[v * 3 + 1] - from) / 0.08))
      const leg = p[v * 3] < 0 ? -0.13 : 0.13
      p[v * 3] = leg + (p[v * 3] - leg) * k
      p[v * 3 + 2] *= k
    }
  }
  // Under long sleeves the arms are thinner, so a bent elbow never pokes through the cloth.
  const thin = (p: Float32Array, m: KitMesh) => {
    for (let v = 0; v < m.count; v++) {
      const k = 0.55 + 0.45 * Math.min(1, Math.max(0, (Math.abs(p[v * 3]) - 0.6) / 0.08))
      p[v * 3 + 1] = ARM_Y + (p[v * 3 + 1] - ARM_Y) * k
      p[v * 3 + 2] *= k
    }
  }
  const use = (name: string, tint?: string, move?: Use['move']) => (HERO_KIT.has(name) ? [{ name, mesh: HERO_KIT.mesh(name), tint, move }] : [])
  return [
    ...['head', 'hands'].flatMap((n) => use(n, a.skin)),
    ...use('arms', a.skin, LONG_SLEEVES.has(a.top) ? thin : undefined),
    ...use('legs', a.skin, from ? slim : undefined),
    ...use(`top:${a.top}`, a.skin, widen),
    ...use(`bottom:${a.bottom}`, a.skin, robe && !LONG_SKIRTS[a.bottom] ? slim : widen),
    ...use(`shoes:${a.shoes}`, a.skin),
    ...use(`hairStyle:${a.hairStyle}`, a.hairColour, HATS.has(a.accessory) ? flatten : undefined),
    ...use(`accessory:${a.accessory}`),
    ...use(`backpack:${a.backpack}`, undefined, widen),
    ...use(`weapon:${a.weapon}`),
  ]
}

// Looks on screen share their mesh; the last few looks are kept, so the creator can flip between options at once.
const KEEP = 24
const looks = new Map<string, { geometry: BufferGeometry; users: number }>()
function lookFor(a: Appearance) {
  const key = JSON.stringify(sanitizeAppearance({ ...a, eyes: 'round', face: 'smile' }))
  let l = looks.get(key)
  if (l) looks.delete(key) // moves it to the newest end
  else l = { geometry: join(heroUses(a)), users: 0 }
  looks.set(key, l)
  for (const [k, old] of looks) {
    if (looks.size <= KEEP) break
    if (old.users > 0) continue
    old.geometry.dispose()
    looks.delete(k)
  }
  return l
}

let clay: ReturnType<typeof toon> | null = null
/** The one material every hero, villager and friend is drawn with. */
export const heroMaterial = () => (clay ??= toon({ vertexColors: true, glow: true }))

const faces = new Map<string, MeshBasicMaterial>()
/** Faces are painted once per style and shared; without a 2D canvas (tests) they stay blank. */
function faceMaterial(kind: 'eyes' | 'mouth', style: string): MeshBasicMaterial {
  const key = `${kind}:${style}`
  let m = faces.get(key)
  if (!m) {
    const canvas = drawHeroFace(kind, style)
    const map = canvas ? new CanvasTexture(canvas) : null
    if (map) {
      map.colorSpace = SRGBColorSpace
      map.anisotropy = 4
    }
    faces.set(key, (m = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: map ? 1 : 0, polygonOffset: true, polygonOffsetFactor: -1 })))
  }
  return m
}
let sheet: BufferGeometry | null = null
function faceSheet(): BufferGeometry {
  if (sheet) return sheet
  const m = HERO_KIT.mesh('face')
  sheet = join([{ mesh: m }])
  sheet.setAttribute('uv', new BufferAttribute(m.uv!, 2))
  sheet.applyMatrix4(REST[JOINTS.indexOf('head')]) // from body space into the head's own space
  return sheet
}

/**
 * Dresses a skeleton: the whole outfit as one bending mesh, the same mesh again as its ink line, and the painted face
 * on the head. `dispose()` takes them off; the shapes and materials are shared with other heroes.
 */
export function buildHero(appearance: Appearance, rig: Object3D) {
  const a = sanitizeAppearance(appearance)
  const bones = JOINTS.map((name) => {
    // three.js strips dots from node names when loading (hand.l → handl).
    const bone = rig.getObjectByName(PropertyBinding.sanitizeNodeName(name))
    if (!bone) throw new Error(`rig is missing bone ${name}`)
    return bone as Bone
  })
  const look = lookFor(a)
  look.users++
  const skeleton = new Skeleton(bones, REST.map((m) => m.clone()))
  const parts: Mesh[] = []
  for (const line of [false, true]) {
    const m = new SkinnedMesh(look.geometry, line ? outline() : heroMaterial())
    m.bind(skeleton, new Matrix4())
    m.castShadow = !line
    m.receiveShadow = false
    m.frustumCulled = false // its box is measured in the rest pose, which a jump or swing leaves
    m.name = line ? 'line' : 'body'
    rig.add(m)
    parts.push(m)
  }
  const head = bones[JOINTS.indexOf('head')]
  const open = faceMaterial('eyes', a.eyes)
  const [eyes] = (['eyes', 'mouth'] as const).map((kind) => {
    const m = new Mesh(faceSheet(), kind === 'eyes' ? open : faceMaterial('mouth', a.face))
    m.name = kind
    m.renderOrder = 1
    head.add(m)
    parts.push(m)
    return m
  })
  const blinks = a.eyes !== 'happy' && a.eyes !== 'sleepy'
  return {
    group: rig,
    /** Shuts the eyes for a blink. */
    blink(shut: boolean) {
      if (blinks) eyes.material = shut ? faceMaterial('eyes', 'blink') : open
    },
    dispose() {
      for (const m of parts) m.removeFromParent()
      if (parts.length) look.users--
      parts.length = 0
      skeleton.dispose()
    },
  }
}

export type HeroBuild = ReturnType<typeof buildHero>
