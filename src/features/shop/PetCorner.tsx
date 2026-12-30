import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Check, Coins, Lock, PawPrint, Shirt, ShoppingBag } from 'lucide-react'
import { Button, buttonClasses, Paged, Panel } from '../../components/ui'
import { Snapshot } from '../../world3d/SnapshotImage'
import { isUnlocked, unlockLevel } from '../../game/unlocks'
import type { Pet, PetSlot } from '../pet/petRules'
import { CATALOGUE, type ShopItem } from './catalogue'

/** Skins are sold on their own page (/pet/skins). */
export const PET_ITEMS = CATALOGUE.filter((i) => i.slot.startsWith('pet_') && i.slot !== 'pet_skin' && !('craft' in i) && !('festival' in i))
export const petSlot = (item: ShopItem) => item.slot.replace('pet_', '') as PetSlot

/** The player's pet wearing an item; a baby kancil models it for players without a pet yet. */
export const petWearing = (pet: Pet | null | undefined, item: ShopItem): Pick<Pet, 'species' | 'stage' | 'form' | 'look'> => {
  const wearer = pet ?? { species: 'kancil', stage: 'baby', form: null, look: {} }
  return { ...wearer, look: { ...wearer.look, [petSlot(item)]: item.id } }
}

type Props = { pet: Pet | null | undefined; owned: Set<string>; level: number; gold: number; busy: boolean; onBuy: (item: ShopItem) => void; onWear: (item: ShopItem) => void }

/** The pet corner of the shop: fixed prices, no surprises, and the same level tiers as hero items. */
export function PetCorner({ pet, owned, level, gold, busy, onBuy, onWear, perPage = Infinity }: Props & { perPage?: number }) {
  const { t } = useTranslation()
  return (
    <Panel className="tiny:p-2">
      <div className="mb-3 flex items-center justify-between gap-3 short:mb-1 tiny:mb-0.5">
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-wood-dark short:text-base">
          <PawPrint aria-hidden /> {t('shop.petCorner')}
        </h2>
        <Link to="/pet/skins" className={buttonClasses('primary', 'md', 'short:min-h-8! short:text-sm! tiny:min-h-7! tiny:py-0!')}>
          <Shirt size={18} aria-hidden /> {t('pet.skinsTitle')}
        </Link>
      </div>
      {!pet && <p className="mb-3 text-sm font-semibold text-wood-dark">{t('shop.hatchFirst')}</p>}
      <Paged list items={PET_ITEMS} perPage={perPage} label={t('shop.petCorner')} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 short:grid-cols-4 short:gap-2">
        {(item) => {
          const mine = owned.has(item.id)
          const wearing = pet?.look[petSlot(item)] === item.id
          const short = item.price - gold
          const lockedAt = isUnlocked(level, 'shop_tier', item.rarity) ? null : unlockLevel('shop_tier', item.rarity)
          const name = t(`character.opt.${item.id}`)
          return (
            <li key={item.id} className="flex flex-col items-center gap-2 rounded-2xl border-[3px] border-wood/40 bg-white/85 p-3 short:gap-1 short:p-2 tiny:gap-0 tiny:p-1.5" data-testid={`item-${item.id}`}>
              <span className="flex items-center gap-1 self-end font-display font-bold text-wood-dark">
                <Coins size={16} className="text-gold" aria-hidden /> {item.price}
              </span>
              <Snapshot subject={{ kind: 'pet', pet: petWearing(pet, item) }} px={100} alt={name} className="w-[100px] short:w-16 tiny:-mt-3 tiny:w-12" />
              <p className="font-display text-lg font-semibold tiny:text-base">{name}</p>
              {wearing ? (
                <p className="flex min-h-11 items-center gap-1 font-bold text-grass-dark">
                  <Check size={18} aria-hidden /> {t('shop.wearing')}
                </p>
              ) : mine ? (
                pet && (
                  <Button variant="secondary" onClick={() => onWear(item)} disabled={busy} aria-label={t('shop.wearItem', { item: name })}>
                    <PawPrint size={18} aria-hidden /> {t('shop.wear')}
                  </Button>
                )
              ) : lockedAt ? (
                <p className="flex min-h-11 items-center gap-1 font-bold text-wood-dark/80" data-locked>
                  <Lock size={18} aria-hidden /> {t('shop.lockedLevel', { level: lockedAt })}
                </p>
              ) : (
                <>
                  <Button onClick={() => onBuy(item)} disabled={busy || short > 0} aria-label={t('shop.buyItem', { item: name })}>
                    <ShoppingBag size={18} aria-hidden /> {t('shop.buy')}
                  </Button>
                  {short > 0 && <p className="text-xs font-semibold text-wood-dark tiny:hidden">{t('shop.needMore', { n: short })}</p>}
                </>
              )}
            </li>
          )
        }}
      </Paged>
    </Panel>
  )
}
