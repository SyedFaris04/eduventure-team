// @vitest-environment node
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { ARENA } from '../arena/kit'
import { BOSS_IDS, MONSTER_KINDS } from '../monsters/buildMonster'
import { CODE_PROP_KINDS } from '../props/codeProps'
import { HERO_KIT } from '../hero/buildHero'
import { ZOO } from './creature'
import { join } from './kit'
import { WORLD } from './world'

describe('our sculpted models', () => {
  it('every mesh unpacks to clean numbers', () => {
    for (const [name, kit] of Object.entries({ hero: HERO_KIT, creature: ZOO, world: WORLD, arena: ARENA }))
      for (const id of kit.names()) {
        const m = kit.mesh(id)
        expect(m.index.length % 3, `${name} ${id}`).toBe(0)
        expect(m.index.reduce((a, b) => Math.max(a, b), 0), `${name} ${id} points`).toBeLessThan(m.count)
        expect(m.position.every(Number.isFinite), `${name} ${id}`).toBe(true)
        // Normals are close to one long, or the light would be wrong.
        const long = Array.from({ length: Math.min(50, m.count) }, (_, v) => Math.hypot(m.normal[v * 3], m.normal[v * 3 + 1], m.normal[v * 3 + 2]))
        for (const l of long) expect(l, `${name} ${id}`).toBeGreaterThan(0.85)
        if (m.weight) expect(m.weight.every((w) => w >= 0 && w <= 1), id).toBe(true)
      }
  })

  it('there is a model for every monster, boss and building on the maps', () => {
    for (const k of [...MONSTER_KINDS, ...BOSS_IDS]) expect(ZOO.has(`${k}/body`), k).toBe(true)
    for (const k of [...CODE_PROP_KINDS, 'tree_a', 'tree_b', 'tree_c', 'bush', 'bush_flowers', 'rock_a', 'rock_b', 'rock_c', 'house_a', 'house_b', 'well', 'fence', 'cliff', 'grass', 'chest', 'chest_lid']) expect(WORLD.has(k), k).toBe(true)
  })

  it('a chosen colour paints only the pieces that take one, and joining keeps every point', () => {
    const head = HERO_KIT.mesh('head')
    const top = HERO_KIT.mesh('top:scarf_red')
    const g = join([{ mesh: head, tint: '#5a3521' }, { mesh: top, tint: '#5a3521' }])
    expect(g.getAttribute('position').count).toBe(head.count + top.count)
    expect(g.index!.count).toBe(head.index.length + top.index.length)
    const light = join([{ mesh: head, tint: '#ffe0c4' }, { mesh: top, tint: '#ffe0c4' }])
    const [dark, pale] = [g, light].map((x) => x.getAttribute('color'))
    expect(dark.getX(0)).toBeLessThan(pale.getX(0)) // skin
    expect(dark.getX(head.count + top.count - 1)).toBeCloseTo(pale.getX(head.count + top.count - 1), 5) // the scarf keeps its red
  })

  it('stays small enough to download on a phone', () => {
    for (const [file, kb] of [['hero', 1000], ['creature', 800], ['world', 600], ['arena', 600]] as const) expect(gzipSync(readFileSync(new URL(`./${file}-kit.json`, import.meta.url))).length / 1024, file).toBeLessThan(kb)
  })
})
