import { useMemo, useRef, useState } from 'react'
import { DEFAULT_APPEARANCE, type Appearance } from '../../features/character/appearance'
import ArenaScene from './ArenaScene'
import type { Cut } from './cuts'
import type { PetLooks } from './Fighter'

const hero = (look: Partial<Appearance>): Appearance => ({ ...DEFAULT_APPEARANCE, ...look })

/**
 * Development only (/dev/arena?cut=ko&by=me&at=3100&weapon=quill&pet=naga&robot): any cutscene, playing or held at a
 * moment, without a server.
 */
export default function ArenaLab() {
  const q = useMemo(() => new URLSearchParams(location.search), [])
  const kind = q.get('cut') as Cut['kind'] | null
  const freeze = useRef<number | null>(q.has('at') ? Number(q.get('at')) : null)
  const [cut, setCut] = useState(() => (kind ? { id: 'lab', kind, by: (q.get('by') ?? 'me') as Cut['by'], startedAt: performance.now() } : null))
  const pet = (species: string | null, look = {}): PetLooks | null => (species ? { species: species as PetLooks['species'], stage: 'adult', form: 'science', look } : null)
  const [me] = useState(() => ({ appearance: hero({ weapon: (q.get('weapon') ?? 'wooden_sword') as Appearance['weapon'], hairStyle: 'spiky' }), pet: pet(q.get('pet'), q.get('skin') ? { skin: q.get('skin') } : {}) }))
  const [them] = useState(() => ({ appearance: hero({ hairStyle: 'hijab', hairColour: '#e88fb4', skin: '#ffe0c4', eyes: 'determined', top: 'robe_purple', weapon: (q.get('foe') ?? 'crystal_staff') as Appearance['weapon'], backpack: 'none' }), pet: q.has('robot') ? null : pet(q.get('pet2') ?? 'beruang'), robot: q.has('robot') }))
  return (
    <main style={{ position: 'fixed', inset: 0 }} onClick={() => cut && setCut({ ...cut, id: String(Math.random()), startedAt: performance.now() })}>
      <ArenaScene me={me} them={them} cut={cut} freezeAt={freeze} reduced={q.has('reduced')} />
    </main>
  )
}
