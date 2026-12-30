import { AnimationMixer, Box3, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Object3D, type AnimationClip } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { buildHero } from './hero/buildHero'
import { RIG_URL } from './hero/useRig'
import { buildMonster } from './monsters/buildMonster'
import { buildPet } from './pet/buildPet'
import type { AppearancePart } from '../features/character/appearance'
import { aspect, snapshotKey, type Subject } from './snapshotKey'
import { buildIslandItem } from './props/islandProps'

/**
 * Still pictures of the 3D hero and monsters for the HUD, Home, Shop, dialogue and battle panels.
 * One hidden renderer draws them one at a time; results are cached, so each look is drawn once per visit.
 */
let renderer: WebGLRenderer | null = null
let rig: Promise<{ scene: Object3D; clips: AnimationClip[] }> | null = null
const cache = new Map<string, Promise<string>>()
const MAX = 200
let queue: Promise<unknown> = Promise.resolve()

/** Where the camera looks for one part of the hero: x and y of the middle, how far away, and how far the hero turns. */
const CLOSE: Partial<Record<AppearancePart, { x?: number; y: number; d: number; turn?: number }>> = {
  hairStyle: { y: 1.68, d: 4.4 }, accessory: { y: 1.98, d: 4.1 }, eyes: { y: 1.72, d: 3 }, face: { y: 1.68, d: 3 },
  top: { y: 0.98, d: 3.7 }, bottom: { y: 0.5, d: 3 }, shoes: { y: 0.3, d: 1.9 },
  weapon: { x: -0.35, y: 0.9, d: 4, turn: -0.75 }, backpack: { y: 0.95, d: 4.6, turn: Math.PI - 0.2 },
}

const loadRig = () =>
  (rig ??= new GLTFLoader().loadAsync(RIG_URL).then((g) => ({ scene: g.scene, clips: g.animations })))

async function model(s: Subject): Promise<Object3D> {
  if (s.kind === 'pet') return buildPet(s.pet.species, s.pet.stage, s.pet.form, s.pet.look)
  if (s.kind === 'islandItem') return buildIslandItem(s.id)
  if (s.kind !== 'hero') return buildMonster(s.kind === 'boss' ? s.boss : s.monster)
  const { scene, clips } = await loadRig()
  const body = scene.clone(true)
  buildHero(s.appearance, body)
  // The rest pose is a T-pose: settle into the idle stance first.
  const mixer = new AnimationMixer(body)
  mixer.clipAction(clips.find((c) => c.name === 'Idle')!).play()
  mixer.update(0.6)
  return body
}

async function draw(s: Subject, px: number): Promise<string> {
  const w = px
  const h = Math.round(px * aspect(s))
  renderer ??= new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  renderer.setSize(w, h, false)
  const scene = new Scene()
  // The same light as StoryLight, so portraits match the world.
  scene.add(new HemisphereLight('#eaf2ff', '#c3aedb', 2))
  const sun = new DirectionalLight('#fff1da', 2.35)
  sun.position.set(-3, 6, 5)
  scene.add(sun)
  const subject = await model(s)
  scene.add(subject)
  const close = s.kind === 'hero' && s.focus ? CLOSE[s.focus] : undefined
  subject.rotation.y = close?.turn ?? 0
  // Three-quarter front view, framed per kind (hero ~2.3 tall, monsters ~1, the guardian ~2.2).
  // Island items run from a grass tuft to a villa, so they are framed by their own size.
  const fit = s.kind === 'islandItem' ? new Box3().setFromObject(subject).getSize(new Vector3()) : null
  const frame = close ?? (fit ? { y: fit.y / 2, d: Math.max(fit.x, fit.y, fit.z) * 2.4 + 0.6 }
    : s.kind === 'hero' ? { y: 1.24, d: 6.5 } : s.kind === 'boss' ? { y: 1.25, d: 7.2 } : { y: 0.52, d: 3.0 })
  const x = close?.x ?? 0
  const cam = new PerspectiveCamera(30, w / h, 0.1, 50)
  cam.position.set(x + frame.d * 0.36, frame.y + frame.d * 0.16, frame.d * 0.92)
  cam.lookAt(x, frame.y, 0)
  renderer.render(scene, cam)
  return renderer.domElement.toDataURL('image/png')
}

export function snapshot(s: Subject, px: number): Promise<string> {
  const key = `${snapshotKey(s)}@${px}`
  const hit = cache.get(key)
  if (hit) {
    cache.delete(key) // refresh its place in the LRU order
    cache.set(key, hit)
    return hit
  }
  const job = queue.then(() => draw(s, px))
  queue = job.catch(() => undefined)
  cache.set(key, job)
  job.catch(() => cache.delete(key))
  if (cache.size > MAX) cache.delete(cache.keys().next().value!)
  return job
}
