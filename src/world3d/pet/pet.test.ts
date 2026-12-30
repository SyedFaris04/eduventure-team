import { describe, expect, it } from 'vitest'
import { Mesh, type Group } from 'three'
import { renderToString } from 'react-dom/server'
import { createElement } from 'react'
import { PET_SPECIES, type PetForm, type PetStage } from '../../features/pet/petRules'
import { snapshotKey } from '../snapshotKey'
import { buildPet, PET_SCALE } from './buildPet'
import { followStep } from './follow'
import { PetFollower } from './PetFollower'
import { CATALOGUE } from '../../features/shop/catalogue'
import { PET_SKINS } from './petSkins'
import { ZOO } from '../art/creature'

const meshes = (g: Group) => {
  const out: Mesh[] = []
  g.traverse((o) => o instanceof Mesh && out.push(o))
  return out
}
/** The painted colours of a pet: each shape's first few points. */
const colours = (g: Group) => new Set(meshes(g).filter((m) => m.name !== 'line').map((m) => [...(m.geometry.getAttribute('color')?.array ?? []).slice(0, 60)].map((v) => v.toFixed(2)).join()))
const has = (g: Group, name: string) => Boolean(g.getObjectByName(name))
const STAGES: PetStage[] = ['baby', 'young', 'adult']
const FORMS: (PetForm | null)[] = [null, 'science', 'maths', 'technology', 'language', 'seimbang']

describe('buildPet', () => {
  it('every pet hat and neck item in the catalogue adds its own model', () => {
    for (const item of CATALOGUE.filter((i) => i.slot === 'pet_hat' || i.slot === 'pet_neck')) {
      const [group, look] = item.slot === 'pet_hat' ? ['hat', { hat: item.id }] : ['neck', { neck: item.id }]
      expect(has(buildPet(PET_SPECIES[0], 'young', null, look as object), `${group}/${item.id}`), item.id).toBe(true)
    }
  })

  it('every skin in the shop has its coat, its armour and its strike, and fits every pet at every age', () => {
    const skins = CATALOGUE.filter((i) => i.slot === 'pet_skin').map((i) => i.id)
    expect(Object.keys(PET_SKINS).sort()).toEqual([...skins].sort())
    for (const skin of skins) {
      const { kit } = PET_SKINS[skin]
      expect(ZOO.has(`skin/${kit}/shot`), skin).toBe(true)
      for (const sp of PET_SPECIES)
        for (const st of STAGES) {
          const pet = buildPet(sp, st, null, { skin })
          for (const piece of ['head', 'neck', 'back', 'aura']) expect(has(pet, `skin/${kit}/${piece}`), `${skin} ${sp} ${st} ${piece}`).toBe(true)
          expect(meshes(pet).length, `${skin} ${sp} ${st}`).toBeLessThan(60)
        }
    }
  })

  it('builds every species, stage and form from a sensible number of meshes', () => {
    for (const sp of PET_SPECIES)
      for (const st of STAGES)
        for (const f of FORMS) {
          const n = meshes(buildPet(sp, st, f, {})).length
          expect(n, `${sp} ${st} ${f}`).toBeGreaterThan(4)
          expect(n, `${sp} ${st} ${f}`).toBeLessThan(60)
        }
  })
  it('gives each adult form its own colours', () => {
    const sets = (['science', 'maths', 'technology', 'language', 'seimbang'] as const).map((f) => [...colours(buildPet('naga', 'adult', f, {}))].sort().join())
    expect(new Set(sets).size).toBe(5)
  })
  it('older pets have more detail', () => {
    expect(meshes(buildPet('kancil', 'young', null, {})).length).toBeGreaterThan(meshes(buildPet('kancil', 'baby', null, {})).length)
    expect(PET_SCALE.baby).toBeLessThan(PET_SCALE.young)
    expect(PET_SCALE.young).toBeLessThan(PET_SCALE.adult)
  })
  it('a neck item takes the place of the red scarf, a hat the place of the crown, and a dye changes the coat', () => {
    expect(has(buildPet('beruang', 'baby', null, {}), 'scarf')).toBe(true)
    expect(has(buildPet('beruang', 'baby', null, { neck: 'pet_bell' }), 'scarf')).toBe(false)
    expect(has(buildPet('naga', 'adult', 'science', {}), 'naga/adult')).toBe(true)
    expect(has(buildPet('naga', 'adult', 'science', { hat: 'pet_songkok' }), 'naga/adult')).toBe(false)
    expect(has(buildPet('naga', 'adult', 'science', { hat: 'pet_shades' }), 'naga/adult')).toBe(true)
    expect([...colours(buildPet('beruang', 'baby', null, { dye: 'pet_dye_rose' }))]).not.toEqual([...colours(buildPet('beruang', 'baby', null, {}))])
  })
  it('the head and tail are parts of their own, and hats sit on the head', () => {
    for (const s of PET_SPECIES) {
      const pet = buildPet(s, 'young', null, { hat: 'pet_flower' })
      for (const part of ['body', 'head', 'tail']) expect(has(pet, part), `${s} ${part}`).toBe(true)
      expect((pet.getObjectByName('head') as Group).getObjectByName('hat/pet_flower')).toBeTruthy()
    }
  })
})

describe('pet pictures', () => {
  it('a new look is a new picture', () => {
    const base = { species: 'kancil', stage: 'baby', form: null, look: {} } as const
    const k = (pet: object) => snapshotKey({ kind: 'pet', pet: { ...base, ...pet } })
    expect(k({})).not.toBe(k({ look: { hat: 'pet_flower' } }))
    expect(k({ look: { neck: 'pet_bell' } })).not.toBe(k({ look: { dye: 'pet_bell' } }))
    expect(k({})).not.toBe(k({ stage: 'young' }))
    expect(k({ look: { skin: 'pet_skin_frost' } })).not.toBe(k({ look: { skin: 'pet_skin_royal' } }))
  })
})

describe('following the hero', () => {
  it('followStep snaps after a jump', () => {
    const p = followStep({ x: 0, y: 0 }, { x: 10, y: 0 }, 0, 1 / 60)
    expect(Math.hypot(p.x - 10, p.y)).toBeLessThan(1.2)
  })
  it('walks closer without standing on the hero', () => {
    const p = followStep({ x: 0, y: 0 }, { x: 1.5, y: 1.5 }, 0, 0.1)
    const before = Math.hypot(1.5, 1.5)
    const after = Math.hypot(p.x - 1.5, p.y - 1.5)
    expect(after).toBeLessThan(before)
    for (let i = 0; i < 300; i++) Object.assign(p, followStep(p, { x: 1.5, y: 1.5 }, 0, 1 / 30))
    expect(Math.hypot(p.x - 1.5, p.y - 1.5)).toBeGreaterThan(0.5)
  })
  it('PetFollower renders nothing without a pet', () => {
    expect(renderToString(createElement(PetFollower, { leader: {} as never, pet: null, reduced: false }))).toBe('')
  })
})
