import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SFX, SFX_NAMES } from './sfx'
import { useAudioSettings } from './settings'

// A minimal Web Audio stand-in: enough for the engine to run, counting the oscillators the code music starts.
let oscillators = 0
const param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} })
const node = () => ({ gain: param(), frequency: param(), detune: param(), delayTime: param(), Q: param(), connect: (n: unknown) => n, disconnect() {}, start() {}, stop() {} })
class FakeContext {
  static last: FakeContext | null = null
  constructor() { FakeContext.last = this }
  state = 'running'
  currentTime = 0
  sampleRate = 44100
  destination = node()
  createGain = node
  createDelay = node
  createBiquadFilter = node
  createBufferSource = node
  createMediaElementSource = node
  createOscillator = () => (oscillators++, node())
  createBuffer = () => ({ getChannelData: () => new Float32Array(8) })
  resume = () => ((this.state = 'running'), Promise.resolve())
  suspend = () => ((this.state = 'suspended'), Promise.resolve())
  decodeAudioData = () => Promise.resolve({})
}

beforeEach(() => {
  oscillators = 0
  vi.resetModules()
  vi.stubGlobal('AudioContext', FakeContext)
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(['music-study.mp3']))))
  useAudioSettings.getState().set({ muted: false })
})
afterEach(() => vi.unstubAllGlobals())

describe('recorded music', () => {
  it('falls back to the code music when the browser refuses to play the file', async () => {
    vi.stubGlobal('Audio', class { loop = false; play = () => Promise.reject(new Error('NotAllowedError')); pause() {}; addEventListener() {} })
    const { setMusicMood } = await import('./engine')
    await setMusicMood('study')
    await vi.waitFor(() => expect(oscillators).toBeGreaterThan(0), { timeout: 2000 })
  })

  it('falls back to the code music when the file fails to load', async () => {
    const els: { fire: () => void }[] = []
    vi.stubGlobal('Audio', class {
      loop = false
      onError = () => {}
      constructor() { els.push({ fire: () => this.onError() }) }
      play = () => Promise.resolve()
      pause() {}
      addEventListener(type: string, fn: () => void) { if (type === 'error') this.onError = fn }
    })
    const { setMusicMood } = await import('./engine')
    await setMusicMood('study')
    expect(els).toHaveLength(1)
    els[0].fire()
    await vi.waitFor(() => expect(oscillators).toBeGreaterThan(0), { timeout: 2000 })
  })
})

describe('coming back to a place', () => {
  it('goes on with its tune from where it stopped, but a battle always starts from the top', async () => {
    const els: { src: string; currentTime: number }[] = []
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(['music-kampung.mp3', 'music-battle.mp3']))))
    vi.stubGlobal('Audio', class { loop = false; currentTime = 0; constructor(public src: string) { els.push(this) } play = () => Promise.resolve(); pause() {}; addEventListener() {} })
    const { setMusicMood } = await import('./engine')
    await setMusicMood('kampung')
    els[0].currentTime = 30
    await setMusicMood('battle')
    els[1].currentTime = 12
    await setMusicMood('kampung')
    await setMusicMood('battle')
    expect(els.map((e) => [e.src.match(/music-([a-z]+)/)![1], e.currentTime])).toEqual([['kampung', 30], ['battle', 12], ['kampung', 30], ['battle', 0]])
  })
})

describe('ambience', () => {
  it('loops one recording at a time, and a slow download never starts after the player has left', async () => {
    const loops: { loop: boolean; started: boolean; stopped: boolean }[] = []
    vi.stubGlobal('AudioContext', class extends FakeContext {
      createBufferSource = () => {
        const s = { ...node(), loop: false, started: false, stopped: false, start: () => void (s.started = true), stop: () => void (s.stopped = true) }
        loops.push(s)
        return s
      }
    })
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(['amb-rain.mp3', 'amb-birds.mp3']))))
    const { setAmbience } = await import('./engine')
    await setAmbience('birds')
    expect(loops).toMatchObject([{ loop: true, started: true, stopped: false }])
    await setAmbience('rain')
    expect(loops).toMatchObject([{ stopped: true }, { started: true, stopped: false }])
    const late = setAmbience('birds')
    await setAmbience(null)
    await late
    expect(loops).toHaveLength(2)
    expect(loops[1].stopped).toBe(true)
  })
})

describe('recorded sound levels', () => {
  it('recorded effects (levelled to a -6 dB peak) play no louder than the loudest code effect', async () => {
    const { RECORDED_TRIM } = await import('./engine')
    const loudestCode = Math.max(...SFX_NAMES.flatMap((n) => SFX[n].map((p) => p.gain)))
    expect(0.5 * RECORDED_TRIM.sfx).toBeLessThanOrEqual(loudestCode)
    expect(RECORDED_TRIM.music).toBeLessThanOrEqual(0.3) // -16 LUFS files sit near the quiet code music
  })
})

describe('leaving the game', () => {
  const fileEvents: string[] = []
  beforeEach(() => {
    fileEvents.length = 0
    vi.stubGlobal('Audio', class { loop = false; play = () => (fileEvents.push('play'), Promise.resolve()); pause() { fileEvents.push('pause') }; addEventListener() {} })
  })

  it('silences music and effects while the game is in the background, and brings them back on return', async () => {
    const { setMusicMood, setAway, playSfx } = await import('./engine')
    await setMusicMood('study')
    const c = FakeContext.last!
    setAway(true)
    expect(c.state).toBe('suspended')
    expect(fileEvents.at(-1)).toBe('pause')
    playSfx(SFX_NAMES[0]) // a sound while away doesn't wake it
    expect(c.state).toBe('suspended')
    setAway(false)
    expect(c.state).toBe('running')
    expect(fileEvents.at(-1)).toBe('play')
  })

  it('a hidden page (minimised, another app, the screen off) counts as away', async () => {
    const { setMusicMood } = await import('./engine')
    await setMusicMood('study')
    const c = FakeContext.last!
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(c.state).toBe('suspended')
    hidden.mockReturnValue(false)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(c.state).toBe('running')
    hidden.mockRestore()
  })
})
