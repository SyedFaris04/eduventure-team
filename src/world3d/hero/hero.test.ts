import { describe, expect, it, vi } from 'vitest'
import { Bone, Group, Mesh, PropertyBinding, SkinnedMesh } from 'three'
import { APPEARANCE_OPTIONS, DEFAULT_APPEARANCE, PART_ORDER, shopValues, type Appearance } from '../../features/character/appearance'
import { buildHero, HERO_KIT, heroMaterial, heroUses, JOINTS } from './buildHero'

function fakeRig(skip?: string) {
  const rig = new Group()
  for (const name of JOINTS) {
    if (name === skip) continue
    const b = new Bone()
    b.name = PropertyBinding.sanitizeNodeName(name) // as GLTFLoader names them
    b.position.set(0, 0.1, 0)
    rig.add(b)
  }
  return rig
}
const all = (o: Group) => {
  const out: Mesh[] = []
  o.traverse((m) => m instanceof Mesh && out.push(m))
  return out
}
const names = (a: Appearance) => heroUses(a).map((u) => u.name)

describe('heroUses', () => {
  it('every free option and every shop item for the hero has its own model (or its own face, tint or build)', () => {
    for (const part of ['hairStyle', 'top', 'bottom', 'shoes', 'accessory', 'weapon', 'backpack'] as const)
      for (const value of [...APPEARANCE_OPTIONS[part], ...shopValues(part)]) {
        const model = `${part}:${value}`
        expect(HERO_KIT.has(model), model).toBe(value !== 'none')
        if (value !== 'none') expect(names({ ...DEFAULT_APPEARANCE, [part]: value } as Appearance)).toContain(model)
      }
    expect(PART_ORDER).toHaveLength(12) // a new slot needs a model table here
  })

  it('skin colour reaches the head, hands, arms and legs, and hair takes the hair colour', () => {
    const uses = heroUses({ ...DEFAULT_APPEARANCE, skin: '#5a3521', hairColour: '#e88fb4' })
    for (const n of ['head', 'hands', 'arms', 'legs']) expect(uses.find((u) => u.name === n)?.tint, n).toBe('#5a3521')
    const hair = uses.find((u) => u.name.startsWith('hairStyle:'))!
    expect(hair.tint).toBe('#e88fb4')
    expect(hair.mesh.tint!.some((t) => t === 1)).toBe(true)
  })

  it('a hat presses the hair down; a flower does not', () => {
    const top = (accessory: Appearance['accessory']) => {
      const u = heroUses({ ...DEFAULT_APPEARANCE, hairStyle: 'spiky', accessory }).find((x) => x.name === 'hairStyle:spiky')!
      const p = u.mesh.position.slice()
      u.move?.(p, u.mesh)
      return Math.max(...p.filter((_, i) => i % 3 === 1))
    }
    expect(top('grad_cap')).toBeLessThan(2.2)
    expect(top('flower')).toBeGreaterThan(2.35)
  })

  it('hair stays inside a brim, and long sleeves hide thinner arms', () => {
    const moved = (look: Partial<Appearance>, name: string) => {
      const u = heroUses({ ...DEFAULT_APPEARANCE, ...look }).find((x) => x.name === name)!
      const p = u.mesh.position.slice()
      u.move?.(p, u.mesh)
      return Array.from({ length: u.mesh.count }, (_, v) => [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]])
    }
    const widest = (accessory: Appearance['accessory']) =>
      Math.max(...moved({ hairStyle: 'afro', accessory }, 'hairStyle:afro').filter((v) => v[1] > 2).map(([x, , z]) => Math.hypot(x, z + 0.05)))
    expect(widest('cap_blue')).toBeLessThanOrEqual(0.501)
    expect(widest('none')).toBeGreaterThan(0.501)
    const arm = (top: Appearance['top']) => Math.max(...moved({ top }, 'arms').filter((v) => Math.abs(v[0]) < 0.6).map((v) => Math.abs(v[2])))
    expect(arm('baju_melayu')).toBeLessThan(arm('tunic_green') * 0.6)
  })

  it('hostile appearance is sanitised', () => {
    expect(names({ ...DEFAULT_APPEARANCE, top: '<script>' } as never)).toEqual(names(DEFAULT_APPEARANCE))
  })
})

describe('buildHero', () => {
  it('is one bending body with its ink line, and a painted face on the head', () => {
    const rig = fakeRig()
    buildHero(DEFAULT_APPEARANCE, rig)
    const skinned = all(rig).filter((m) => m instanceof SkinnedMesh)
    expect(skinned.map((m) => m.name)).toEqual(['body', 'line'])
    expect(skinned[0].material).toBe(heroMaterial())
    const joints = skinned[0].geometry.getAttribute('skinIndex')
    expect(Math.max(...(joints.array as Uint16Array))).toBeLessThan(JOINTS.length)
    const head = rig.getObjectByName('head')!
    expect(head.children.map((c) => c.name)).toEqual(['eyes', 'mouth'])
  })

  it('a missing bone throws a clear error', () => {
    expect(() => buildHero(DEFAULT_APPEARANCE, fakeRig('head'))).toThrow('rig is missing bone head')
  })

  it('two heroes with one look share the same shape, and taking one off leaves the other whole', () => {
    const [r1, r2] = [fakeRig(), fakeRig()]
    const a = buildHero(DEFAULT_APPEARANCE, r1)
    buildHero({ ...DEFAULT_APPEARANCE, eyes: 'happy' }, r2) // another face is still the same outfit
    const [ma, mb] = [all(r1)[0], all(r2)[0]]
    expect(ma.geometry).toBe(mb.geometry)
    const gone = vi.spyOn(ma.geometry, 'dispose')
    a.dispose()
    expect(gone).not.toHaveBeenCalled()
    expect(all(r1)).toHaveLength(0)
    expect(all(r2).length).toBeGreaterThan(3)
  })

  it('blinks: the eyes shut and open again (eyes that are already closed stay as they are)', () => {
    const rig = fakeRig()
    const h = buildHero(DEFAULT_APPEARANCE, rig)
    const eyes = rig.getObjectByName('eyes') as Mesh
    const open = eyes.material
    h.blink(true)
    expect(eyes.material).not.toBe(open)
    h.blink(false)
    expect(eyes.material).toBe(open)
    const r2 = fakeRig()
    const sleepy = buildHero({ ...DEFAULT_APPEARANCE, eyes: 'sleepy' }, r2)
    const before = (r2.getObjectByName('eyes') as Mesh).material
    sleepy.blink(true)
    expect((r2.getObjectByName('eyes') as Mesh).material).toBe(before)
  })
})
