import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, Coins, Lock, Shield, Shirt, ShoppingBag, Sparkles, Swords } from 'lucide-react'
import { playSfx } from '../../audio/engine'
import { Button, buttonClasses } from '../../components/ui'
import { isUnlocked, unlockLevel } from '../../game/unlocks'
import { Snapshot } from '../../world3d/SnapshotImage'
import { hasWebGL } from '../../world3d/webgl'
import { useSession } from '../authentication/useSession'
import { useProgression } from '../character/useCharacter'
import { CATALOGUE } from '../shop/catalogue'
import { buyItem, ownedItemsKey, useOwnedItems } from '../shop/useShop'
import { dressPet, petKey, useMyPets, usePet } from './usePet'

const PetStage = lazy(() => import('../../world3d/pet/PetStage'))
const SKINS = CATALOGUE.filter((i) => i.slot === 'pet_skin')
/** The light behind each skin. */
const GLOW: Record<string, string> = { pet_skin_frost: '#3f9fd8', pet_skin_inferno: '#d8481c', pet_skin_cyber: '#1590b8', pet_skin_galaxy: '#7c3fd0', pet_skin_royal: '#c98a1a' }
const RARITY = { common: 'bg-[#bfe89a]', rare: 'bg-[#9fdcff]', epic: 'bg-[#e2c4ff]' }

/** Every pet skin on a stage, worn by the player's own pet. Trying is free; buying costs gold earned in the game, at a fixed price. */
export function PetSkinsPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const uid = useSession().session?.user.id
  const pet = usePet(uid)
  const open = useMyPets(uid).data // null until the database sells skins
  const owned = useOwnedItems(uid)
  const progression = useProgression(uid)
  const [picked, setPicked] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const worn = pet.data?.look.skin
  const id = picked ?? worn ?? SKINS[0].id
  const item = SKINS.find((s) => s.id === id)!
  const name = t(`character.opt.${id}`)
  const gold = progression.data?.gold ?? 0
  const mine = owned.data?.has(id) ?? false
  const wearing = worn === id
  const lockedAt = isUnlocked(progression.data?.level ?? 1, 'shop_tier', item.rarity) ? null : unlockLevel('shop_tier', item.rarity)
  const missing = item.price - gold
  // Players without a pet yet see the skins on a tiger cub.
  const model = { ...(pet.data ?? { species: 'harimau' as const, stage: 'young' as const, form: null }), look: { ...pet.data?.look, skin: id } }

  async function act(buy: boolean) {
    setBusy(true)
    setMessage(null)
    try {
      if (buy) {
        await buyItem(id)
        playSfx('buy')
      }
      if (pet.data) await dressPet('skin', wearing ? null : id)
      if (!buy) playSfx('sparkle')
      if (buy) setMessage({ ok: true, text: t(pet.data ? 'pet.skinBought' : 'shop.bought', { item: name, skin: name }) })
    } catch (e) {
      const m = (e as { message?: string }).message ?? ''
      setMessage({ ok: false, text: t(/enough gold/i.test(m) ? 'shop.errors.gold' : /reach level/i.test(m) ? 'shop.errors.level' : 'shop.errors.failed') })
    } finally {
      await Promise.all([petKey(uid), ownedItemsKey(uid), ['progression', uid]].map((queryKey) => queryClient.invalidateQueries({ queryKey })))
      setBusy(false)
    }
  }

  return (
    <main className="relative flex h-dvh min-h-[34rem] flex-col overflow-hidden bg-[#1b1334] text-cream short:min-h-0" style={{ backgroundImage: `radial-gradient(70% 90% at 34% 45%, ${GLOW[id]}, #35235f 55%, #1b1334)` }}>
      <header className="flex flex-wrap items-center gap-3 px-4 pt-4 short:gap-2 short:px-3 short:pt-1.5">
        <Link to="/pet" aria-label={t('common.back')} className={buttonClasses('secondary', 'md', 'px-3! short:min-h-9!')}>
          <ArrowLeft size={18} className="rtl:rotate-180" aria-hidden />
        </Link>
        <h1 className="flex items-center gap-2 text-2xl font-bold short:text-lg"><Shirt aria-hidden /> {t('pet.skinsTitle')}</h1>
        <p className="ms-auto flex items-center gap-2 rounded-full bg-cream/90 px-4 py-1 font-display text-xl font-bold text-wood-dark short:py-0.5 short:text-base" aria-live="polite">
          <Coins className="text-gold" aria-hidden /> {t('shop.yourGold', { n: gold })}
        </p>
      </header>

      <div className="flex min-h-0 flex-1 max-md:flex-col short:flex-row!">
        <section aria-label={t('pet.skinOn', { skin: name })} className="relative min-h-0 min-w-0 flex-[3] cursor-grab active:cursor-grabbing">
          {hasWebGL() ? (
            <Suspense fallback={null}><div role="img" aria-label={t('pet.skinOn', { skin: name })} className="absolute inset-0"><PetStage pet={model} /></div></Suspense>
          ) : (
            <Snapshot subject={{ kind: 'pet', pet: model }} px={260} alt={t('pet.skinOn', { skin: name })} className="absolute inset-0 m-auto w-60 short:w-40" />
          )}
        </section>
        <aside className="flex min-h-0 flex-[2] flex-col justify-center gap-3 px-6 max-md:flex-none short:gap-1.5 short:px-4">
          <span className={`self-start rounded-full px-3 py-0.5 text-sm font-bold text-ink short:text-xs ${RARITY[item.rarity]}`}>{t(`shop.rarity.${item.rarity}`)}</span>
          <h2 className="font-display text-4xl leading-none font-bold drop-shadow-[0_3px_0_rgb(0_0_0/0.35)] short:text-2xl">{name}</h2>
          <p className="max-w-md font-semibold text-cream/90 short:text-xs">{t(`pet.skinInfo.${id.slice(9)}`)}</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold short:text-xs tiny:hidden">
            <li className="flex items-center gap-1.5"><Sparkles size={16} aria-hidden /> {t('pet.skinCoat')}</li>
            <li className="flex items-center gap-1.5"><Shield size={16} aria-hidden /> {t('pet.skinArmour')}</li>
            <li className="flex items-center gap-1.5"><Swords size={16} aria-hidden /> {t('pet.skinStrike')}</li>
          </ul>
          {/* The buttons wait until the player's things have loaded, so nobody buys what they already have. */}
          {open === null ? (
            <p className="self-start rounded-xl bg-cream/90 px-4 py-2 font-bold text-wood-dark">{t('pet.skinsSoon')}</p>
          ) : open && owned.data && progression.data ? (
            <div className="flex flex-wrap items-center gap-3 short:gap-2">
              {mine ? (
                pet.data && (
                  <Button size="lg" variant={wearing ? 'secondary' : 'primary'} disabled={busy} onClick={() => act(false)} className="short:min-h-10! short:text-base!">
                    {wearing ? <Check size={20} aria-hidden /> : <Shirt size={20} aria-hidden />} {t(wearing ? 'pet.takeOff' : 'shop.wear')}
                  </Button>
                )
              ) : lockedAt ? (
                <p className="flex items-center gap-2 rounded-xl bg-ink/50 px-4 py-2 font-bold short:py-1"><Lock size={18} aria-hidden /> {t('shop.lockedLevel', { level: lockedAt })} · <Coins size={18} className="text-gold" aria-hidden /> {item.price}</p>
              ) : (
                <Button size="lg" disabled={busy || missing > 0} onClick={() => act(true)} aria-label={`${t('shop.buyItem', { item: name })} · ${item.price}`} className="short:min-h-10! short:text-base!">
                  <ShoppingBag size={20} aria-hidden /> {t('shop.buy')} · <Coins size={18} aria-hidden /> {item.price}
                </Button>
              )}
              {!mine && !lockedAt && missing > 0 && <p className="font-semibold short:text-xs">{t('shop.needMore', { n: missing })}</p>}
              {!pet.data && <p className="font-semibold short:text-xs">{t('shop.hatchFirst')}</p>}
              {wearing && <Link to="/arena" className={buttonClasses('primary', 'lg', 'short:min-h-10! short:text-base!')}><Swords size={20} aria-hidden /> {t('pet.tryArena')}</Link>}
            </div>
          ) : null}
          {message && <p role="status" className={`max-w-md rounded-xl px-3 py-1.5 font-semibold text-ink short:text-xs ${message.ok ? 'bg-[#d8f5bd]' : 'bg-[#ffd2c9]'}`}>{message.text}</p>}
        </aside>
      </div>

      <ul aria-label={t('pet.skinsTitle')} className="flex justify-center gap-3 px-4 pt-1 pb-4 short:gap-2 short:pb-1.5">
        {SKINS.map((s) => (
          <li key={s.id} className="w-36 min-w-0 short:w-28">
            <button
              type="button"
              aria-pressed={s.id === id}
              onClick={() => (setPicked(s.id), setMessage(null))}
              className={`flex w-full flex-col items-center rounded-2xl border-[3px] p-1 font-display text-sm font-semibold transition-transform short:flex-row short:gap-1 short:p-0.5 short:text-[11px] short:leading-tight ${s.id === id ? '-translate-y-1 border-gold bg-white/25' : 'border-white/25 bg-white/10 hover:border-white/60'}`}
            >
              <Snapshot subject={{ kind: 'pet', pet: { ...model, look: { ...model.look, skin: s.id } } }} px={110} alt="" className="w-20 shrink-0 short:w-11" />
              <span className="flex min-w-0 items-center gap-1 short:text-start">
                {worn === s.id ? <Check size={14} className="shrink-0 text-[#bfe89a]" aria-label={t('shop.wearing')} /> : owned.data?.has(s.id) ? <Shirt size={14} className="shrink-0" aria-label={t('pet.skinOwned')} /> : null}
                {t(`character.opt.${s.id}`)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}
