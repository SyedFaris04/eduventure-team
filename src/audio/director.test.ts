import { beforeEach, expect, it, vi } from 'vitest'

const heard = vi.hoisted(() => ({ moods: [] as string[], air: [] as (string | null)[], level: 0 }))
vi.mock('./engine', () => ({
  unlockAudio: () => undefined,
  setMusicMood: (m: string) => void heard.moods.push(m),
  setMusicLevel: (l: number) => void (heard.level = l),
  setAmbience: (a: string | null) => void heard.air.push(a),
}))
import { setDuelMusic, setRaining, startMusicDirector } from './director'
import { useAudioSettings } from './settings'

const settled = () => new Promise((r) => setTimeout(r))
const go = { to: (_: string) => {} }

beforeEach(async () => {
  useAudioSettings.getState().set({ muted: false })
  startMusicDirector({
    state: { location: { pathname: '/duel/1' } },
    subscribe: (fn) => (go.to = (pathname) => fn({ location: { pathname } })),
  })
  window.dispatchEvent(new Event('pointerdown'))
  await settled()
})

it('a fight keeps one tune from round to round, getting louder for the blows', async () => {
  setDuelMusic('reading')
  await settled()
  expect(heard).toMatchObject({ level: 0.5 })
  const before = heard.moods.length
  // React clears the old state before it sets the new one.
  setDuelMusic(null)
  setDuelMusic('fighting')
  await settled()
  expect(heard.moods.slice(before - 1).every((m) => m === 'duel')).toBe(true)
  expect(heard.level).toBe(1)
  expect(heard.air.at(-1)).toBe('crowd')
})

it('rain is heard on an island and stops at the door', async () => {
  go.to('/world')
  setRaining(true)
  await settled()
  expect(heard.air.at(-1)).toBe('rain')
  go.to('/home')
  await settled()
  expect(heard.air.at(-1)).toBeNull()
  expect(heard.moods.at(-1)).toBe('home')
})
