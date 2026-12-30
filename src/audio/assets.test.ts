import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MOODS, type Mood } from './theory'
import { SFX_NAMES } from './sfx'
import { AMBIENCES, recordedSfx } from './engine'

const DIR = 'public/assets/audio'
const manifest = JSON.parse(readFileSync(`${DIR}/manifest.json`, 'utf8')) as string[]
const credits = readFileSync(`${DIR}/CREDITS.md`, 'utf8')

describe('recorded audio files', () => {
  it('every listed file exists, is a known music mood, effect or ambience, and is credited', () => {
    for (const f of manifest) {
      expect(existsSync(`${DIR}/${f}`), f).toBe(true)
      const m = /^(music|sfx|amb)-([a-z]+)\.mp3$/.exec(f)
      expect(m, f).not.toBeNull()
      if (m![1] === 'music') expect(Object.keys(MOODS), f).toContain(m![2])
      else expect((m![1] === 'amb' ? AMBIENCES : SFX_NAMES) as readonly string[], f).toContain(m![2])
      expect(credits, `${f} is missing from CREDITS.md`).toContain(f)
    }
  })

  it('every mood and ambience has a recording, and only CC0 or our own work is credited', () => {
    for (const mood of Object.keys(MOODS) as Mood[]) expect(manifest).toContain(`music-${mood}.mp3`)
    for (const name of AMBIENCES) expect(manifest).toContain(`amb-${name}.mp3`)
    const licences = credits.split(/\r?\n/).filter((l) => l.startsWith('| music-')).map((l) => l.split('|').at(-2)!.trim())
    expect(licences).toHaveLength(Object.keys(MOODS).length)
    for (const l of licences) expect(['CC0', 'Our own']).toContain(l)
    expect(credits).toMatch(/All by Kenney \(www\.kenney\.nl\), CC0/)
  })

  it('picks the effects that have a recorded file; the rest keep their code sound', () => {
    expect(recordedSfx(['music-study.mp3', 'sfx-tap.mp3', 'sfx-nope.mp3', 'sfx-coin.mp3'])).toEqual(['tap', 'coin'])
    expect(recordedSfx([])).toEqual([])
  })
})
