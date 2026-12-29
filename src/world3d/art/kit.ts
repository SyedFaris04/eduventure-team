import { BufferAttribute, BufferGeometry, Color } from 'three'

// Our own sculpted models (made by the scripts in art/). A kit is one JSON file: a list of meshes, and their numbers
// packed column by column in one base64 string.

type Entry = { n: number; i: number; lo: number[]; hi: number[]; p: number; m: number; c?: number; u?: number; f: number; b?: number }
export type KitFile = { meshes: Record<string, Entry>; data: string }
/** One mesh, unpacked. `tint`: 1 where the piece takes a chosen colour (skin, hair, dye). `glow`: 1 where it shines. */
export type KitMesh = { count: number; position: Float32Array; normal: Float32Array; colour?: Float32Array; tint?: Uint8Array; glow?: Uint8Array; uv?: Float32Array; joints?: Uint8Array; weight?: Float32Array; index: Uint16Array }

/** Tinted pieces are stored at 0.7 brightness, so their highlights have room (art/hero.py). */
const TINT_ROOM = 0.7
const SHINE = [1, 0.8, 0.62]

export class Kit {
  private bytes?: Uint8Array
  private cache = new Map<string, KitMesh>()
  constructor(private file: KitFile) {}

  /** Undoes `steps` in art/sculpt.py: running sums of zigzag differences, low bytes first, then high bytes. */
  private columns(at: number, cols: number, n: number): Int32Array {
    const b = this.bytes!
    const out = new Int32Array(cols * n)
    for (let c = 0; c < cols; c++) {
      let sum = 0
      for (let v = 0; v < n; v++) {
        const i = c * n + v
        const z = b[at + i] | (b[at + cols * n + i] << 8)
        out[i] = sum += (z >>> 1) ^ -(z & 1)
      }
    }
    return out
  }

  has = (name: string) => name in this.file.meshes
  names = () => Object.keys(this.file.meshes)

  mesh(name: string): KitMesh {
    const hit = this.cache.get(name)
    if (hit) return hit
    const e = this.file.meshes[name]
    if (!e) throw new Error(`no model called ${name}`)
    this.bytes ??= Uint8Array.from(atob(this.file.data), (c) => c.charCodeAt(0))
    const { n } = e
    const q = this.columns(e.p, 3, n)
    const m = this.columns(e.m, 3, n)
    const out: KitMesh = { count: n, position: new Float32Array(n * 3), normal: new Float32Array(n * 3), index: Uint16Array.from(this.columns(e.f, 1, e.i)) }
    for (let v = 0; v < n; v++)
      for (let k = 0; k < 3; k++) {
        out.position[v * 3 + k] = e.lo[k] + (q[k * n + v] / 4095) * (e.hi[k] - e.lo[k])
        out.normal[v * 3 + k] = m[k * n + v] / 63
      }
    if (e.c !== undefined) {
      const c = this.columns(e.c, 4, n)
      const linear = new Color()
      out.colour = new Float32Array(n * 3)
      out.tint = new Uint8Array(n)
      out.glow = new Uint8Array(n)
      for (let v = 0; v < n; v++) {
        out.tint[v] = c[3 * n + v] & 1
        out.glow[v] = c[3 * n + v] >> 1
        // Painted colours are sRGB; tinted pieces hold plain brightness.
        if (out.tint[v]) linear.setRGB(c[v] / 255 / TINT_ROOM, c[n + v] / 255 / TINT_ROOM, c[2 * n + v] / 255 / TINT_ROOM)
        else linear.setRGB(c[v] / 255, c[n + v] / 255, c[2 * n + v] / 255, 'srgb')
        linear.toArray(out.colour, v * 3)
      }
    }
    if (e.u !== undefined) {
      const u = this.columns(e.u, 2, n)
      out.uv = new Float32Array(n * 2)
      for (let v = 0; v < n; v++) for (let k = 0; k < 2; k++) out.uv[v * 2 + k] = u[k * n + v] / 4095
    }
    if (e.b !== undefined) {
      const b = this.columns(e.b, 3, n)
      out.joints = new Uint8Array(n * 2)
      out.weight = new Float32Array(n)
      for (let v = 0; v < n; v++) {
        out.joints[v * 2] = b[v]
        out.joints[v * 2 + 1] = b[n + v]
        out.weight[v] = b[2 * n + v] / 63
      }
    }
    this.cache.set(name, out)
    return out
  }
}

export type Use = { mesh: KitMesh; tint?: string; move?: (p: Float32Array, m: KitMesh) => void }

/** Several kit meshes joined into one geometry with a colour per point (and joints, when every one of them has some). */
export function join(uses: Use[]): BufferGeometry {
  const n = uses.reduce((s, u) => s + u.mesh.count, 0)
  const position = new Float32Array(n * 3)
  const normal = new Float32Array(n * 3)
  const colour = new Float32Array(n * 3)
  const glow = new Float32Array(n)
  const skinned = uses.every((u) => u.mesh.joints)
  const joints = skinned ? new Uint16Array(n * 4) : null
  const weights = skinned ? new Float32Array(n * 4) : null
  const index: number[] = []
  const tint = new Color()
  let at = 0
  for (const { mesh: m, tint: c, move } of uses) {
    const p = move ? m.position.slice() : m.position
    move?.(p, m)
    position.set(p, at * 3)
    normal.set(m.normal, at * 3)
    tint.set(c ?? '#ffffff')
    for (let v = 0; v < m.count; v++) {
      const t = m.tint?.[v]
      for (let k = 0; k < 3; k++) {
        const c = m.colour?.[v * 3 + k] ?? 1
        // Above 1 is shine: a stronger version of the chosen colour with a little warm light, so dark hair gleams too.
        const own = k === 0 ? tint.r : k === 1 ? tint.g : tint.b
        colour[(at + v) * 3 + k] = !t ? c : c <= 1 ? c * own : own * (1 + (c - 1) * 2.6) + SHINE[k] * (c - 1) * 0.12
      }
      glow[at + v] = m.glow?.[v] ?? 0
      if (joints && weights) {
        joints[(at + v) * 4] = m.joints![v * 2]
        joints[(at + v) * 4 + 1] = m.joints![v * 2 + 1]
        weights[(at + v) * 4] = m.weight![v]
        weights[(at + v) * 4 + 1] = 1 - m.weight![v]
      }
    }
    for (const i of m.index) index.push(i + at)
    at += m.count
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position, 3))
  g.setAttribute('normal', new BufferAttribute(normal, 3))
  g.setAttribute('color', new BufferAttribute(colour, 3))
  g.setAttribute('glow', new BufferAttribute(glow, 1))
  if (joints && weights) {
    g.setAttribute('skinIndex', new BufferAttribute(joints, 4))
    g.setAttribute('skinWeight', new BufferAttribute(weights, 4))
  }
  g.setIndex(index)
  return g
}
