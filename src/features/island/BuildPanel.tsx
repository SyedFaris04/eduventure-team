import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Check, Hammer, Lock, Move, RotateCw, Trash2, Users } from 'lucide-react'
import { VisitorsPanel } from '../visits/VisitorsPanel'
import { buttonClasses } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { useGame } from '../../game/store'
import type { Material } from '../../game/map'
import { Snapshot } from '../../world3d/SnapshotImage'
import { useSession } from '../authentication/useSession'
import { useProgression } from '../character/useCharacter'
import { materialsKey, useMaterials, type Materials, type MyMaterials } from '../harvest/harvestApi'
import { MATERIAL_ICON } from '../harvest/materialIcons'
import { IslandError, islandKey, moveItem, placeItem, removeItem, useIslandItems, useWonBosses } from './islandApi'
import { UNREACHABLE, useAchievements } from '../journal/achievements'
import { blocksHero, CATEGORIES, centredAt, fits, footprint, ITEM, ITEMS, type Category, type Placed } from './rules'

const CLOSED = { open: false, item: null, rot: 0, mode: 'place' as const, moving: null }

/** The item covering a tile, if any. */
const itemAt = (items: Placed[], x: number, y: number) => items.find((p) => ITEM[p.item] && footprint(ITEM[p.item], p.x, p.y, p.rot).includes(`${x},${y}`))

/**
 * Build mode on My island: pick an item, tap the island to place it (turned with Turn), or Move / Remove what is there.
 * The server checks every placement; this predicts with the same rules so a red ghost never costs anything.
 */
export function BuildPanel() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const uid = useSession().session?.user.id
  const build = useGame((s) => s.build)
  const tapReq = useGame((s) => s.buildTap)
  const items = useIslandItems(uid).data ?? []
  const level = useProgression(uid).data?.level ?? 1
  const [visitors, setVisitors] = useState(false)
  const won = useWonBosses(uid).data
  const earned = new Set(useAchievements(uid).data?.filter((a) => a.earned_at).map((a) => a.id))
  const materials = useMaterials(uid).data?.materials
  const [tab, setTab] = useState<Category>('house')
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null)
  const busy = useRef(false)
  const seen = useRef(useGame.getState().buildTap?.seq)
  const set = (patch: Partial<typeof build>) => useGame.setState((s) => ({ build: { ...s.build, ...patch } }))

  // Leaving the island (or the world) closes build mode.
  useEffect(() => () => useGame.setState({ build: CLOSED, buildTap: null, buildHover: null }), [])

  const say = (key: string, ok: boolean, opts: Record<string, unknown> = {}) => setMessage({ text: t(key, opts), ok })
  const fail = (e: unknown) => say(e instanceof IslandError ? e.message : 'island.generic', false, { n: e instanceof IslandError ? e.level : undefined })
  const setItems = (f: (list: Placed[]) => Placed[]) => queryClient.setQueryData(islandKey(uid), (list: Placed[] | undefined) => f(list ?? []))
  const setMaterials = (m: Materials) => queryClient.setQueryData(materialsKey(uid), (old: MyMaterials | undefined) => ({ tools: old?.tools ?? [], materials: m }))

  useEffect(() => {
    if (!tapReq || tapReq.seq === seen.current) return
    seen.current = tapReq.seq
    const b = useGame.getState().build
    if (!b.open || busy.current) return
    const run = async (work: () => Promise<void>) => {
      busy.current = true
      try {
        await work()
      } catch (e) {
        fail(e)
      } finally {
        busy.current = false
      }
    }
    if (b.mode === 'remove') {
      const hit = itemAt(items, tapReq.x, tapReq.y)
      if (!hit) return
      void run(async () => {
        const r = await removeItem(hit.id)
        setItems((list) => list.filter((p) => p.id !== hit.id))
        setMaterials(r.materials)
        say('island.removed', true)
      })
      return
    }
    if (b.mode === 'move' && b.moving === null) {
      const hit = itemAt(items, tapReq.x, tapReq.y)
      if (hit) set({ moving: hit.id, rot: hit.rot })
      return
    }
    const id = b.mode === 'move' ? items.find((p) => p.id === b.moving)?.item : b.item
    if (!id) return
    const at = centredAt(ITEM[id], tapReq.x, tapReq.y, b.rot)
    if (!fits(items, id, at.x, at.y, b.rot, b.mode === 'move' ? (b.moving ?? undefined) : undefined)) {
      say('island.notFit', false)
      return
    }
    if (blocksHero(id, at.x, at.y, b.rot, useGame.getState().player)) {
      say('island.heroInTheWay', false)
      return
    }
    if (b.mode === 'move') {
      const movingId = b.moving!
      void run(async () => {
        const r = await moveItem(movingId, at.x, at.y, b.rot)
        setItems((list) => list.map((p) => (p.id === movingId ? r.item : p)))
        set({ moving: null })
        useGame.setState({ buildTap: null }) // the ghost leaves the spot (on phones it would turn red over the new item)
        say('island.moved', true)
      })
      return
    }
    void run(async () => {
      const r = await placeItem(id, at.x, at.y, b.rot)
      setItems((list) => [...list, r.item])
      setMaterials(r.materials)
      useGame.setState({ buildTap: null })
      say('island.placed', true)
    })
    // Each tap (its seq) is handled once.
  }, [tapReq?.seq]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!build.open)
    return (
      <div className="pointer-events-auto absolute end-5 bottom-24 z-20 flex gap-2">
        {/* Who may visit, the code to share and the visitor board (decision #67). */}
        <button type="button" onClick={() => setVisitors(true)} className={buttonClasses('secondary', 'md', 'px-3!')}>
          <Users size={20} aria-hidden /> {t('visits.open')}
        </button>
        <button type="button" onClick={() => useGame.setState({ build: { ...CLOSED, open: true } })} className={buttonClasses('primary', 'md')}>
          <Hammer size={20} aria-hidden /> {t('island.build')}
        </button>
        <Modal open={visitors} onClose={() => setVisitors(false)} title={t('visits.title')}>
          {visitors && <VisitorsPanel />}
        </Modal>
      </div>
    )

  const hint = build.mode === 'remove' ? 'island.removeHint' : build.mode === 'move' ? 'island.moveHint' : 'island.pick'
  const tool = (mode: 'move' | 'remove', Icon: typeof Move, label: string) => (
    <button type="button" aria-pressed={build.mode === mode} onClick={() => set({ mode: build.mode === mode ? 'place' : mode, item: null, moving: null })} className={buttonClasses(build.mode === mode ? 'primary' : 'secondary', 'md', 'short:min-h-9 px-3!')}>
      <Icon size={18} aria-hidden /> {label}
    </button>
  )

  return (
    <section aria-label={t('island.build')} className="pointer-events-auto absolute inset-x-2 bottom-2 z-20 flex max-h-[55%] flex-col gap-1.5 rounded-2xl border-[3px] border-wood bg-cream/95 p-2 shadow-[0_4px_0_var(--color-wood-dark)] short:gap-1 short:p-1.5">
      <div role="tablist" className="flex gap-1 overflow-x-auto">
        {CATEGORIES.map((c) => (
          <button key={c} role="tab" type="button" aria-selected={tab === c} onClick={() => setTab(c)} className={`shrink-0 rounded-full border-2 px-3 py-0.5 text-sm font-bold whitespace-nowrap short:px-2 short:py-0 short:text-xs ${tab === c ? 'border-wood-dark bg-gold' : 'border-wood/40 bg-white'}`}>
            {t(`island.category.${c}`)}
          </button>
        ))}
      </div>
      <ul className="flex min-h-0 gap-1.5 overflow-x-auto pb-1">
        {ITEMS.filter((i) => i.category === tab && !(i.achievement && UNREACHABLE.has(i.achievement) && !earned.has(i.achievement))).map((i) => {
          // A trophy needs its boss beaten and stands once (the server checks both, decision #64).
          const needsBoss = i.boss !== undefined && !won?.has(i.boss)
          const needsMilestone = i.achievement !== undefined && !earned.has(i.achievement)
          const onIsland = (i.boss !== undefined || i.achievement !== undefined) && items.some((p) => p.item === i.id)
          const locked = i.level > level || needsBoss || needsMilestone || onIsland
          const chosen = build.mode === 'place' && build.item === i.id
          return (
            <li key={i.id} className="shrink-0">
              <button
                type="button"
                disabled={locked}
                aria-pressed={chosen}
                onClick={() => set({ item: i.id, mode: 'place', moving: null })}
                className={`flex w-24 flex-col items-center rounded-xl border-[3px] p-1 text-center disabled:opacity-60 short:w-[4.5rem] short:border-2 short:p-0.5 ${chosen ? 'border-wood-dark bg-gold/50' : 'border-wood/30 bg-white'}`}
              >
                <Snapshot subject={{ kind: 'islandItem', id: i.id }} px={88} alt="" className="size-11 short:size-7" />
                <span className="line-clamp-1 text-xs font-bold short:text-[11px]">{t(`island.item.${i.id}`)}</span>
                {onIsland ? (
                  <span className="text-[11px] font-bold text-grass-dark">{t('island.onIsland')}</span>
                ) : needsMilestone ? (
                  <span className="flex items-center gap-0.5 text-[11px] leading-tight font-bold text-wood-dark">
                    <Lock size={11} className="shrink-0" aria-hidden /> {t('island.needAchievement', { name: t(`achievements.${i.achievement}.name`) })}
                  </span>
                ) : needsBoss ? (
                  <span className="flex items-center gap-0.5 text-[11px] leading-tight font-bold text-wood-dark">
                    <Lock size={11} className="shrink-0" aria-hidden /> {t('island.needBoss', { name: t(i.boss === 'guardian' ? 'boss.name' : `bosses.${i.boss}.name`) })}
                  </span>
                ) : locked ? (
                  <span className="flex items-center gap-0.5 text-[11px] font-bold text-wood-dark">
                    <Lock size={11} aria-hidden /> {t('island.level', { n: i.level })}
                  </span>
                ) : (
                  <span className="flex flex-wrap justify-center gap-1 text-[11px] font-bold">
                    {(Object.entries(i.cost) as [Material, number][]).map(([m, n]) => {
                      const Icon = MATERIAL_ICON[m]
                      return (
                        <span key={m} className={`flex items-center ${(materials?.[m] ?? 0) < n ? 'text-danger' : 'text-wood-dark'}`}>
                          <Icon size={11} aria-hidden /> {n}
                          <span className="sr-only">{t(`harvest.material.${m}`)}</span>
                        </span>
                      )
                    })}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={() => set({ rot: (build.rot + 1) % 4 })} className={buttonClasses('secondary', 'md', 'short:min-h-9 px-3!')}>
          <RotateCw size={18} aria-hidden /> {t('island.turn')}
        </button>
        {tool('move', Move, t('island.move'))}
        {tool('remove', Trash2, t('island.remove'))}
        <p role="status" className={`min-w-0 flex-1 truncate text-xs font-semibold ${message ? (message.ok ? 'text-grass-dark' : 'text-danger') : 'text-wood-dark'}`}>
          {message ? message.text : t(hint)}
        </p>
        <button type="button" onClick={() => useGame.setState({ build: CLOSED, buildHover: null })} className={buttonClasses('primary', 'md', 'short:min-h-9 px-3!')}>
          <Check size={18} aria-hidden /> {t('island.done')}
        </button>
      </div>
    </section>
  )
}
