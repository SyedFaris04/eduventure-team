import { create } from 'zustand'
import type { Prompt } from '../../game/store'

/** The first adventure's tips, in the order a new player meets them (brief, part 2, step 4). */
export const TIPS = ['move', 'camera', 'talk', 'fight', 'harvest'] as const
export type TipId = (typeof TIPS)[number]

// Per device on purpose: a phone and a laptop have different controls, so each teaches its own once.
const KEY = 'eduventure-team.tips'
function load(): Set<TipId> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as TipId[])
  } catch {
    return new Set()
  }
}

export const useTips = create<{ seen: Set<TipId> }>(() => ({ seen: load() }))

/** Marks tips as learnt, here and on this device. */
export function seeTip(...ids: TipId[]) {
  const before = useTips.getState().seen
  if (ids.every((id) => before.has(id))) return
  const seen = new Set([...before, ...ids])
  useTips.setState({ seen })
  try {
    localStorage.setItem(KEY, JSON.stringify([...seen]))
  } catch {
    // private mode or storage blocked: the tips just come back next visit
  }
}

export const skipTips = () => seeTip(...TIPS)

type Moment = { seen: Set<TipId>; tutorial: boolean; supplies: boolean; prompt: Prompt['kind'] | null; paused: boolean }

/**
 * The tip to show now, or none. `tutorial`: the first quest isn't done; `supplies`: Nori's errand is on (the first
 * harvest). Nothing shows over an open panel, and a tip about the button the player can press now comes first.
 */
export function nextTip({ seen, tutorial, supplies, prompt, paused }: Moment): TipId | null {
  if (paused) return null
  if (supplies && prompt === 'harvest' && !seen.has('harvest')) return 'harvest'
  if (!tutorial) return null
  if (prompt === 'npc' && !seen.has('talk')) return 'talk'
  if (prompt === 'monster' && !seen.has('fight')) return 'fight'
  if (!seen.has('move')) return 'move'
  if (!seen.has('camera')) return 'camera'
  return null
}
