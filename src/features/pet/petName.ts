import type { TFunction } from 'i18next'
import { nameSchema } from '../character/safeName'
import { PET_NAMES } from './petRules'

const isListed = (name: string) => (PET_NAMES as readonly string[]).includes(name)
/** A pet's name as shown: a name from the list in the player's language, or the one they typed. */
export const petName = (t: TFunction, name: string) => (isListed(name) ? t(`pet.names.${name}`) : name)
/** The name to store for what was typed: typing a name from the list picks that one. */
export const toStored = (t: TFunction, typed: string) => PET_NAMES.find((n) => t(`pet.names.${n}`) === typed.trim()) ?? typed
/** What is wrong with a name, as an i18n key, or null. The database checks again, with the word filter. */
export function petNameProblem(name: string): string | null {
  if (isListed(name)) return null
  const r = nameSchema.safeParse(name)
  return r.success ? null : r.error.issues[0].message
}
