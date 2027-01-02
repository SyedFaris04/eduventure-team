import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import type { ReactNode } from 'react'
import { initI18n } from '../../i18n'

// The real pages on a made-up Supabase and a made-up class server.
const rpc = vi.hoisted(() => vi.fn())
const worker = vi.hoisted(() => vi.fn())
vi.mock('../../services/supabase', () => ({ supabase: { rpc } }))
vi.mock('../landing/SceneBackdrop', () => ({ SceneBackdrop: () => null }))
vi.mock('../authentication/useSession', () => ({ useSession: () => ({ session: { user: { id: 'me', is_anonymous: false } } }) }))
vi.mock('../cyber/api', () => ({
  cyberConnected: true,
  cyber: worker,
  CyberError: class extends Error {
    constructor(readonly code: string) {
      super(code)
    }
  },
}))

const { CyberError } = await import('../cyber/api')
const { countForClass } = await import('./classesApi')
const { ClassesSlot } = await import('./MyClassesCard')
const { TeacherPage } = await import('./TeacherPage')
const { ParentPage } = await import('../parents/ParentPage')
const { useProgressRefresh } = await import('../battle/BattlePanel')

const show = (page: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>{page}</MemoryRouter>
    </QueryClientProvider>,
  )
const supabaseAnswers = (o: Record<string, unknown>) => rpc.mockImplementation(async (fn: string) => ({ data: o[fn] ?? null, error: null }))
/** Answers by "METHOD /path"; a string is an error code. */
const workerAnswers = (o: Record<string, unknown>) =>
  worker.mockImplementation(async (method: string, path: string) => {
    const a = o[`${method} ${path}`]
    if (typeof a === 'string') throw new CyberError(a)
    return a
  })

beforeAll(async () => {
  await initI18n()
})
beforeEach(() => void vi.resetAllMocks())

describe('after a battle', () => {
  const client = (known?: unknown[]) => {
    const c = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    if (known) c.setQueryData(['my-classes', 'me'], known)
    return c
  }
  it('the new answers are counted for the class, also when the game does not know yet whether there is one', async () => {
    worker.mockResolvedValue([])
    await countForClass(client([{ class_id: 'k1' }]), 'me')
    await countForClass(client(), 'me')
    expect(worker.mock.calls).toEqual([['GET', '/classes/joined', undefined], ['GET', '/classes/joined', undefined]])
  })
  it('every battle and boss does it when it closes', async () => {
    worker.mockResolvedValue([])
    const { result } = renderHook(() => useProgressRefresh(), { wrapper: ({ children }) => <QueryClientProvider client={client([{ class_id: 'k1' }])}>{children}</QueryClientProvider> })
    await result.current.refreshAll()
    expect(worker).toHaveBeenCalledWith('GET', '/classes/joined', undefined)
  })
  it('nothing is sent for a player without a class or a sign-in, and a failure stays silent', async () => {
    await countForClass(client([]), 'me')
    await countForClass(client(), undefined)
    expect(worker).not.toHaveBeenCalled()
    worker.mockRejectedValue(new CyberError('offline'))
    await expect(countForClass(client(), 'me')).resolves.toBeUndefined()
  })
})

describe('my classes on Home', () => {
  it.each([
    ['bad_code', /not valid/i],
    ['needs_parent', /a parent must approve/i],
    ['own_class', /your own class/i],
    ['offline', /did not work|didn't work|try again/i],
  ])('explains why joining failed (%s)', async (code, text) => {
    supabaseAnswers({ my_guardian: { status: 'not_needed', minutes_today: 0 } })
    workerAnswers({ 'GET /classes/joined': [], 'POST /classes/joined': code })
    show(<ClassesSlot uid="me" />)
    fireEvent.change(await screen.findByLabelText('Class code'), { target: { value: 'abcd-ef23' } })
    fireEvent.click(screen.getByRole('button', { name: 'Join' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(text)
    expect(worker).toHaveBeenCalledWith('POST', '/classes/joined', { code: 'abcd-ef23' })
  })
  it('says so when the classes cannot be loaded, instead of looking empty', async () => {
    supabaseAnswers({ my_guardian: { status: 'not_needed', minutes_today: 0 } })
    workerAnswers({ 'GET /classes/joined': 'offline' })
    show(<ClassesSlot uid="me" />)
    expect(await screen.findByRole('alert')).toBeTruthy()
  })
})

describe('the teacher page', () => {
  it('opens a new class at once, and explains a refused quest', async () => {
    supabaseAnswers({ quest_catalog: [{ subject: 'cybersecurity', topic: 'Phishing', questions: 9, curriculum: null }] })
    workerAnswers({ 'GET /classes': [], 'POST /classes': { id: 'k1', code: 'ABCD-EFGH' }, 'GET /classes/k1/report': { quests: [], students: [] }, 'POST /classes/k1/quests': 'past_due' })
    show(<TeacherPage />)
    fireEvent.change(await screen.findByLabelText('Class name'), { target: { value: '6 Bestari' } })
    workerAnswers({ 'GET /classes': [{ id: 'k1', name: '6 Bestari', school: null, code: 'ABCD-EFGH', members: 0 }], 'POST /classes': { id: 'k1', code: 'ABCD-EFGH' }, 'GET /classes/k1/report': { quests: [], students: [] }, 'POST /classes/k1/quests': 'past_due' })
    fireEvent.click(screen.getByRole('button', { name: 'Create class' }))
    await screen.findByRole('option', { name: /Phishing/ })
    fireEvent.change(screen.getByLabelText('Topic'), { target: { value: 'cybersecurity|Phishing' } })
    expect(worker).toHaveBeenCalledWith('POST', '/classes', { name: '6 Bestari', school: null })
    fireEvent.click(screen.getByRole('button', { name: 'Set quest' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/date/i)
    expect(worker).toHaveBeenCalledWith('POST', '/classes/k1/quests', expect.objectContaining({ subject: 'cybersecurity', topic: 'Phishing', tp: null, target: 10 }))
  })
})

describe('a parent taking back their approval', () => {
  const kids = { my_children: [{ child_id: 'c1', name: 'Aina', daily_limit: null }], child_report: { week: [], questions: 0, correct: 0, lessons: 0, strong: [], practise: [], streak: 0 } }
  const remove = async () => {
    show(<ParentPage />)
    fireEvent.click(await screen.findByRole('button', { name: /remove/i }))
  }
  it('takes the child out of every class first, while the server still knows whose child it is', async () => {
    const order: string[] = []
    rpc.mockImplementation(async (fn: string) => {
      order.push(fn)
      return { data: kids[fn as keyof typeof kids] ?? null, error: null }
    })
    worker.mockImplementation(async (method: string, path: string) => {
      order.push(`${method} ${path}`)
      return []
    })
    await remove()
    await waitFor(() => expect(order).toContain('remove_child'))
    expect(order.indexOf('DELETE /classes/child/c1')).toBeGreaterThan(-1)
    expect(order.indexOf('DELETE /classes/child/c1')).toBeLessThan(order.indexOf('remove_child'))
  })
  it('changes nothing, and says so, when that fails', async () => {
    supabaseAnswers(kids)
    workerAnswers({ 'GET /classes/child/c1': [], 'DELETE /classes/child/c1': 'offline' })
    await remove()
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(rpc.mock.calls.map(([fn]) => fn)).not.toContain('remove_child')
  })
})
