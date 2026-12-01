import type { BuildingId } from './buildings'
import { create } from 'zustand'
import type { Point } from './iso'
import { PLACES, type PlaceId } from './places'
import type { Placed } from '../features/island/rules'

/** Someone else's My island being visited (decision #67): read-only, gone on reload or when leaving. */
export type Visit = { code: string; name: string | null; items: Placed[]; buildings?: { id: BuildingId; level: number }[] }

const KEY = 'eduventure-team.place'

/** The remembered place, or Greenhaven for anything unknown, unbuilt or unreadable. */
export function loadPlace(): PlaceId {
  try {
    const v = localStorage.getItem(KEY) as PlaceId | null
    if (v && v in PLACES && PLACES[v].built) return v
  } catch {
    // storage blocked: start at the hub
  }
  return 'greenhaven'
}

/** Where the player is. `arriving` means they came by boat, so they start on the jetty. */
export const usePlace = create<{ place: PlaceId; arriving: boolean; resumeAt: Point | null; visiting: Visit | null }>(() => ({ place: loadPlace(), arriving: loadPlace() !== 'greenhaven', resumeAt: null, visiting: null }))

// Development builds only: lets automated tests see which place is showing.
if (import.meta.env.DEV) (window as unknown as { __place: typeof usePlace }).__place = usePlace

export function setPlace(place: PlaceId) {
  try {
    localStorage.setItem(KEY, place)
  } catch {
    // not remembered across reloads; still travel now
  }
  usePlace.setState({ place, arriving: true, resumeAt: null })
}
