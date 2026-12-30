import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Coins, Egg, PawPrint } from 'lucide-react'
import { Button, Modal, Panel } from '../../components/ui'
import { Snapshot } from '../../world3d/SnapshotImage'
import { petName, petNameProblem } from './petName'
import { PetNameField } from './PetNameField'
import { EGG_PRICE, PET_NAMES, PET_SPECIES, type Pet, type PetSpecies } from './petRules'
import type { MyPets } from './usePet'

type Props = { pet: Pet; pets: MyPets; gold: number; busy: boolean; onSwitch: (species: PetSpecies) => void; onBuyEgg: (species: PetSpecies, name: string) => void }

/** One pet of each kind: the one that walks along, those waiting at home, and the eggs still to buy. */
export function MyPetsPanel({ pet, pets, gold, busy, onSwitch, onBuyEgg }: Props) {
  const { t } = useTranslation()
  const [egg, setEgg] = useState<PetSpecies | null>(null)
  const [name, setName] = useState<string>(PET_NAMES[0])
  const [problem, setProblem] = useState<string | null>(null)
  const missing = EGG_PRICE - gold
  const grown = pet.stage === 'adult'
  return (
    // A grown pet has nothing left to earn, so the collection takes that place beside it.
    <Panel className={`flex flex-col gap-3 short:col-span-1 short:gap-1.5 ${grown ? '' : 'md:col-span-2'}`}>
      {grown && <p className="font-semibold text-grass-dark short:text-xs">{t('pet.fullyGrown')}</p>}
      <h2 className="font-display text-xl font-semibold short:text-base">{t('pet.myPets')}</h2>
      <ul className={`grid grid-cols-3 gap-2 short:gap-1.5 ${grown ? '' : 'md:grid-cols-6 short:grid-cols-3'}`}>
        {PET_SPECIES.map((s) => {
          const mine = s === pet.species ? pet : pets.resting.find((r) => r.species === s)
          const here = mine === pet
          const label = mine ? petName(t, mine.name) : t(`pet.species.${s}`)
          return (
            <li key={s}>
              <button
                type="button"
                disabled={busy || here}
                aria-label={here ? undefined : mine ? t('pet.callPet', { name: label }) : t('pet.buyEggOf', { species: label, n: EGG_PRICE })}
                onClick={() => (mine ? onSwitch(s) : (setProblem(null), setEgg(s)))}
                className={`flex h-full w-full flex-col items-center gap-1 rounded-2xl border-[3px] p-2 text-center font-display text-sm font-semibold short:gap-0 short:p-1 short:text-xs ${here ? 'border-grass-dark bg-grass/15' : 'border-wood/30 bg-white/85 hover:border-wood'}`}
              >
                <Snapshot subject={{ kind: 'pet', pet: mine ?? { species: s, stage: 'baby', form: null, look: {} } }} px={96} alt="" className={`w-20 short:w-12 ${mine ? '' : 'opacity-45 grayscale'}`} />
                <span className="line-clamp-1">{label}</span>
                <span className={`flex items-center gap-1 text-xs ${here ? 'text-grass-dark' : 'text-wood-dark/80'}`}>
                  {here ? <><PawPrint size={14} aria-hidden /> {t('pet.withYou')}</> : mine ? t('pet.call') : <><Coins size={14} className="text-gold" aria-hidden /> {EGG_PRICE}</>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <Modal open={egg !== null} onClose={() => setEgg(null)} title={t('pet.newEgg')}>
        {egg && (
          <div className="flex items-center gap-4">
            <Snapshot subject={{ kind: 'pet', pet: { species: egg, stage: 'baby', form: null, look: {} } }} px={140} alt="" className="w-32 shrink-0 short:w-24" />
            <div className="flex min-w-0 flex-1 flex-col gap-3 short:gap-2">
              <p className="font-display text-lg font-semibold short:text-base">{t(`pet.species.${egg}`)}</p>
              <PetNameField mayType={pets.may_type} value={name} onChange={setName} error={problem} />
              <Button
                disabled={busy || missing > 0}
                onClick={() => {
                  const wrong = petNameProblem(name)
                  setProblem(wrong)
                  if (wrong) return
                  setEgg(null)
                  onBuyEgg(egg, name)
                }}
              >
                <Egg size={18} aria-hidden /> {t('pet.buyEgg', { n: EGG_PRICE })}
              </Button>
              {missing > 0 && <p className="text-sm font-semibold text-wood-dark">{t('shop.needMore', { n: missing })}</p>}
            </div>
          </div>
        )}
      </Modal>
    </Panel>
  )
}
