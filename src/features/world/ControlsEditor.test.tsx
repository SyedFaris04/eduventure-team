import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { initI18n } from '../../i18n'
import { useGame } from '../../game/store'
import { useControls } from './controls'
import { ControlsEditor } from './ControlsEditor'

// jsdom has no layout: the screen is 1000 × 500, and two controls sit where the game would draw them.
const RECTS: Record<string, { left: number; top: number; width: number; height: number }> = {
  'controls-editor': { left: 0, top: 0, width: 1000, height: 500 },
  home: { left: 940, top: 10, width: 40, height: 40 },
  map: { left: 850, top: 150, width: 120, height: 60 },
}
const rect = (r: { left: number; top: number; width: number; height: number }) => ({ ...r, x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON() {} })

const show = () =>
  render(
    <div>
      <a data-control="home" href="/home">Home</a>
      <button type="button" data-control="map">Map</button>
      <ControlsEditor />
    </div>,
  )

describe('customising the controls', () => {
  beforeAll(async () => {
    await initI18n()
  })
  beforeEach(() => {
    localStorage.clear()
    useControls.setState({ layout: {}, stick: 1, turn: 1, draft: null })
    useGame.setState({ customising: true })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const r = RECTS[this.dataset.control ?? this.dataset.testid ?? '']
      return (r ? rect(r) : rect({ left: 0, top: 0, width: 0, height: 0 })) as DOMRect
    })
  })
  afterEach(() => vi.restoreAllMocks())

  it('outlines each control on screen where it is now; nothing moves until the player moves it', () => {
    show()
    // Settings, which opened it, has closed: keyboard focus moves to the editor.
    expect(document.activeElement).toBe(screen.getByRole('dialog', { name: 'Customise controls' }))
    expect(screen.getByRole('button', { name: 'Move Home' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Move Map' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Move Joystick' })).toBeNull() // not on this screen
    expect(useControls.getState().draft).toEqual({})
    expect((screen.getByRole('slider', { name: 'Size' }) as HTMLInputElement).disabled).toBe(true)
  })

  it('a dragged control follows the finger but stays on screen', () => {
    show()
    const map = screen.getByRole('button', { name: 'Move Map' })
    fireEvent.pointerDown(map, { clientX: 910, clientY: 180, pointerId: 1 })
    fireEvent.pointerMove(map, { clientX: 510, clientY: 230, pointerId: 1 })
    expect(useControls.getState().draft!.map).toMatchObject({ x: 0.51, y: 0.46, size: 1, opacity: 1 })
    fireEvent.pointerMove(map, { clientX: -300, clientY: 230, pointerId: 1 })
    expect(useControls.getState().draft!.map!.x).toBeCloseTo(0.06) // half its 120 px width from the edge
    fireEvent.pointerUp(map, { pointerId: 1 })
    expect(useControls.getState().layout).toEqual({}) // not saved yet
  })

  it('the selected control can be nudged with the arrow keys, resized and made see-through; Save keeps it', () => {
    show()
    const map = screen.getByRole('button', { name: 'Move Map' })
    fireEvent.click(map)
    expect(map.getAttribute('aria-pressed')).toBe('true')
    fireEvent.keyDown(map, { key: 'ArrowLeft' })
    fireEvent.change(screen.getByRole('slider', { name: 'Size' }), { target: { value: '120' } })
    fireEvent.change(screen.getByRole('slider', { name: 'Transparency' }), { target: { value: '40' } })
    const spot = useControls.getState().draft!.map!
    expect(spot.x).toBeCloseTo(0.89)
    expect(spot).toMatchObject({ size: 1.2, opacity: 0.6 })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(useControls.getState().layout.map).toEqual(spot)
    expect(JSON.parse(localStorage.getItem('eduventure-team.controls')!).layout.map).toEqual(spot)
    expect(useGame.getState().customising).toBe(false)
    expect(useControls.getState().draft).toBeNull()
  })

  it('Cancel (or Escape) throws the changes away; Reset puts every control back in its usual place', () => {
    const saved = { x: 0.2, y: 0.2, size: 1.3, opacity: 0.8 }
    useControls.setState({ layout: { home: saved } })
    const { unmount } = show()
    fireEvent.keyDown(screen.getByRole('button', { name: 'Move Home' }), { key: 'ArrowDown' })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(useControls.getState().layout.home).toEqual(saved)
    expect(useGame.getState().customising).toBe(false)
    unmount()

    act(() => useGame.setState({ customising: true }))
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Reset to default' }))
    expect(useControls.getState().draft).toEqual({})
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(useControls.getState().layout).toEqual({})
  })
})
