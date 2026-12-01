import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { initI18n } from '../../i18n'
import { useGame } from '../../game/store'
import { useStoryStore } from '../story/storyApi'
import { CHAPTER_ONE } from '../story/chapters'
import { nextTip, useTips, type TipId } from './tips'
import { CoachTips } from './CoachTips'
import { useControls } from '../world/controls'
import { useMoveMode } from '../world/moveMode'

const base = { seen: new Set<TipId>(), tutorial: true, supplies: false, prompt: null, paused: false }

describe('which tip comes next', () => {
  it('a new player learns to walk first, then to turn the camera', () => {
    expect(nextTip(base)).toBe('move')
    expect(nextTip({ ...base, seen: new Set(['move']) })).toBe('camera')
    expect(nextTip({ ...base, seen: new Set(['move', 'camera']) })).toBeNull()
  })

  it('standing next to someone or a monster teaches the Interact button first', () => {
    expect(nextTip({ ...base, prompt: 'npc' })).toBe('talk')
    expect(nextTip({ ...base, prompt: 'monster', seen: new Set(['talk']) })).toBe('fight')
  })

  it("the harvest tip waits for Nori's errand; nothing shows over an open panel or after the first quest", () => {
    expect(nextTip({ ...base, tutorial: false, prompt: 'harvest' })).toBeNull()
    expect(nextTip({ ...base, tutorial: false, supplies: true, prompt: 'harvest' })).toBe('harvest')
    expect(nextTip({ ...base, paused: true })).toBeNull()
    expect(nextTip({ ...base, tutorial: false })).toBeNull()
  })
})

describe('the tips in the world', () => {
  beforeAll(async () => {
    await initI18n()
  })
  beforeEach(() => {
    localStorage.clear()
    useTips.setState({ seen: new Set() })
    const q = CHAPTER_ONE[0]
    useStoryStore.setState({ state: { quest: { id: q.id, chapter: 'greenhaven', giver: q.giver, step: 1, steps: q.steps, progress: 0 }, done: [] } })
    useGame.setState({ player: { x: 10, y: 10 }, prompt: null, dialogue: null })
  })
  afterEach(() => {
    useStoryStore.setState({ state: null })
    useControls.setState({ layout: {} })
    useGame.setState({ customising: false })
    vi.unstubAllGlobals()
  })

  it('shows the walking tip until the hero has walked a few steps, and remembers it on this device', () => {
    render(<CoachTips />)
    expect(screen.getByRole('status').textContent).toMatch(/W A S D|joystick/)
    for (const y of [11, 12, 13, 14]) act(() => useGame.setState({ player: { x: 10, y } }))
    expect(screen.getByRole('status').textContent).toMatch(/camera/)
    expect(JSON.parse(localStorage.getItem('eduventure-team.tips')!)).toEqual(['move'])
  })

  it("arriving in the world (a jump to the spawn point) isn't walking", () => {
    useGame.setState({ player: { x: 0, y: 0 } })
    render(<CoachTips />)
    act(() => useGame.setState({ player: { x: 26, y: 40 } })) // the world has loaded
    expect(screen.getByRole('status').textContent).toMatch(/W A S D/)
    for (const y of [40.8, 41.6, 42.4, 43.2]) act(() => useGame.setState({ player: { x: 26, y } }))
    expect(screen.getByRole('status').textContent).toMatch(/camera/)
  })

  it('on a touch screen the walking tip points at the joystick, wherever the player put it', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('coarse'), addEventListener() {}, removeEventListener() {} }))
    useMoveMode.setState({ mode: 'stick' })
    const { unmount } = render(<CoachTips />)
    expect(screen.getByRole('status').textContent).toMatch(/bottom-left corner/)
    unmount()
    useControls.setState({ layout: { joystick: { x: 0.85, y: 0.7, size: 1, opacity: 0.5 } } })
    render(<CoachTips />)
    expect(screen.getByRole('status').textContent).toMatch(/on the joystick/)
    expect(screen.getByRole('status').textContent).not.toMatch(/bottom-left/)
  })

  it('no tip covers the screen while the player customises the controls', () => {
    render(<CoachTips />)
    expect(screen.getByRole('status')).toBeTruthy()
    act(() => useGame.setState({ customising: true }))
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('"Got it" moves on, and "Skip tips" hides them all for good', () => {
    render(<CoachTips />)
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }))
    expect(screen.getByRole('status').textContent).toMatch(/camera/)
    fireEvent.click(screen.getByRole('button', { name: 'Skip tips' }))
    expect(screen.queryByRole('status')).toBeNull()
    act(() => useGame.setState({ prompt: { kind: 'npc', id: 'elder' } }))
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('the talking tip goes away once the player talks', () => {
    useTips.setState({ seen: new Set(['move', 'camera']) })
    render(<CoachTips />)
    act(() => useGame.setState({ prompt: { kind: 'npc', id: 'elder' } }))
    expect(screen.getByRole('status').textContent).toMatch(/talk/i)
    act(() => useGame.setState({ dialogue: { npc: 'elder', page: 0 } }))
    expect(screen.queryByRole('status')).toBeNull()
    expect(useTips.getState().seen.has('talk')).toBe(true)
  })
})
