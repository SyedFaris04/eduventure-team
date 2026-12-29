import { still } from './ui'

// Pictures of the game's characters for devices without 3D (or that ask for less motion).
export type PetStage = 'egg' | 'baby' | 'young' | 'adult'
const PET_SIZE: Record<PetStage, number> = { egg: 130, baby: 140, young: 175, adult: 210 }

/** The green Sproutling; flinches (CSS) each time it is hit. */
export function MonsterStill({ hits, label }: { hits: number; label: string }) {
  return (
    <div className="grid h-56 place-items-center">
      <img key={hits} src={still('sproutling')} alt={label} width={210} height={210} className={hits > 0 ? 'hit' : ''} />
    </div>
  )
}

/** The knowledge pet: an egg, then a mouse-deer that grows each stage. */
export function PetStill({ stage, label }: { stage: PetStage; label: string }) {
  const size = PET_SIZE[stage]
  return (
    <div className="grid h-56 place-items-center">
      <img key={stage} src={still(`pet-${stage}`)} alt={label} width={size} height={size} style={{ width: `${size}px`, height: `${size}px` }} className="pop" />
    </div>
  )
}
