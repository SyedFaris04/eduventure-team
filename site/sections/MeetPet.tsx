import { lazy, Suspense, useState } from 'react'
import { RotateCcw, Sparkles } from 'lucide-react'
import type { SiteCopy } from '../App'
import { PetStill, type PetStage } from '../Still'
import { can3D, useInView } from '../useInView'
import { Fallback } from '../ErrorBoundary'

const PetScene = lazy(() => import('../three/PetScene'))
const STAGES: PetStage[] = ['egg', 'baby', 'young', 'adult']

/** The game's real knowledge pet from egg to adult, one tap at a time (the brand mascot is a different character). */
export function MeetPet({ t }: { t: SiteCopy }) {
  const [i, setI] = useState(0)
  const [three] = useState(can3D)
  const { ref, near, visible } = useInView<HTMLDivElement>()
  const stage = STAGES[i]
  const label = t.pet.stages[stage]
  const still = <PetStill stage={stage} label={label} />
  const last = i === STAGES.length - 1

  return (
    <div id="pet" ref={ref} className="glass flex flex-col items-center gap-3 rounded-3xl p-6">
      <h3 className="font-display text-2xl font-bold text-star">{t.pet.title}</h3>
      <p className="text-center text-mist">{t.pet.lead}</p>
      <div className="scene-3d h-56 w-full rounded-2xl bg-[radial-gradient(circle_at_50%_60%,rgb(255_200_61/0.4),transparent_68%)]">
        {three && near ? <Fallback still={still}><Suspense fallback={still}><PetScene stage={stage} active={visible} /></Suspense></Fallback> : still}
      </div>
      <ol className="flex flex-wrap justify-center gap-2" aria-label={t.pet.title}>
        {STAGES.map((s, k) => (
          <li key={s} aria-current={k === i ? 'step' : undefined} className={`rounded-full border px-3 py-0.5 text-sm font-bold ${k === i ? 'border-gold bg-gold text-ink' : 'border-wood/30 text-mist'}`}>
            {t.pet.stages[s]}
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => setI(last ? 0 : i + 1)} className={`btn ${last ? 'btn-glass' : 'btn-gold'}`}>
        {last ? <RotateCcw size={18} aria-hidden /> : <Sparkles size={18} aria-hidden />} {last ? t.pet.reset : t.pet.evolve}
      </button>
    </div>
  )
}
