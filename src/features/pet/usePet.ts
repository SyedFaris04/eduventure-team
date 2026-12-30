import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../services/supabase'
import type { Pet, PetSlot, PetSpecies } from './petRules'

export const petKey = (uid: string | undefined) => ['pet', uid]

/** The player's pet (the one that walks along), or null before an egg has hatched. The database decides everything about it. */
export function usePet(uid: string | undefined) {
  return useQuery({
    queryKey: petKey(uid),
    enabled: Boolean(uid),
    queryFn: async () => {
      const { data, error } = await supabase!.from('player_pets').select('species, name, stage, form, points, branches, look, hatched_at, evolved_at').maybeSingle()
      if (error) throw error
      return (data as Pet | null) ?? null
    },
  })
}

export type RestingPet = Pick<Pet, 'species' | 'name' | 'stage' | 'form' | 'look' | 'points'>
/** The other pets, waiting at home, and whether this player may type a pet's name (13 or older, with an account). */
export type MyPets = { may_type: boolean; resting: RestingPet[] }
export const petsKey = (uid: string | undefined) => ['pets', uid]

/** Null while the database has no pet collection yet (migration 20261230150000 not run): the page then works as before. */
export function useMyPets(uid: string | undefined) {
  return useQuery({
    queryKey: petsKey(uid),
    enabled: Boolean(uid),
    queryFn: async () => {
      const { data, error } = await supabase!.rpc('my_pets')
      if (error?.code === 'PGRST202') return null
      if (error) throw error
      return data as MyPets
    },
  })
}

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase!.rpc(fn, args)
  if (error) throw error
  return data as T
}

export const hatchPet = (species: PetSpecies, name: string) => call<Pet>('hatch_pet', { p_species: species, p_name: name })
export const evolvePet = () => call<{ pet: Pet; gold: number }>('evolve_pet')
export const dressPet = (slot: PetSlot, item: string | null) => call<Pet['look']>('dress_pet', { p_slot: slot, p_item: item })
export const buyPetEgg = (species: PetSpecies, name: string) => call<{ gold: number }>('buy_pet_egg', { p_species: species, p_name: name })
export const switchPet = (species: PetSpecies) => call<void>('switch_pet', { p_species: species })
export const renamePet = (name: string) => call<string>('rename_pet', { p_name: name })
