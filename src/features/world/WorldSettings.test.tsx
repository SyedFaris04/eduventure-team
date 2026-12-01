import { useAudioSettings } from '../../audio/settings'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { initI18n } from '../../i18n'
import { useCamera } from '../../world3d/cameraStore'
import { useQuality } from '../../world3d/qualityStore'
import { WorldSettings } from './WorldSettings'
import { useMoveMode } from './moveMode'
import { useControls } from './controls'
import { useGame } from '../../game/store'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <WorldSettings onClose={() => undefined} />
      </MemoryRouter>
    </QueryClientProvider>,
  )

describe('WorldSettings', () => {
  beforeAll(async () => {
    await initI18n()
  })
  beforeEach(() => {
    localStorage.clear()
    useCamera.getState().reset()
    useControls.setState({ layout: {}, stick: 1, turn: 1, draft: null })
  })

  afterEach(() => vi.unstubAllGlobals())

  it('on a touch screen, the player picks one way to move: the joystick or tapping', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('coarse'), addEventListener() {}, removeEventListener() {} }))
    useMoveMode.setState({ mode: 'stick' })
    show()
    expect(screen.getByRole('button', { name: 'Joystick' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Tap to move' }))
    expect(useMoveMode.getState().mode).toBe('tap')
    expect(screen.getByRole('button', { name: 'Tap to move' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('with a mouse there is nothing to choose: clicking and the keys both work', () => {
    show()
    expect(screen.queryByRole('button', { name: 'Tap to move' })).toBeNull()
  })

  it('presets change the camera and show which one is on', () => {
    show()
    expect(screen.getByRole('button', { name: 'Balanced' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Close-up' }))
    expect(useCamera.getState()).toMatchObject({ tilt: 28, distance: 10 })
    expect(screen.getByRole('button', { name: 'Close-up' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('sliders, rotation and reset', () => {
    show()
    fireEvent.change(screen.getByRole('slider', { name: 'Camera height' }), { target: { value: '60' } })
    expect(useCamera.getState().tilt).toBe(60)
    fireEvent.change(screen.getByRole('slider', { name: 'Zoom' }), { target: { value: '25' } })
    fireEvent.change(screen.getByRole('slider', { name: 'Field of view' }), { target: { value: '45' } })
    expect(useCamera.getState()).toMatchObject({ distance: 25, fov: 45 })
    fireEvent.click(screen.getByRole('button', { name: 'Turn camera right' }))
    expect(useCamera.getState().yaw).toBe(45)
    fireEvent.change(screen.getByRole('slider', { name: 'Rotation' }), { target: { value: '200' } })
    expect(useCamera.getState().yaw).toBe(200)
    fireEvent.click(screen.getByRole('button', { name: 'Reset camera' }))
    expect(useCamera.getState()).toMatchObject({ tilt: 38, distance: 15, fov: 30, yaw: 0 })
  })

  it('sound: on/off, music and effects volumes', () => {
    useAudioSettings.getState().set({ muted: true, music: 0.35, effects: 0.7 })
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Off' }))
    expect(useAudioSettings.getState().muted).toBe(false)
    fireEvent.change(screen.getByRole('slider', { name: 'Music' }), { target: { value: '20' } })
    fireEvent.change(screen.getByRole('slider', { name: 'Sound effects' }), { target: { value: '90' } })
    expect(useAudioSettings.getState()).toMatchObject({ music: 0.2, effects: 0.9 })
  })

  it('Customise controls closes Settings and opens the editor over the world', () => {
    useGame.setState({ settings: true, customising: false })
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Customise controls' }))
    expect(useGame.getState()).toMatchObject({ settings: false, customising: true })
  })

  it('camera turning speed, and on a touch screen the joystick sensitivity, are saved on this device', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('coarse'), addEventListener() {}, removeEventListener() {} }))
    useMoveMode.setState({ mode: 'stick' })
    show()
    fireEvent.change(screen.getByRole('slider', { name: 'Turning speed' }), { target: { value: '150' } })
    fireEvent.change(screen.getByRole('slider', { name: 'Joystick sensitivity' }), { target: { value: '125' } })
    expect(useControls.getState()).toMatchObject({ turn: 1.5, stick: 1.25 })
    expect(JSON.parse(localStorage.getItem('eduventure-team.controls')!)).toMatchObject({ turn: 1.5, stick: 1.25 })
  })

  it('feedback can be sent from here, without leaving the world', () => {
    show()
    expect(screen.getByRole('button', { name: 'Send feedback' })).toBeTruthy()
  })

  it('graphics quality lives here too: Auto, High, Normal and Low', () => {
    show()
    for (const [name, choice] of [['Low', 'low'], ['Normal', 'normal'], ['High', 'high'], ['Auto', 'auto']] as const) {
      fireEvent.click(screen.getByRole('button', { name }))
      expect(useQuality.getState().choice).toBe(choice)
    }
  })
})
