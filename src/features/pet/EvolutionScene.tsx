import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Sparkles } from 'lucide-react'
import { Button } from '../../components/ui'
import { Snapshot } from '../../world3d/SnapshotImage'
import type { Pet } from './petRules'
import { petName } from './petName'

/** How long the build-up glow and the flash last (the reveal stays until the player continues). */
export const EVOLVE_MS = { prepare: 1400, flash: 450 }
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/**
 * The evolution moment (brief, part 7.4): the old look glows and pulses, a flash, then the new look with what the pet
 * can do now. Earned by learning only (petNext): never bought, never rushed. Reduced motion goes straight to the reveal.
 */
export function EvolutionScene({ before, after, onDone }: { before: Pet; after: Pet; onDone: () => void }) {
  const { t } = useTranslation()
  const [phase, setPhase] = useState<'prepare' | 'flash' | 'reveal'>(() => (reducedMotion() ? 'reveal' : 'prepare'))
  useEffect(() => {
    if (phase === 'reveal') return
    const timer = setTimeout(() => setPhase(phase === 'prepare' ? 'flash' : 'reveal'), phase === 'prepare' ? EVOLVE_MS.prepare : EVOLVE_MS.flash)
    return () => clearTimeout(timer)
  }, [phase])

  const name = petName(t, after.name)
  const shown = phase === 'prepare' ? before : after
  return (
    <div role="dialog" aria-modal="true" aria-label={t('pet.evolving')} className="fixed inset-0 z-40 grid place-items-center bg-ink/75 p-4">
      {phase === 'flash' && <div className="evolve-flash absolute inset-0 bg-white" aria-hidden />}
      <div className="relative flex w-[min(24rem,92vw)] flex-col items-center gap-3 rounded-3xl border-4 border-wood bg-cream p-5 text-center short:gap-1.5 short:p-3">
        <div className={phase === 'prepare' ? 'evolve-glow' : 'pet-hop'}>
          <Snapshot subject={{ kind: 'pet', pet: shown }} px={200} alt={name} className="w-40 short:w-24" />
        </div>
        {phase === 'reveal' ? (
          <>
            <p className="flex items-center gap-2 font-display text-2xl font-bold text-wood-dark short:text-lg">
              <Sparkles className="text-gold" aria-hidden /> {t(`pet.stage.${after.stage}`)} {name}
            </p>
            <p className="font-semibold short:text-sm">
              {after.stage === 'adult' ? `${t('pet.grownUpNow', { name })}${after.form ? ` ${t(`pet.form.${after.form}`)}.` : ''}` : t('pet.newAbility', { name })}
            </p>
            <Button onClick={onDone}>{t('story.onward')}</Button>
          </>
        ) : (
          <p className="font-display text-lg font-semibold">{t('pet.evolving')}</p>
        )}
      </div>
    </div>
  )
}
