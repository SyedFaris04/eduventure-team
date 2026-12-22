import { beforeEach, expect, it, vi } from 'vitest'

beforeEach(() => {
  localStorage.clear()
  vi.resetModules() // the module remembers the last activity
})

it('counts 30 minutes from the last activity', async () => {
  const { IDLE_MS, idleLeft, stamp } = await import('./idle')
  stamp(1_000)
  expect(idleLeft(1_000)).toBe(IDLE_MS)
  expect(idleLeft(1_000 + IDLE_MS)).toBe(0)
})

it('is kept alive by another tab, and by a fresh sign-in after an old stamp', async () => {
  const { IDLE_MS, idleLeft, stamp } = await import('./idle')
  stamp(1_000)
  localStorage.setItem('eduventure-team.active', '5000') // another tab
  expect(idleLeft(5_000)).toBe(IDLE_MS)
  expect(idleLeft(90 * 60_000, 90 * 60_000)).toBe(IDLE_MS)
})
