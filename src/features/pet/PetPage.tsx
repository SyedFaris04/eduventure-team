import { supabase } from '../../services/supabase'
import { factText, type Souvenir } from './AdventureCard'
import { playSfx } from '../../audio/engine'
import { Fragment, useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, Coins, Egg, Heart, PawPrint, Pencil, Shirt, Sparkles, X } from 'lucide-react'
import { Button, buttonClasses, FitToScreen, Modal, Paged, Panel, ProgressBar } from '../../components/ui'
import { useShortScreen } from '../../app/useShortScreen'
import { SceneBackdrop } from '../landing/SceneBackdrop'
import { FormMessage } from '../authentication/AuthLayout'
import { useSession } from '../authentication/useSession'
import { useProgression } from '../character/useCharacter'
import { CATALOGUE } from '../shop/catalogue'
import { useOwnedItems } from '../shop/useShop'
import { Snapshot } from '../../world3d/SnapshotImage'
import { unlockLevel } from '../../game/unlocks'
import { BRANCHES, PET_NAMES, PET_SPECIES, petForm, petNext, STEPS, type Pet, type PetSlot, type PetSpecies } from './petRules'
import { buyPetEgg, dressPet, evolvePet, hatchPet, petKey, petsKey, renamePet, switchPet, useMyPets, usePet, type MyPets } from './usePet'
import { MyPetsPanel } from './MyPetsPanel'
import { petName as shownName, petNameProblem } from './petName'
import { PetNameField } from './PetNameField'
import { personalityOf } from './personality'
import { EvolutionScene } from './EvolutionScene'
import { achievementsKey, useAchievements } from '../journal/achievements'
import { AchievementToast, celebrate } from '../journal/AchievementToast'

/** Skins have a page of their own (/pet/skins). */
const SLOTS: PetSlot[] = ['hat', 'neck', 'dye']

type ViewProps = {
  level: number
  gold: number
  pet: Pet | null
  owned: Set<string>
  busy: boolean
  /** The rest of the collection; null while the database has none yet, which leaves out new eggs, names and skins. */
  pets?: MyPets | null
  onHatch: (species: PetSpecies, name: string) => void
  onSwitch?: (species: PetSpecies) => void
  onBuyEgg?: (species: PetSpecies, name: string) => void
  onRename?: (name: string) => void
  onEvolve: () => void
  onDress: (slot: PetSlot, item: string | null) => void
  souvenirs?: Souvenir[]
}

/** Everything on the pet page, from plain values (PetPage wires it to the server). */
export function PetView({ level, gold, pet, pets = null, owned, busy, onHatch, onEvolve, onDress, onSwitch, onBuyEgg, onRename, souvenirs = [] }: ViewProps) {
  const short = useShortScreen()
  const { t, i18n } = useTranslation()
  const [species, setSpecies] = useState<PetSpecies>('kancil')
  const [played, setPlayed] = useState(0)
  const [name, setName] = useState<string>(PET_NAMES[0])
  const [problem, setProblem] = useState<string | null>(null)
  const [renaming, setRenaming] = useState(false)
  /** Runs an action with the chosen name, or says what is wrong with it. */
  const withName = (go: () => void) => {
    const wrong = petNameProblem(name)
    setProblem(wrong)
    if (!wrong) go()
  }
  const eggLevel = unlockLevel('pet', 'pet_egg')!

  if (!pet) {
    if (level < eggLevel)
      return (
        <Panel className="flex flex-col items-center gap-3 text-center">
          <Egg size={56} className="text-path-dark" aria-hidden />
          <p className="font-display text-xl font-semibold">{t('pet.lockedEgg', { level: eggLevel })}</p>
          <p className="text-sm">{t('pet.howToGrow')}</p>
        </Panel>
      )
    return (
      <Panel className="flex flex-col gap-4 short:grid short:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] short:items-center short:gap-x-3 short:gap-y-2">
        <h2 className="font-display text-xl font-semibold short:col-span-2 short:text-base">{t('pet.chooseEgg')}</h2>
        <div className="grid grid-cols-3 gap-3 short:gap-2">
          {(pets ? PET_SPECIES : PET_SPECIES.slice(0, 3)).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={species === s}
              onClick={() => setSpecies(s)}
              className={`flex flex-col items-center gap-1 rounded-2xl border-[3px] bg-white/85 p-2 font-display font-semibold short:p-1 short:text-xs ${species === s ? 'border-grass-dark' : 'border-wood/30'}`}
            >
              <Snapshot subject={{ kind: 'pet', pet: { species: s, stage: 'baby', form: null, look: {} } }} px={96} alt="" className="w-[96px] short:w-14" />
              {t(`pet.species.${s}`)}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-4 short:gap-2">
        <PetNameField mayType={pets?.may_type ?? false} value={name} onChange={setName} error={problem} />
        <Button size="lg" disabled={busy} onClick={() => withName(() => onHatch(species, name))}>
          <Egg size={20} aria-hidden /> {t('pet.hatch')}
        </Button>
        </div>
        <p className="text-sm short:hidden">{t('pet.howToGrow')}</p>
      </Panel>
    )
  }

  const next = petNext(pet.stage, pet.points, level, gold)
  const personality = personalityOf(pet)
  const voice = t(`pet.voice.${personality}`, { returnObjects: true }) as string[]
  const favourite = BRANCHES.some((b) => pet.branches[b] > 0) ? BRANCHES.reduce((best, b) => (pet.branches[b] > pet.branches[best] ? b : best)) : null
  const date = (iso: string) => new Date(iso).toLocaleDateString(i18n.language)
  const branchTotal = BRANCHES.reduce((s, b) => s + pet.branches[b], 0)
  const petName = shownName(t, pet.name)
  const ownedFor = (slot: PetSlot) => CATALOGUE.filter((i) => i.slot === `pet_${slot}` && owned.has(i.id))

  return (
    // Phones held sideways: two panels per page (the pet and its growth, then souvenirs and dressing up).
    <Paged items={[0, ...(pets ? (pet.stage === 'adult' ? [5] : [1, 5]) : [1]), ...(souvenirs.length ? [2] : []), 3, 4]} perPage={short ? 2 : Infinity} label={petName} resetKey={pet.species} className="grid gap-5 md:grid-cols-2 short:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] short:gap-3">
      {(n) => (
        <Fragment key={n}>
          {n === 0 && (
            <Panel className="flex flex-col items-center gap-3 text-center">
              {/* Playing is just for fun: no points, no timers, nothing lost by not playing (brief, part 7). */}
              <div className="relative">
                <Snapshot key={played} subject={{ kind: 'pet', pet }} px={200} alt={petName} className={`w-[200px] short:w-28 tiny:w-20 ${played ? 'pet-hop' : ''}`} />
                {played > 0 && (
                  <p role="status" className="absolute -top-2 start-1/2 w-max max-w-48 -translate-x-1/2 rounded-2xl border-2 border-wood bg-white px-2 py-1 text-sm font-semibold shadow rtl:translate-x-1/2 short:text-xs">
                    {voice[played % voice.length]}
                  </p>
                )}
              </div>
              <p className="flex items-center gap-2 font-display text-2xl font-bold short:text-lg">
                {petName}
                {pets && (
                  <button type="button" aria-label={t('pet.rename')} title={t('pet.rename')} onClick={() => (setName(pet.name), setProblem(null), setRenaming(true))} className="grid size-9 place-items-center rounded-full border-2 border-wood/40 bg-white/80 text-wood-dark hover:border-wood short:size-8">
                    <Pencil size={16} aria-hidden />
                  </button>
                )}
              </p>
              <p className="font-semibold text-wood-dark short:text-sm">
                {t(`pet.species.${pet.species}`)} · {t(`pet.stage.${pet.stage}`)}
                {pet.form && ` · ${t(`pet.form.${pet.form}`)}`}
              </p>
              <p className="text-sm font-semibold short:text-xs">{t('pet.personalityLabel', { p: t(`pet.personality.${personality}`) })}</p>
              <div className="flex flex-wrap justify-center gap-2 short:gap-1.5">
                <Button variant="secondary" onClick={() => setPlayed((n) => n + 1)} className="short:min-h-9! short:px-2.5!">
                  <Heart size={18} aria-hidden /> {t('pet.play')}
                </Button>
                {pets && (
                  <Link to="/pet/skins" className={buttonClasses('primary', 'md', 'short:min-h-9! short:px-2.5!')}>
                    <Shirt size={18} aria-hidden /> {t('pet.skins')}
                  </Link>
                )}
              </div>
              <Modal open={renaming} onClose={() => setRenaming(false)} title={t('pet.rename')}>
                <div className="flex flex-col gap-4 text-start short:gap-2">
                  <PetNameField mayType={pets?.may_type ?? false} value={name} onChange={setName} error={problem} />
                  <Button disabled={busy} onClick={() => withName(() => (setRenaming(false), onRename?.(name)))}>
                    <Check size={18} aria-hidden /> {t('pet.saveName')}
                  </Button>
                </div>
              </Modal>
              <p className="text-sm short:hidden">{t('pet.howToGrow')}</p>
            </Panel>
          )}
          {n === 1 && (
            <Panel className="flex flex-col gap-4 short:grid short:grid-cols-2 short:items-start short:gap-x-3">
              <div className="flex flex-col gap-4 short:gap-1.5">
              {next.next ? (
                <>
                  <p className="font-display text-lg font-semibold short:text-base">{t('pet.points', { n: pet.points, need: next.points })}</p>
                  <ProgressBar value={pet.points / next.points} label={t('pet.points', { n: pet.points, need: next.points })} />
                  <ul className="flex flex-col gap-1 text-sm font-semibold short:gap-0 short:text-xs">
                    {(['points', 'level', 'gold'] as const).map((k) => {
                      const ok = !next.missing.includes(k)
                      return (
                        <li key={k} data-ok={ok} className={`flex items-center gap-2 ${ok ? 'text-grass-dark' : 'text-wood-dark/80'}`}>
                          {ok ? <Check size={16} aria-hidden /> : <X size={16} aria-hidden />} {t(`pet.need.${k}`, { n: next[k] })}
                        </li>
                      )
                    })}
                  </ul>
                  <Button size={short ? 'md' : 'lg'} disabled={busy || next.missing.length > 0} onClick={onEvolve}>
                    <Sparkles size={20} aria-hidden /> {t('pet.evolve', { stage: t(`pet.stage.${next.next}`) })}
                  </Button>
                </>
              ) : (
                <p className="font-display text-lg font-semibold">{t('pet.fullyGrown')}</p>
              )}
              </div>
              {pet.stage !== 'adult' && (
                <div className="flex flex-col gap-2 short:gap-1">
                  {BRANCHES.map((b) => (
                    <div key={b} className="flex items-center gap-2 text-sm font-semibold short:text-xs">
                      <span className="w-24 shrink-0 short:w-20">{t(`pet.branch.${b}`)}</span>
                      <ProgressBar thin value={branchTotal ? pet.branches[b] / branchTotal : 0} label={`${t(`pet.branch.${b}`)}: ${pet.branches[b]}`} className="h-4! flex-1 short:h-3!" />
                    </div>
                  ))}
                  <p className="text-sm font-bold text-path-dark short:text-xs">{t('pet.heading', { form: t(`pet.form.${petForm(pet.branches)}`) })}</p>
                </div>
              )}
            </Panel>
          )}
          {n === 5 && pets && <MyPetsPanel pet={pet} pets={pets} gold={gold} busy={busy} onSwitch={(s) => onSwitch?.(s)} onBuyEgg={(s, x) => onBuyEgg?.(s, x)} />}
          {n === 2 && (
            <Panel className="flex flex-col gap-2 md:col-span-2 short:col-span-1">
              <h2 className="font-display text-xl font-semibold">{t('pet.souvenirs', { n: souvenirs.length })}</h2>
              <Paged list items={souvenirs} perPage={short ? 3 : Infinity} label={t('pet.souvenirs', { n: souvenirs.length })} className="flex flex-col gap-1 text-sm short:text-xs">
                {(f) => (
                  <li key={f.id} className="rounded-lg bg-white/70 px-2 py-1">
                    <span className="me-1 text-xs font-bold text-path-dark">{t(`regions.${f.island}.name`)} ·</span>
                    {factText(f, i18n.language)}
                  </li>
                )}
              </Paged>
            </Panel>
          )}
          {n === 3 && (
            <Panel className="flex flex-col gap-3 md:col-span-2 short:col-span-1">
              <h2 className="font-display text-xl font-semibold">{t('pet.dress')}</h2>
              {SLOTS.every((s) => ownedFor(s).length === 0) && (
                <p className="text-sm">
                  {t('pet.noItems')}{' '}
                  <Link to="/shop" className="font-bold text-water-dark underline">
                    {t('shop.title')}
                  </Link>
                </p>
              )}
              {SLOTS.map((slot) =>
                ownedFor(slot).length === 0 ? null : (
                  <div key={slot} className="flex flex-wrap items-center gap-2">
                    <span className="w-20 font-semibold">{t(`pet.slot.${slot}`)}</span>
                    {ownedFor(slot).map((item) => {
                      const itemName = t(`character.opt.${item.id}`)
                      const wearing = pet.look[slot] === item.id
                      return (
                        <Button
                          key={item.id}
                          variant={wearing ? 'primary' : 'secondary'}
                          disabled={busy}
                          onClick={() => onDress(slot, wearing ? null : item.id)}
                          aria-label={t(wearing ? 'pet.takeOffItem' : 'pet.wearItem', { item: itemName })}
                        >
                          {wearing && <Check size={16} aria-hidden />} {itemName}
                        </Button>
                      )
                    })}
                  </div>
                ),
              )}
            </Panel>
          )}
          {n === 4 && (
            <Panel className="flex flex-col gap-2">
              <h2 className="font-display text-xl font-semibold short:text-base">{t('pet.memories')}</h2>
              <ul aria-label={t('pet.memories')} className="flex flex-col gap-1.5 text-sm font-semibold short:gap-1 short:text-xs">
                {pet.hatched_at && <li>{t('pet.hatchedOn', { date: date(pet.hatched_at) })}</li>}
                {pet.evolved_at && <li>{t('pet.grew', { date: date(pet.evolved_at) })}</li>}
                <li>{t('pet.souvenirsFound', { n: souvenirs.length })}</li>
                {favourite && <li>{t('pet.favourite', { branch: t(`pet.branch.${favourite}`) })}</li>}
              </ul>
            </Panel>
          )}
        </Fragment>
      )}
    </Paged>
  )
}

export function PetPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { session } = useSession()
  const uid = session?.user.id
  const progression = useProgression(uid)
  const pet = usePet(uid)
  const pets = useMyPets(uid)
  const owned = useOwnedItems(uid)
  const souvenirs = useQuery({
    queryKey: ['souvenirs', uid],
    enabled: Boolean(uid),
    queryFn: async () => {
      const { data, error } = await supabase!.rpc('my_souvenirs')
      if (error) throw error
      return data as Souvenir[]
    },
  })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ kind: 'error' | 'success'; text: string } | null>(null)
  const [evolving, setEvolving] = useState<Pet | null>(null) // the pet before it evolved, while the moment plays
  useAchievements(uid, celebrate) // "Pet Master" pops up here when the pet grows up

  async function run(action: () => Promise<unknown>, success?: (r: unknown) => string) {
    setBusy(true)
    setMessage(null)
    try {
      const r = await action()
      await Promise.all([queryClient.invalidateQueries({ queryKey: petKey(uid) }), queryClient.invalidateQueries({ queryKey: petsKey(uid) }), queryClient.invalidateQueries({ queryKey: ['progression', uid] })])
      const text = success?.(r)
      if (text) setMessage({ kind: 'success', text })
    } catch (e) {
      const m = (e as { message?: string }).message ?? ''
      const key = /pet points/i.test(m) ? 'points' : /reach level/i.test(m) ? 'level' : /enough gold/i.test(m) ? 'gold' : /different name|3 to 16|from the list/i.test(m) ? 'name' : 'failed'
      setMessage({ kind: 'error', text: t(`pet.errors.${key}`) })
    } finally {
      setBusy(false)
    }
  }

  const name = pet.data ? shownName(t, pet.data.name) : ''
  return (
    <main className="relative min-h-dvh short:flex short:h-dvh short:flex-col">
      <SceneBackdrop />
      <div className="relative mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6 short:min-h-0 short:flex-1 short:gap-2 short:py-2">
        <header className="flex flex-wrap items-center gap-3">
          <Link to="/world" aria-label={t('common.back')} className={buttonClasses('secondary', 'md', 'px-3!')}>
            <ArrowLeft size={18} className="rtl:rotate-180" aria-hidden />
          </Link>
          <h1 className="flex items-center gap-2 rounded-full bg-cream/90 px-4 py-1 text-2xl font-bold text-wood-dark short:py-0.5 short:text-lg">
            <PawPrint aria-hidden /> {t('pet.title')}
          </h1>
          <p className="ms-auto flex items-center gap-2 rounded-full bg-cream/90 px-4 py-1 font-display text-xl font-bold text-wood-dark">
            <Coins className="text-gold" aria-hidden /> {t('shop.yourGold', { n: progression.data?.gold ?? 0 })}
          </p>
        </header>
        {message && <FormMessage kind={message.kind}>{message.text}</FormMessage>}
        {/* Sideways phones: the panels shrink a little if a larger font or a short screen would cut them off. */}
        {progression.data && pet.data !== undefined && !pets.isLoading && (
          <FitToScreen className="short:flex-1">
          <PetView
            level={progression.data.level}
            gold={progression.data.gold}
            pet={pet.data}
            pets={pets.data}
            owned={owned.data ?? new Set()}
            busy={busy}
            souvenirs={souvenirs.data ?? []}
            onHatch={(s, n) => run(() => hatchPet(s, n), () => (playSfx('sparkle'), t('pet.hatched', { name: shownName(t, n) })))}
            onBuyEgg={(s, n) => run(() => buyPetEgg(s, n), () => (playSfx('sparkle'), t('pet.hatched', { name: shownName(t, n) })))}
            onSwitch={(s) => run(() => switchPet(s), () => (playSfx('sparkle'), ''))}
            onRename={(n) => run(() => renamePet(n))}
            onEvolve={() => {
              const before = pet.data!
              void run(evolvePet, () => {
                setEvolving(before)
                playSfx('levelup')
                void queryClient.invalidateQueries({ queryKey: achievementsKey(uid) })
                return t('pet.evolved', { name, fee: STEPS[before.stage === 'baby' ? 'young' : 'adult'].gold })
              })
            }}
            onDress={(slot, item) => run(() => dressPet(slot, item))}
          />
          </FitToScreen>
        )}
      </div>
      {/* Shown once the refreshed pet has its new stage. */}
      {evolving && pet.data && pet.data.stage !== evolving.stage && <EvolutionScene before={evolving} after={pet.data} onDone={() => setEvolving(null)} />}
      <AchievementToast />
    </main>
  )
}
