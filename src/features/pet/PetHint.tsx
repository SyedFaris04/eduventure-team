import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Lightbulb } from 'lucide-react'
import { useSession } from '../authentication/useSession'
import { canHint, hintFor } from './personality'
import type { Pet } from './petRules'
import { usePet } from './usePet'
import { petName } from './petName'

type Q = { id: string; type: string; subject: string }

/**
 * The pet's learning hint (brief, part 7.3): free, once a question, and only about how to approach it, so it helps
 * understanding without giving the answer. Pets give hints from their first evolution (young).
 */
export function PetHint({ pet, question }: { pet: Pet | null | undefined; question: Q | null }) {
  const { t } = useTranslation()
  const [askedFor, setAskedFor] = useState<string | null>(null)
  if (!pet || !question || !canHint(pet.stage)) return null
  const name = petName(t, pet.name)
  if (askedFor !== question.id)
    return (
      <button type="button" onClick={() => setAskedFor(question.id)} className="flex items-center gap-1 rounded-full border-2 border-grass-dark bg-grass/20 px-2 py-0.5 font-bold">
        <Lightbulb size={14} aria-hidden /> {t('pet.askHint', { name })}
      </button>
    )
  const hint = hintFor(question)
  return (
    <p role="note" className="w-full rounded-xl border-2 border-grass-dark bg-grass/15 px-2 py-1 text-xs font-semibold">
      <span className="font-bold">{t('pet.hintTitle', { name })}</span> {t(hint.how)} {t(hint.field)}
    </p>
  )
}

/** The signed-in player's pet, for the battle's helper row. */
export function MyPetHint({ question }: { question: Q | null }) {
  const pet = usePet(useSession().session?.user.id)
  return <PetHint pet={pet.data} question={question} />
}
