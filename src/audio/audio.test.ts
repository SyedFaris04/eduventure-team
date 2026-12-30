import { beforeEach, describe, expect, it } from 'vitest'
import { FESTIVAL_KINDS } from '../features/festival/festivalRules'
import { ambienceFor, musicFor, PLACE_THEME } from './director'
import { barNotes, midiToHz, MOODS, type Mood } from './theory'
import { SFX, SFX_NAMES } from './sfx'
import { loadAudioSettings, useAudioSettings } from './settings'

const seeded = (seed = 7) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

describe('music theory', () => {
  it('A4 is 440 Hz', () => {
    expect(midiToHz(69)).toBeCloseTo(440, 6)
    expect(midiToHz(81)).toBeCloseTo(880, 6)
  })

  it('every mood plays only notes from its own scale, inside the bar', () => {
    for (const mood of Object.keys(MOODS) as Mood[]) {
      const m = MOODS[mood]
      const inScale = (midi: number) => m.scale.includes((((midi - m.root) % 12) + 12) % 12)
      for (let bar = 0; bar < 8; bar++) {
        const notes = barNotes(mood, bar, seeded(bar + 1))
        expect(notes.length, mood).toBeGreaterThan(2)
        for (const n of notes) {
          expect(inScale(n.midi), `${mood} bar ${bar} midi ${n.midi}`).toBe(true)
          expect(n.at).toBeGreaterThanOrEqual(0)
          expect(n.at).toBeLessThan(4)
          expect(n.dur).toBeGreaterThan(0)
        }
      }
    }
  })

  it('is gentle: slow tempo, melody in a comfortable range', () => {
    for (const mood of Object.keys(MOODS) as Mood[]) {
      expect(MOODS[mood].bpm).toBeLessThanOrEqual(84)
      const lead = [0, 1, 2, 3].flatMap((b) => barNotes(mood, b, seeded(3))).filter((n) => n.voice === 'lead')
      for (const n of lead) {
        expect(n.midi).toBeGreaterThanOrEqual(60)
        expect(n.midi).toBeLessThanOrEqual(88)
      }
    }
  })

  it('the same seed gives the same bar', () => {
    expect(barNotes('kampung', 2, seeded(5))).toEqual(barNotes('kampung', 2, seeded(5)))
  })
})

describe('sound effects', () => {
  it('every effect is short and quiet', () => {
    for (const name of SFX_NAMES) {
      const parts = SFX[name]
      expect(parts.length, name).toBeGreaterThan(0)
      for (const p of parts) {
        expect(p.at + p.dur, name).toBeLessThanOrEqual(1.6)
        expect(p.gain, name).toBeLessThanOrEqual(0.3)
      }
    }
  })

  it('a wrong answer sounds soft, never harsh', () => {
    for (const p of SFX.wrong) expect(['sawtooth', 'square']).not.toContain(p.type as string)
  })
})

describe('audio settings', () => {
  beforeEach(() => {
    localStorage.clear()
    useAudioSettings.getState().set({ muted: true, music: 0.35, effects: 0.7 })
  })

  it('defaults to muted until the player turns sound on, with gentle volumes', () => {
    localStorage.clear()
    expect(loadAudioSettings()).toEqual({ muted: true, music: 0.35, effects: 0.7 })
  })

  it('keeps the old sound switch and saves volumes in range', () => {
    localStorage.clear()
    localStorage.setItem('eduventure-team.sound', 'on')
    expect(loadAudioSettings().muted).toBe(false)
    useAudioSettings.getState().set({ music: 2, effects: -1 })
    expect(useAudioSettings.getState()).toMatchObject({ music: 1, effects: 0 })
    expect(loadAudioSettings()).toMatchObject({ music: 1, effects: 0 })
  })
})

describe('which music plays where', () => {
  it('islands have their own mood; battles and bosses take over, softer while a question is read', () => {
    expect(musicFor('/world', 'kampung')).toEqual({ mood: 'kampung', level: 1 })
    expect(musicFor('/world', PLACE_THEME.my_island)).toEqual({ mood: 'cozy', level: 1 })
    expect(musicFor('/world', 'tech', { battle: true })).toEqual({ mood: 'battle', level: 0.5 })
    expect(musicFor('/world', 'tech', { battle: true, finisher: true })).toEqual({ mood: 'battle', level: 1 })
    expect(musicFor('/world', 'tech', { boss: true })).toEqual({ mood: 'boss', level: 0.5 })
  })

  it('a festival has its own music on the decorated island, but not over a battle', () => {
    for (const kind of FESTIVAL_KINDS) expect(musicFor('/world', 'kampung', { festival: kind }).mood).toBe(kind === 'school_holiday' ? 'holiday' : kind)
    expect(musicFor('/world', 'kampung', { festival: 'raya', battle: true }).mood).toBe('battle')
  })

  it('every page has music that suits it', () => {
    const moods = { '/': 'title', '/welcome': 'title', '/login': 'title', '/onboarding': 'title', '/home': 'home', '/character': 'home', '/friends': 'home', '/shop': 'shop', '/pet/skins': 'shop', '/pet': 'pet', '/cyber': 'cyber', '/cyber/control': 'cyber', '/arena': 'arena', '/library': 'study', '/learning': 'study', '/teacher': 'study' }
    for (const [path, mood] of Object.entries(moods)) expect(musicFor(path, 'kampung'), path).toEqual({ mood, level: 1 })
    expect(musicFor('/cyber/m1-phish', 'kampung')).toEqual({ mood: 'mission', level: 0.5 })
  })

  it('a duel: the arena theme while waiting and after, the fight at full, softer while a question is read', () => {
    expect(musicFor('/duel/abc', 'kampung')).toEqual({ mood: 'arena', level: 1 })
    expect(musicFor('/duel/abc', 'kampung', { duel: 'fighting' })).toEqual({ mood: 'duel', level: 1 })
    expect(musicFor('/duel/abc', 'kampung', { duel: 'reading' })).toEqual({ mood: 'duel', level: 0.5 })
  })

  it('the air of a place: the arena crowd, rain while it rains, and each island its own', () => {
    expect(ambienceFor('/arena', 'kampung', false)).toBe('crowd')
    expect(ambienceFor('/duel/abc', 'kampung', true)).toBe('crowd')
    expect(ambienceFor('/world', 'kampung', false)).toBe('birds')
    expect(ambienceFor('/world', 'rainforest', false)).toBe('river')
    expect(ambienceFor('/world', 'alpine', false)).toBe('wind')
    expect(ambienceFor('/world', 'tech', false)).toBeNull()
    expect(ambienceFor('/world', 'tech', true)).toBe('rain')
    expect(ambienceFor('/home', 'kampung', true)).toBeNull()
  })
})
