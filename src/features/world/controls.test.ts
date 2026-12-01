import { beforeEach, describe, expect, it } from 'vitest'
import { loadControls, spotStyle, stickZone, tidyControls, useControls } from './controls'

describe('the saved control layout', () => {
  beforeEach(() => localStorage.clear())

  it('starts with no moved controls and normal sensitivity', () => {
    expect(loadControls()).toEqual({ layout: {}, stick: 1, turn: 1 })
  })

  it('keeps only real controls, on screen, within the size, transparency and sensitivity limits', () => {
    const t = tidyControls({
      layout: {
        map: { x: 1.4, y: -0.2, size: 3, opacity: 0.1 },
        pet: { x: 0.5, y: 0.5, size: 1, opacity: 1 },
        heroCard: { x: 0.5, y: 0.5, size: 1, opacity: 1 },
        home: { x: 'left', y: 0.5, size: 1, opacity: 1 },
      },
      stick: 9,
      turn: 0.1,
    })
    expect(t.layout).toEqual({ map: { x: 1, y: 0, size: 1.5, opacity: 0.3 }, pet: { x: 0.5, y: 0.5, size: 1, opacity: 1 } })
    expect(t.stick).toBe(2)
    expect(t.turn).toBe(0.5)
    expect(tidyControls('nonsense')).toEqual({ layout: {}, stick: 1, turn: 1 })
  })

  it('saving keeps it on this device; broken storage falls back to the default', () => {
    useControls.getState().save({ layout: { emote: { x: 0.2, y: 0.3, size: 1.2, opacity: 0.8 } }, turn: 1.5 })
    expect(loadControls()).toEqual({ layout: { emote: { x: 0.2, y: 0.3, size: 1.2, opacity: 0.8 } }, stick: 1, turn: 1.5 })
    localStorage.setItem('eduventure-team.controls', '{broken')
    expect(loadControls()).toEqual({ layout: {}, stick: 1, turn: 1 })
  })

  it('a moved control is placed by its centre, scaled and faded', () => {
    expect(spotStyle({ x: 0.25, y: 0.75, size: 1.2, opacity: 0.6 })).toEqual({
      left: '25%', top: '75%', right: 'auto', bottom: 'auto', translate: '-50% -50%', scale: '1.2', opacity: 0.6,
    })
  })

  it("the joystick's thumb area is centred on its spot but never leaves the screen", () => {
    const mid = stickZone({ x: 0.5, y: 0.5, size: 1, opacity: 0.5 })
    expect(mid.zone).toMatchObject({ left: '29%', top: '22.5%', width: '42%', height: '55%' })
    expect(mid.pad).toMatchObject({ left: '50%', top: '50%' })
    // In the bottom-right corner (a left-handed player): the area stops at the edges, the pad sits at the spot.
    const corner = stickZone({ x: 0.9, y: 0.9, size: 1, opacity: 0.5 })
    expect(corner.zone).toMatchObject({ left: '58%', top: '45%' })
    expect(parseFloat(String(corner.pad.left))).toBeCloseTo(((0.9 - 0.58) / 0.42) * 100)
    expect(parseFloat(String(corner.pad.top))).toBeCloseTo(((0.9 - 0.45) / 0.55) * 100)
  })
})
