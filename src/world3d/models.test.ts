// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MOVE } from './arena/cuts'
import { readGlbJson } from './glb'

const dir = new URL('../../public/assets/models/', import.meta.url)
const load = (name: string) => readGlbJson(new Uint8Array(readFileSync(new URL(name, dir))))

const RIG_CLIPS = ['Idle', 'Walking_A', 'Running_A', 'Cheer', 'Hit_A', 'Interact', '1H_Melee_Attack_Chop', 'Jump_Full_Short']
const JOINTS = ['hips', 'chest', 'head', 'upperarm.l', 'upperarm.r', 'lowerarm.l', 'lowerarm.r', 'hand.l', 'hand.r', 'handslot.l', 'handslot.r', 'upperleg.l', 'upperleg.r', 'lowerleg.l', 'lowerleg.r', 'foot.l', 'foot.r']

describe('3D models', () => {
  it('rig has the eight clips and no meshes', () => {
    const rig = load('rig.glb')
    expect(rig.animations!.map((a) => a.name).sort()).toEqual([...RIG_CLIPS].sort())
    expect(rig.meshes ?? []).toHaveLength(0)
    const names = rig.nodes.map((n) => n.name)
    for (const j of JOINTS) expect(names).toContain(j)
  })

  it('the arena has every move its fights use, on the same skeleton, and no meshes', () => {
    const fight = load('fight.glb')
    const clips = [...fight.animations!, ...load('rig.glb').animations!].map((a) => a.name)
    for (const move of Object.values(MOVE)) expect(clips, move).toContain(move)
    expect(fight.meshes ?? []).toHaveLength(0)
    const names = fight.nodes.map((n) => n.name)
    for (const j of JOINTS) expect(names).toContain(j)
  })

  it('only movements are downloaded: every visible shape is our own (art/)', () => {
    expect(readdirSync(dir)).toEqual(['fight.glb', 'rig.glb'])
  })
})
