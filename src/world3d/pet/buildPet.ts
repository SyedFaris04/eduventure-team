import { Group, Mesh } from 'three'
import type { PetForm, PetLook, PetSpecies, PetStage } from '../../features/pet/petRules'
import { addModel, buildCreature } from '../art/creature'
import { skinCoat, skinOf, skinTime } from './petSkins'

type V3 = [number, number, number]

/** How big each stage stands in the world (the model itself is ~0.9 units tall). */
export const PET_SCALE: Record<PetStage, number> = { baby: 0.45, young: 0.6, adult: 0.75 }

export const FORM_COLOUR: Record<PetForm, string> = { science: '#4fc3f7', maths: '#ffb74d', technology: '#7c4dff', language: '#e57373', seimbang: '#ffd54f' }
const DYES: Record<string, string> = { pet_dye_ocean: '#4fa3d9', pet_dye_rose: '#e88fb4', pet_dye_gold: '#f2c14e', pet_dye_forest: '#4f9a3a' }

/** Each species' own colour (a dye replaces it), and where its hat, glasses, neck items and a skin's back piece sit. */
const SPECIES: Record<PetSpecies, { colour: string; hat: V3; eyes: V3; neck: V3; collar: number; back: V3 }> = {
  kancil: { colour: '#c98a52', hat: [0, 0.965, 0.1], eyes: [0, 0.79, 0.33], neck: [0, 0.575, 0.085], collar: 0.83, back: [0, 0.5, -0.08] },
  beruang: { colour: '#5a4a48', hat: [0, 0.985, 0.0], eyes: [0, 0.79, 0.265], neck: [0, 0.52, 0.01], collar: 1.18, back: [0, 0.42, -0.21] },
  naga: { colour: '#6fcf7c', hat: [0, 0.975, 0.03], eyes: [0, 0.8, 0.28], neck: [0, 0.52, 0.02], collar: 1, back: [0, 0.42, -0.19] },
  kucing: { colour: '#fff6ea', hat: [0, 0.995, 0.04], eyes: [0, 0.795, 0.285], neck: [0, 0.545, 0.045], collar: 1.02, back: [0, 0.43, -0.12] },
  harimau: { colour: '#f49a3d', hat: [0, 0.985, 0.03], eyes: [0, 0.8, 0.28], neck: [0, 0.535, 0.03], collar: 1.1, back: [0, 0.43, -0.14] },
  dino: { colour: '#5cb9d6', hat: [0, 0.975, 0.05], eyes: [0, 0.835, 0.25], neck: [0, 0.525, 0.02], collar: 1.04, back: [0, 0.42, -0.19] },
}

/** The knowledge pet: feet on y = 0, facing +z. Its `head` and `tail` are groups that can move on their own. */
export function buildPet(species: PetSpecies, stage: PetStage, form: PetForm | null, look: PetLook): Group {
  const d = SPECIES[species]
  const skin = skinOf(look)
  const body = skin ? '#ffffff' : (look.dye && DYES[look.dye]) || d.colour
  // A skin brings its own collar and back piece, so the scarf and the markings of a young pet make way.
  const skip = ['adult', ...(stage === 'baby' ? ['younghead'] : []), ...(stage === 'baby' || skin ? ['young'] : []), ...(look.neck || skin ? ['scarf'] : [])]
  const g = buildCreature(species, body, skip, skin && skinCoat(skin))
  const head = g.getObjectByName('head') as Group
  // What sits on the head moves with it.
  const crown = g.getObjectByName('younghead')
  if (crown) head.add(crown)
  /** A model of its own, at a place on the pet. */
  const wear = (to: Group, model: string, name: string, at: V3, size = 1) => {
    const part = new Group()
    part.name = name
    part.position.set(...at)
    part.scale.setScalar(size)
    addModel(part, model)
    to.add(part)
    return part
  }
  const bare = !look.hat || look.hat === 'pet_shades'
  // The grown pet's crown of gems makes way for a real hat or a skin's.
  if (stage === 'adult' && form && bare && !skin) addModel(head, `${species}/adult`, FORM_COLOUR[form])
  if (look.hat) wear(head, `hat/${look.hat}`, 'hat', look.hat === 'pet_shades' ? d.eyes : d.hat)
  if (look.neck) wear(g, `neck/${look.neck}`, 'neck', d.neck, d.collar)
  if (skin) {
    if (bare) wear(head, `skin/${skin.kit}/head`, 'helm', d.hat)
    if (!look.neck) wear(g, `skin/${skin.kit}/neck`, 'neck', d.neck, d.collar)
    wear(g, `skin/${skin.kit}/back`, 'back', d.back)
    // The little things that float round the pet turn by themselves, wherever it is shown.
    for (const o of wear(g, `skin/${skin.kit}/aura`, 'aura', [0, 0, 0]).children)
      if (o instanceof Mesh)
        o.onBeforeRender = () => {
          o.rotation.y = skinTime() * 0.8
          o.position.y = Math.sin(skinTime() * 1.6) * 0.03
          o.updateMatrixWorld()
        }
  }
  return g
}
