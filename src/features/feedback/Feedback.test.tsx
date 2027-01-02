import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'

// Two stores: new feedback is on Cloudflare; what was sent before the move is still in Supabase.
const rpc = vi.hoisted(() => vi.fn(async (fn: string) => ({
  data: (fn === 'feedback_inbox' ? [{ id: 4, category: 'bug', rating: 2, preset: 'f05', body: 'An old note', screen: '/world', device: 'Android 14', app_version: 'abc1234', age_band: 'teen', status: 'new', created_at: '2026-11-29T01:00:00Z' }] : null) as unknown,
  error: null as { message: string } | null,
})))
vi.mock('../../services/supabase', () => ({ supabase: { rpc } }))
const api = vi.hoisted(() => ({
  cyber: vi.fn(async (_method: string, _path: string, _json?: unknown): Promise<unknown> => [{ id: 4, category: 'bug', rating: 2, preset: 'f05', body: 'The boat froze', screen: '/world', device: 'Android 14', appVersion: 'abc1234', ageBand: 'adult', status: 'new', createdAt: '2027-01-02T01:00:00Z' }]),
  sealWords: vi.fn(async (uid: string, words: unknown) => ({ sealedFor: uid, words })),
}))
vi.mock('../cyber/api', () => api)
vi.mock('../authentication/useSession', () => ({ useSession: () => ({ session: { user: { id: 'me' } } }) }))

const { FeedbackForm } = await import('./FeedbackForm')
const { FeedbackInbox } = await import('../admin/FeedbackInbox')
const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>)

describe('Send feedback', () => {
  beforeAll(async () => {
    await initI18n()
  })
  afterEach(() => vi.clearAllMocks())

  it('under-13s pick a type, stars and a ready-made phrase; there is no box to type in', async () => {
    wrap(<FeedbackForm canType={false} screen="/world" />)
    expect(screen.queryByRole('textbox')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /I like something/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Rating 5 of 5' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Or pick a sentence' }), { target: { value: 'f01' } })
    expect(screen.getByRole('option', { name: 'I love this game!' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(api.cyber).toHaveBeenCalledWith('POST', '/feedback', expect.objectContaining({ category: 'like', rating: 5, preset: 'f01', sealed: null, screen: '/world' })))
    expect(api.sealWords).not.toHaveBeenCalled()
    expect(await screen.findByText(/Thank you/)).toBeTruthy()
  })

  it('13 and over can also type, and Send waits for a type and something to send', async () => {
    wrap(<FeedbackForm canType screen="/home" />)
    const send = screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement
    expect(send.disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /Something is broken/ }))
    expect(send.disabled).toBe(true)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'The boat ride froze' } })
    expect(send.disabled).toBe(false)
    fireEvent.click(send)
    // The words leave the browser sealed, never as plain text beside it.
    await waitFor(() => expect(api.cyber).toHaveBeenCalledWith('POST', '/feedback', expect.objectContaining({ category: 'bug', sealed: { sealedFor: 'me', words: { text: 'The boat ride froze' } }, screen: '/home' })))
  })

  it('a refusal from the server is explained kindly, and the message stays', async () => {
    api.cyber.mockRejectedValueOnce(Object.assign(new Error('too_many'), { code: 'too_many' }))
    wrap(<FeedbackForm canType screen="/home" />)
    fireEvent.click(screen.getByRole('button', { name: /I have an idea/ }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Another idea' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByText(/a lot of feedback this hour/)).toBeTruthy()
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Another idea')
  })

  it('admins read new feedback (with the age band, no name) and older notes too, and mark each done where it is kept', async () => {
    wrap(<FeedbackInbox />)
    expect(await screen.findByText('The boat froze')).toBeTruthy()
    expect(screen.getByText(/adult · \/world · Android 14 · abc1234/)).toBeTruthy()
    expect(screen.getByText('An old note')).toBeTruthy()
    expect(screen.getByText(/teen · \/world/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Mark feedback 4 done' }))
    await waitFor(() => expect(api.cyber).toHaveBeenCalledWith('POST', '/feedback/4/done'))
    expect(rpc).not.toHaveBeenCalledWith('close_feedback', expect.anything())
    fireEvent.click(screen.getByRole('button', { name: 'Mark older feedback 4 done' }))
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('close_feedback', { p_id: 4 }))
  })
})
