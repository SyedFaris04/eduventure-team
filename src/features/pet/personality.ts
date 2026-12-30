import type { PetSpecies, PetStage } from './petRules'

/** Five personalities (brief, part 7.1). They change words and motion only, never rewards. */
export const PERSONALITIES = ['curious', 'playful', 'brave', 'clever', 'calm'] as const
export type Personality = (typeof PERSONALITIES)[number]

/** A pet's personality, worked out from its species and name, so it needs nothing stored (a new name can change it). */
export function personalityOf(pet: { species: PetSpecies; name: string }): Personality {
  let h = 7
  for (const ch of `${pet.species}:${pet.name}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PERSONALITIES[h % PERSONALITIES.length]
}

/** Learning hints start once the pet is young (its first evolution): a baby pet only cheers. */
export const canHint = (stage: PetStage) => stage !== 'baby'

// The island each subject belongs to, as public.islands (src: supabase/migrations, subject_branch()).
const FIELD: Record<string, 'maths' | 'science' | 'language' | 'technology'> = {
  mathematics: 'maths', additional_mathematics: 'maths', calculus: 'maths', statistics: 'maths',
  science: 'science', biology: 'science', chemistry: 'science', physics: 'science', environmental_science: 'science',
  programming: 'technology', computer_science: 'technology', artificial_intelligence: 'technology', cybersecurity: 'technology',
  english: 'language', malay_language: 'language', academic_english: 'language',
}

/**
 * The pet's hint (brief, part 7.3): how to approach this kind of question, plus a tip for its subject field. Both are
 * i18n keys chosen only from the question's format and subject, so a hint can never carry the answer.
 */
export function hintFor(q: { type: string; subject: string }) {
  return { how: `pet.hint.${q.type}`, field: `pet.hintField.${FIELD[q.subject] ?? 'general'}` }
}
