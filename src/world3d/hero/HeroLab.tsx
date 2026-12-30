import { Suspense, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { Mesh } from 'three'
import { APPEARANCE_OPTIONS, DEFAULT_APPEARANCE, PART_ORDER, shopValues, type Appearance, type AppearancePart } from '../../features/character/appearance'
import { buildCreature, ZOO } from '../art/creature'
import { StoryLight } from '../art/StoryLight'
import StoryScene from '../art/StoryScene'
import { buildWorld, WORLD } from '../art/world'
import { buildPet } from '../pet/buildPet'
import { PET_SKINS } from '../pet/petSkins'
import { HeroModel } from './HeroModel'
import { faceMaterial } from './materials'
import { Snapshot } from '../SnapshotImage'
import { BOSS_IDS, MONSTER_KINDS } from '../monsters/buildMonster'
import { CATALOGUE } from '../../features/shop/catalogue'
import { PET_SPECIES, type Pet } from '../../features/pet/petRules'

function KitSheet({ kind, only, turn, zoom, cols, step }: { kind: string; only?: string[]; turn: number; zoom: number; cols: number; step: number }) {
  const models = useMemo(() => {
    if (kind === 'pets') return PET_SPECIES.flatMap((s) => [buildPet(s, 'baby', null, {}), buildPet(s, 'young', null, { neck: 'pet_bell', hat: 'pet_shades' }), buildPet(s, 'adult', 'science', {}), buildPet(s, 'adult', 'maths', { hat: 'pet_songkok', dye: 'pet_dye_rose' })])
    if (kind === 'skins') return ((only ?? PET_SPECIES) as Pet['species'][]).flatMap((s) => Object.keys(PET_SKINS).map((skin) => buildPet(s, 'adult', 'seimbang', { skin })))
    const names = only ?? (kind === 'world' ? WORLD.names() : [...new Set(ZOO.names().filter((n) => !/^(hat|neck|skin)/.test(n)).map((n) => n.split('/')[0]))])
    return names.map((n) => {
      if (kind === 'world') return buildWorld(n, { line: q('line') })
      // pet-young (a stage of the mouse-deer) or slime-happy (a mascot with another expression)
      const [who, how] = n.split('-')
      if (who === 'pet') return how === 'egg' ? buildCreature('egg') : buildPet('kancil', how as Pet['stage'], how === 'adult' ? 'science' : null, {})
      if (PET_SPECIES.some((s) => s === who)) return buildPet(who as Pet['species'], 'young', null, {})
      const g = buildCreature(who)
      if (how) {
        const face = { happy: ['happy', 'smile'], celebrating: ['happy', 'grin'], thinking: ['sparkle', 'surprised'] }[how] ?? ['sparkle', 'smile']
        g.traverse((o) => {
          if (o instanceof Mesh && o.name === 'eyes') o.material = faceMaterial(`eyes:${face[0]}`)
          if (o instanceof Mesh && o.name === 'mouth') o.material = faceMaterial(`mouth:${face[1]}`)
        })
      }
      return g
    })
  }, [kind, only])
  const rows = Math.ceil(models.length / cols)
  return (
    <main style={{ position: 'fixed', inset: 0, background: q('clear') ? 'transparent' : '#cfe9f7' }}>
      <Canvas orthographic camera={{ position: [0, 3.2, 10], zoom }} shadows flat>
        <StoryLight />
        {models.map((m, i) => (
          <primitive key={i} object={m} position={[((i % cols) - (cols - 1) / 2) * step, ((rows - 1) / 2 - Math.floor(i / cols)) * step - 0.5, 0]} rotation={[0, turn, 0]} />
        ))}
      </Canvas>
    </main>
  )
}
const q = (k: string) => new URLSearchParams(location.search).has(k)

/** Development-only contact sheet (/dev/hero?part=top&turn=0.6&only=jeans,…&wear=backpack:none,…&y=-1.2): every value of one part side by side, for checking the 3D parts by eye. */
export default function HeroLab() {
  const q = new URLSearchParams(location.search)
  if (q.get('snap'))
    return (
      <main style={{ display: 'flex', flexWrap: 'wrap', gap: 12, padding: 12, background: '#cfe9f7', minHeight: '100vh' }}>
        <Snapshot subject={{ kind: 'hero', appearance: DEFAULT_APPEARANCE }} px={160} alt="hero" className="w-[160px]" />
        {MONSTER_KINDS.map((m) => (
          <Snapshot key={m} subject={{ kind: 'monster', monster: m }} px={160} alt={m} className="w-[160px] bg-white/40" />
        ))}
        {BOSS_IDS.map((b) => (
          <Snapshot key={b} subject={{ kind: 'boss', boss: b }} px={160} alt={b} className="w-[160px] bg-white/40" />
        ))}
      </main>
    )
  // ?pets: every pet hat and neck item on a young pet.
  if (q.has('pets'))
    return (
      <main style={{ display: 'flex', flexWrap: 'wrap', gap: 12, padding: 12, background: '#cfe9f7', minHeight: '100vh' }}>
        {CATALOGUE.filter((i) => i.slot === 'pet_hat' || i.slot === 'pet_neck').map((i) => {
          const pet = { species: PET_SPECIES[0], name: i.id, stage: 'young', form: null, points: 0, branches: {}, look: i.slot === 'pet_hat' ? { hat: i.id } : { neck: i.id } } as unknown as Pet
          return <Snapshot key={i.id} subject={{ kind: 'pet', pet }} px={140} alt={i.id} className="w-[140px] bg-white/40" />
        })}
      </main>
    )
  // ?story, ?story=evening, &empty: the welcome scene, held still for pictures (scripts/story-stills.mjs).
  if (q.has('story'))
    return (
      <main style={{ position: 'fixed', inset: 0 }}>
        <StoryScene still={!q.has('live')} mood={q.get('story') === 'evening' ? 'evening' : 'day'} empty={q.has('empty')} shift={Number(q.get('shift') ?? 0)} />
      </main>
    )
  // ?kit=skins&only=kancil: a pet in every skin. ?kit=creature or ?kit=world: every sculpted model on its own spot (&only=tree_a,bush for a few, &turn, &zoom, &cols).
  if (q.has('kit')) return <KitSheet kind={q.get('kit')!} only={q.get('only')?.split(',')} turn={Number(q.get('turn') ?? 0.5)} zoom={Number(q.get('zoom') ?? 90)} cols={Number(q.get('cols') ?? 8)} step={Number(q.get('step') ?? 1.5)} />
  const part = (PART_ORDER.includes(q.get('part') as AppearancePart) ? q.get('part') : 'top') as AppearancePart
  const turn = Number(q.get('turn') ?? 0.5)
  const zoom = Number(q.get('zoom') ?? 60)
  const all = [...APPEARANCE_OPTIONS[part], ...shopValues(part)] as string[]
  const values = q.get('only') ? all.filter((v) => q.get('only')!.split(',').includes(v)) : all
  const cols = Math.min(6, values.length)
  const wear = Object.fromEntries((q.get('wear') ?? '').split(',').filter(Boolean).map((x) => x.split(':')))
  return (
    <main style={{ position: 'fixed', inset: 0, background: '#cfe9f7' }}>
      <p style={{ position: 'absolute', top: 8, left: 8, zIndex: 1, font: '14px sans-serif' }}>{part}: {values.join(', ')}</p>
      <Canvas orthographic camera={{ position: [0, 1.4, 10], zoom }} shadows flat>
        <StoryLight />
        <Suspense fallback={null}>
          {values.map((v, i) => (
            <HeroModel
              key={v}
              appearance={{ ...DEFAULT_APPEARANCE, ...wear, [part]: v } as Appearance}
              position={values.length === 1 ? [0, -1.15, 0] : [((i % cols) - (cols - 1) / 2) * 2.2, (Math.ceil(values.length / cols) - 1) * 1.4 - Math.floor(i / cols) * 2.8 + Number(q.get('y') ?? 0.2), 0]}
              rotation={[0, turn, 0]}
              reducedMotion
            />
          ))}
        </Suspense>
      </Canvas>
    </main>
  )
}
