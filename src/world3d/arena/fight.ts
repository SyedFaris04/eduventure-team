import type { Cut, Side, Style } from './cuts'

/**
 * The fight as the 3D scene sees it, updated once per frame before anything else reads it (kept outside React, so a
 * cutscene never re-renders the page).
 */
export type Fight = {
  cut: Cut | null
  /** Real milliseconds into the cutscene (or on guard, since it ended). */
  t: number
  /** The scene's own clock, for fires, crowds and breathing. */
  now: number
  style: Record<Side, { style: Style; colour: string }>
}
