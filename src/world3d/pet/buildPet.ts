import { Group } from 'three'
import type { PetForm, PetLook, PetSpecies, PetStage } from '../../features/pet/petRules'
import { addModel, buildCreature } from '../art/creature'

type V3 = [number, number, number]

/** How big each stage stands in the world (the model itself is ~0.9 units tall). */
export const PET_SCALE: Record<PetStage, number> = { baby: 0.45, young: 0.6, adult: 0.75 }

export const FORM_COLOUR: Record<PetForm, string> = { science: '#4fc3f7', maths: '#ffb74d', technology: '#7c4dff', language: '#e57373', seimbang: '#ffd54f' }
const DYES: Record<string, string> = { pet_dye_ocean: '#4fa3d9', pet_dye_rose: '#e88fb4', pet_dye_gold: '#f2c14e', pet_dye_forest: '#4f9a3a' }

/** Each species' own colour (a dye replaces it), and where its hat, glasses and neck items sit. */
const SPECIES: Record<PetSpecies, { colour: string; hat: V3; eyes: V3; neck: V3; collar: number }> = {
  kancil: { colour: '#c98a52', hat: [0, 0.965, 0.1], eyes: [0, 0.79, 0.33], neck: [0, 0.575, 0.085], collar: 0.83 },
  beruang: { colour: '#5a4a48', hat: [0, 0.985, 0.0], eyes: [0, 0.79, 0.265], neck: [0, 0.52, 0.01], collar: 1.18 },
  naga: { colour: '#6fcf7c', hat: [0, 0.975, 0.03], eyes: [0, 0.8, 0.28], neck: [0, 0.52, 0.02], collar: 1 },
}

/** The knowledge pet: feet on y = 0, facing +z. Its `head` and `tail` are groups that can move on their own. */
export function buildPet(species: PetSpecies, stage: PetStage, form: PetForm | null, look: PetLook): Group {
  const d = SPECIES[species]
  const body = (look.dye && DYES[look.dye]) || d.colour
  const skip = ['adult', ...(stage === 'baby' ? ['young', 'younghead'] : []), ...(look.neck ? ['scarf'] : [])]
  const g = buildCreature(species, body, skip)
  const head = g.getObjectByName('head') as Group
  // What sits on the head moves with it.
  const crown = g.getObjectByName('younghead')
  if (crown) head.add(crown)
  // The grown pet's crown of gems makes way for a real hat.
  if (stage === 'adult' && form && (!look.hat || look.hat === 'pet_shades')) addModel(head, `${species}/adult`, FORM_COLOUR[form])
  if (look.hat) {
    const hat = new Group()
    hat.name = 'hat'
    hat.position.set(...(look.hat === 'pet_shades' ? d.eyes : d.hat))
    addModel(hat, `hat/${look.hat}`)
    head.add(hat)
  }
  if (look.neck) {
    const neck = new Group()
    neck.name = 'neck'
    neck.position.set(...d.neck)
    neck.scale.setScalar(d.collar)
    addModel(neck, `neck/${look.neck}`)
    g.add(neck)
  }
  return g
}
