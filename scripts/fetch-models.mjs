// Downloads the CC0 KayKit knight and keeps only its skeleton and movements: eight for everywhere (rig.glb), and the
// fighting moves that only the arena loads (fight.glb).
// Every visible shape in the game is our own (art/). Run with `npm run fetch:models`; the output is committed.
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { dedup, prune, resample } from '@gltf-transform/functions'

const RAW = 'https://raw.githubusercontent.com/KayKit-Game-Assets'
const CACHE = '.cache/kaykit'
const OUT = 'public/assets/models'
const ADV = 'KayKit-Character-Pack-Adventures-1.0/main/addons/kaykit_character_pack_adventures'

const RIG_CLIPS = ['Idle', 'Walking_A', 'Running_A', 'Cheer', 'Hit_A', 'Interact', '1H_Melee_Attack_Chop', 'Jump_Full_Short']
const FIGHT_CLIPS = [
  '2H_Melee_Idle', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', '2H_Melee_Attack_Spin', '2H_Melee_Attack_Chop',
  'Spellcast_Shoot', 'Spellcast_Raise', '2H_Ranged_Aiming', '2H_Ranged_Shoot', 'Throw',
  'Hit_B', 'Death_A', 'Dodge_Backward', 'Jump_Start', 'Jump_Idle', 'Jump_Land',
]

async function download(remote) {
  const local = join(CACHE, remote)
  try {
    return await readFile(local)
  } catch {
    const res = await fetch(`${RAW}/${remote}`)
    if (!res.ok) throw new Error(`${res.status} ${remote}`)
    const buf = Buffer.from(await res.arrayBuffer())
    await mkdir(dirname(local), { recursive: true })
    await writeFile(local, buf)
    return buf
  }
}

const io = new NodeIO()
await mkdir(OUT, { recursive: true })

// The Knight's skeleton and a few clips, without any of its meshes (our hero parts go on the bones).
await download(`${ADV}/Characters/gltf/Knight.glb`)
for (const [file, clips] of [['rig.glb', RIG_CLIPS], ['fight.glb', FIGHT_CLIPS]]) {
  const rig = await io.read(join(CACHE, ADV, 'Characters/gltf/Knight.glb'))
  for (const n of rig.getRoot().listNodes()) if (n.getMesh()) n.dispose()
  for (const m of rig.getRoot().listMeshes()) m.dispose()
  for (const a of rig.getRoot().listAnimations()) {
    if (clips.includes(a.getName())) continue
    // Disposing a clip leaves its keyframe data behind, so remove that explicitly.
    for (const s of a.listSamplers()) s.dispose() // prune() then drops keyframe data no kept clip shares
    for (const c of a.listChannels()) c.dispose()
    a.dispose()
  }
  await rig.transform(resample(), prune({ keepLeaves: true }), dedup(), prune({ keepLeaves: true }))
  await io.write(join(OUT, file), rig)
  console.log('wrote', join(OUT, file))
}
