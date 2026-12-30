import { setAmbience, setMusicLevel, setMusicMood, unlockAudio, type Ambience } from './engine'
import { useAudioSettings } from './settings'
import { pagePath } from '../app/base'
import type { FestivalKind } from '../features/festival/festivalRules'
import { useGame } from '../game/store'
import { usePlace } from '../game/placeStore'
import type { Mood } from './theory'

const ISLAND_MOOD: Record<string, Mood> = { kampung: 'kampung', rainforest: 'rainforest', alpine: 'alpine', tech: 'tech', kingdom: 'kingdom', cozy: 'cozy' }
const ISLAND_AIR: Record<string, Ambience> = { kampung: 'birds', rainforest: 'river', alpine: 'wind', kingdom: 'birds', cozy: 'birds' }

// The first match wins; every other page plays the calm study mood.
const PAGE_MOOD: [RegExp, Mood][] = [
  [/^\/(welcome|explore|login|signup|reset-password|update-password|onboarding)?$/, 'title'],
  [/^\/(home|character|friends|journal)$/, 'home'],
  [/^\/(shop|pet\/skins)$/, 'shop'],
  [/^\/pet$/, 'pet'],
  [/^\/(cyber(\/control)?|verify.*)$/, 'cyber'],
  [/^\/cyber\//, 'mission'],
  [/^\/(arena|duel\/.*)$/, 'arena'],
]

/** What is happening on the page now. A duel is `reading` while its question or answer is on screen. */
export type Now = { battle?: boolean; boss?: boolean; finisher?: boolean; festival?: FestivalKind | null; duel?: 'fighting' | 'reading' | null }

/**
 * Which music plays where (decision #91): each island, page, fight and festival has its own. While a question is being
 * read it plays at half volume, so the question stays the focus; the blows and cutscenes between them get it all.
 */
export function musicFor(path: string, islandTheme: string, now: Now = {}): { mood: Mood; level: number } {
  if (path === '/world') {
    if (now.boss) return { mood: 'boss', level: 0.5 }
    if (now.battle) return { mood: 'battle', level: now.finisher ? 1 : 0.5 }
    if (now.festival) return { mood: now.festival === 'school_holiday' ? 'holiday' : now.festival, level: 1 }
    return { mood: ISLAND_MOOD[islandTheme] ?? 'kampung', level: 1 }
  }
  if (now.duel && path.startsWith('/duel/')) return { mood: 'duel', level: now.duel === 'reading' ? 0.5 : 1 }
  const mood = PAGE_MOOD.find(([page]) => page.test(path))?.[1] ?? 'study'
  return { mood, level: mood === 'mission' ? 0.5 : 1 }
}

/** The quiet sound of a place under its music: birds, a river, wind, rain while it rains, the arena's crowd. */
export function ambienceFor(path: string, islandTheme: string, raining: boolean): Ambience | null {
  if (/^\/(arena|duel\/.*)$/.test(path)) return 'crowd'
  if (path !== '/world') return null
  return raining ? 'rain' : (ISLAND_AIR[islandTheme] ?? null)
}

// ---------------------------------------------------------------------------------------------------------------
// Runtime: follow the page, the island and open panels; start on the first tap (browsers need one).
// ---------------------------------------------------------------------------------------------------------------

export const PLACE_THEME: Record<string, string> = {
  greenhaven: 'kampung',
  science_island: 'rainforest',
  mathematics_mountains: 'alpine',
  technology_city: 'tech',
  language_kingdom: 'kingdom',
  my_island: 'cozy',
}
let speaking = false
let raining = false
let festival: FestivalKind | null = null
let duel: Now['duel'] = null

/** While a word is spoken in the Language Hall the music steps back further. */
export function setSpeaking(on: boolean) {
  speaking = on
  update()
}

/** Rain is falling on the island (src/world3d/WeatherFx). */
export function setRaining(on: boolean) {
  raining = on
  update()
}

/** The festival whose decorations stand on this island (src/world3d/World3D). */
export function setFestivalMusic(kind: FestivalKind | null) {
  festival = kind
  update()
}

/** What the duel on screen is doing, or null before and after its fight (src/features/duels/DuelPage). */
export function setDuelMusic(state: Now['duel']) {
  duel = state
  update()
}

let path = '/'
let started = false
let due = false
/** Once everything that changed together has changed: a page's old state is cleared before its new one is set. */
function update() {
  if (due) return
  due = true
  queueMicrotask(() => {
    due = false
    apply()
  })
}
function apply() {
  if (!started || useAudioSettings.getState().muted) return
  const g = useGame.getState()
  const theme = PLACE_THEME[usePlace.getState().place] ?? 'kampung'
  void setAmbience(ambienceFor(path, theme, raining))
  const { mood, level } = musicFor(path, theme, { battle: Boolean(g.battle), boss: Boolean(g.boss), finisher: Boolean(g.finisher), festival, duel })
  const target = speaking ? Math.min(level, 0.2) : level
  // The game store changes every frame or so: only touch the audio when something it cares about changed.
  if (mood === last.mood && target === last.level) return
  last = { mood, level: target }
  void setMusicMood(mood)
  setMusicLevel(target)
}
let last: { mood: Mood | null; level: number } = { mood: null, level: -1 }

export function startMusicDirector(router: { state: { location: { pathname: string } }; subscribe: (fn: (s: { location: { pathname: string } }) => void) => unknown }) {
  path = pagePath(router.state.location.pathname)
  router.subscribe((s) => {
    path = pagePath(s.location.pathname)
    update()
  })
  useGame.subscribe(update)
  usePlace.subscribe(update)
  useAudioSettings.subscribe(update)
  const first = () => {
    started = true
    unlockAudio()
    update()
  }
  window.addEventListener('pointerdown', first)
  window.addEventListener('keydown', first)
}
