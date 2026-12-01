import type { CSSProperties } from 'react'
import { create } from 'zustand'

/** The on-screen controls a player can move and resize (decision #79). The hero card and panels stay put. */
export const CONTROL_IDS = ['joystick', 'action', 'emote', 'map', 'home', 'settings', 'pet'] as const
export type ControlId = (typeof CONTROL_IDS)[number]
/** A moved control: its centre as a share of the screen (0–1 from the top-left), its size and its opacity. */
export type Spot = { x: number; y: number; size: number; opacity: number }
export type Layout = Partial<Record<ControlId, Spot>>
/** `stick`: joystick sensitivity (full speed after 1/stick of the usual push). `turn`: camera turning speed. */
export type ControlSettings = { layout: Layout; stick: number; turn: number }

export const SIZE = [0.5, 1.5] as const
export const OPACITY = [0.3, 1] as const
export const STICK = [0.75, 2] as const
export const TURN = [0.5, 2] as const
const KEY = 'eduventure-team.controls'
const DEFAULT: ControlSettings = { layout: {}, stick: 1, turn: 1 }

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v))
const pct = (v: number) => `${Number((v * 100).toFixed(3))}%`
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Saved data from storage is untrusted: keep real controls only, on screen and within the limits. */
export function tidyControls(raw: unknown): ControlSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const saved = (r.layout && typeof r.layout === 'object' ? r.layout : {}) as Record<string, Partial<Spot>>
  const layout: Layout = {}
  for (const id of CONTROL_IDS) {
    const s = saved[id]
    if (!s || !num(s.x) || !num(s.y) || !num(s.size) || !num(s.opacity)) continue
    layout[id] = { x: clamp(s.x, [0, 1]), y: clamp(s.y, [0, 1]), size: clamp(s.size, SIZE), opacity: clamp(s.opacity, OPACITY) }
  }
  return { layout, stick: num(r.stick) ? clamp(r.stick, STICK) : 1, turn: num(r.turn) ? clamp(r.turn, TURN) : 1 }
}

/** This device's layout (a phone and a tablet can differ). Broken or blocked storage gives the default. */
export function loadControls(): ControlSettings {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? tidyControls(JSON.parse(raw)) : DEFAULT
  } catch {
    return DEFAULT
  }
}

type Store = ControlSettings & {
  /** The layout being edited; the controls show it while the editor is open. */
  draft: Layout | null
  save: (patch: Partial<ControlSettings>) => void
}

export const useControls = create<Store>((set, get) => ({
  ...loadControls(),
  draft: null,
  save: (patch) => {
    const next = tidyControls({ layout: get().layout, stick: get().stick, turn: get().turn, ...patch })
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // Private mode or blocked storage: the layout lasts this visit.
    }
    set(next)
  },
}))

/** Places a moved control by its centre. Inline values beat the control's own position classes. */
export const spotStyle = (s: Spot): CSSProperties => ({
  left: pct(s.x),
  top: pct(s.y),
  right: 'auto',
  bottom: 'auto',
  translate: '-50% -50%',
  scale: String(s.size),
  opacity: s.opacity,
})

/** The joystick's thumb area (42% × 55% of the screen, as in the corner) centred on its spot, kept on screen. */
export function stickZone(s: Spot): { zone: CSSProperties; pad: CSSProperties } {
  const left = clamp(s.x - 0.21, [0, 0.58])
  const top = clamp(s.y - 0.275, [0, 0.45])
  return {
    zone: { left: pct(left), top: pct(top), width: '42%', height: '55%', right: 'auto', bottom: 'auto' },
    pad: { left: pct((s.x - left) / 0.42), top: pct((s.y - top) / 0.55), translate: '-50% -50%', scale: String(s.size), opacity: s.opacity },
  }
}

/** A control's spot: the draft while editing, otherwise the saved one (none means its usual place). */
export const useSpot = (id: ControlId) => useControls((s) => (s.draft ?? s.layout)[id])

/** A control's position: `cls` is its own position classes, or none once the player has moved it (`props` place it). */
export function placed(id: ControlId, spot: Spot | undefined, positionClasses: string) {
  return { cls: spot ? '' : positionClasses, props: { 'data-control': id, style: spot && spotStyle(spot) } }
}
