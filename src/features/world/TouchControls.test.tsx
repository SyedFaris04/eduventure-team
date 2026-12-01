import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { initI18n } from '../../i18n'
import { useGame } from '../../game/store'
import { InteractButton, Joystick } from './TouchControls'
import { tapWalks, useMoveMode } from './moveMode'
import { useControls } from './controls'

const touch = (coarse: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: coarse && q.includes('coarse'), addEventListener() {}, removeEventListener() {} }))

describe('moving on a touch screen', () => {
  beforeAll(async () => {
    await initI18n()
  })
  beforeEach(() => {
    localStorage.clear()
    useMoveMode.setState({ mode: 'stick' })
    useGame.setState({ stick: { x: 0, y: 0 } })
    useControls.setState({ layout: {}, stick: 1, turn: 1, draft: null })
    useGame.setState({ prompt: null, customising: false })
    touch(true)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('the joystick appears where the thumb lands in the corner, and follows it', () => {
    render(<Joystick />)
    const zone = screen.getByTestId('stick-zone')
    fireEvent.pointerDown(zone, { clientX: 120, clientY: 260, pointerId: 1 })
    const pad = screen.getByTestId('stick-pad')
    expect(pad.style.left).toBe('120px')
    expect(pad.style.top).toBe('260px')
    fireEvent.pointerMove(zone, { clientX: 168, clientY: 260, buttons: 1, pointerId: 1 })
    expect(useGame.getState().stick.x).toBeCloseTo(1)
    expect(useGame.getState().stick.y).toBeCloseTo(0)
    // Dragging well past the edge pulls the pad along, so turning back answers at once.
    fireEvent.pointerMove(zone, { clientX: 268, clientY: 260, buttons: 1, pointerId: 1 })
    expect(parseFloat(pad.style.left)).toBe(220)
    fireEvent.pointerMove(zone, { clientX: 172, clientY: 260, buttons: 1, pointerId: 1 })
    expect(useGame.getState().stick.x).toBeCloseTo(-1)
    fireEvent.pointerUp(zone, { pointerId: 1 })
    expect(useGame.getState().stick).toEqual({ x: 0, y: 0 })
  })

  it('a second finger landing in the corner (say, to turn the camera) leaves the thumb in charge', () => {
    render(<Joystick />)
    const zone = screen.getByTestId('stick-zone')
    fireEvent.pointerDown(zone, { clientX: 120, clientY: 260, pointerId: 1 })
    fireEvent.pointerDown(zone, { clientX: 40, clientY: 300, pointerId: 2 })
    expect(screen.getByTestId('stick-pad').style.left).toBe('120px')
    fireEvent.pointerMove(zone, { clientX: 168, clientY: 260, buttons: 1, pointerId: 1 })
    fireEvent.pointerUp(zone, { pointerId: 2 })
    expect(useGame.getState().stick.x).toBeCloseTo(1)
  })

  it('still answers after it was hidden mid-press (building opened under the thumb)', () => {
    render(<Joystick />)
    fireEvent.pointerDown(screen.getByTestId('stick-zone'), { clientX: 120, clientY: 260, pointerId: 1 })
    act(() => useGame.setState((s) => ({ build: { ...s.build, open: true } })))
    expect(screen.queryByTestId('stick-zone')).toBeNull()
    expect(useGame.getState().stick).toEqual({ x: 0, y: 0 })
    act(() => useGame.setState((s) => ({ build: { ...s.build, open: false } })))
    const zone = screen.getByTestId('stick-zone')
    fireEvent.pointerDown(zone, { clientX: 100, clientY: 200, pointerId: 7 })
    fireEvent.pointerMove(zone, { clientX: 100, clientY: 248, buttons: 1, pointerId: 7 })
    expect(useGame.getState().stick.y).toBeCloseTo(1)
  })

  it('a more sensitive joystick reaches full speed with a shorter push', () => {
    render(<Joystick />)
    const zone = screen.getByTestId('stick-zone')
    fireEvent.pointerDown(zone, { clientX: 120, clientY: 260, pointerId: 1 })
    fireEvent.pointerMove(zone, { clientX: 144, clientY: 260, buttons: 1, pointerId: 1 })
    expect(useGame.getState().stick.x).toBeCloseTo(0.5)
    fireEvent.pointerUp(zone, { pointerId: 1 })
    act(() => useControls.setState({ stick: 2 }))
    fireEvent.pointerDown(zone, { clientX: 120, clientY: 260, pointerId: 2 })
    fireEvent.pointerMove(zone, { clientX: 144, clientY: 260, buttons: 1, pointerId: 2 })
    expect(useGame.getState().stick.x).toBeCloseTo(1)
  })

  it('a moved joystick rests at its spot, its size and see-through look, with the thumb area around it', () => {
    useControls.setState({ layout: { joystick: { x: 0.8, y: 0.7, size: 1.2, opacity: 0.6 } } })
    render(<Joystick />)
    const zone = screen.getByTestId('stick-zone')
    expect(zone.style.left).toBe('58%')
    expect(zone.style.top).toBe('42.5%')
    expect(zone.className).not.toMatch(/start-0/)
    const pad = screen.getByTestId('stick-pad')
    expect(pad.style.scale).toBe('1.2')
    expect(pad.style.opacity).toBe('0.6')
    expect(pad.className).not.toMatch(/opacity-50/)
    // Pressed, it still appears under the thumb, at its chosen size.
    fireEvent.pointerDown(zone, { clientX: 120, clientY: 200, pointerId: 1 })
    expect(pad.style.left).toBe('120px')
    expect(pad.style.scale).toBe('1.2')
  })

  it('the action button shows while customising, even with nothing nearby, and sits at its saved spot', () => {
    const { unmount } = render(<InteractButton />)
    expect(screen.queryByRole('button')).toBeNull()
    unmount()
    useGame.setState({ customising: true })
    useControls.setState({ layout: { action: { x: 0.3, y: 0.8, size: 1.4, opacity: 0.7 } } })
    render(<InteractButton />)
    const button = screen.getByRole('button', { name: /Action button/ })
    expect(button.dataset.control).toBe('action')
    expect(button.style).toMatchObject({ left: '30%', top: '80%', scale: '1.4', opacity: '0.7' })
    expect(button.className).not.toMatch(/end-5/)
  })

  it('"Tap to move" hides the joystick and lets a tap on the ground walk; "Joystick" stops taps walking', () => {
    expect(tapWalks()).toBe(false)
    useMoveMode.getState().set('tap')
    expect(tapWalks()).toBe(true)
    render(<Joystick />)
    expect(screen.queryByTestId('stick-zone')).toBeNull()
    expect(JSON.parse(localStorage.getItem('eduventure-team.move')!)).toBe('tap')
  })

  it('with a mouse, a click always walks and there is no joystick', () => {
    touch(false)
    expect(tapWalks()).toBe(true)
    render(<Joystick />)
    expect(screen.queryByTestId('stick-zone')).toBeNull()
  })
})
