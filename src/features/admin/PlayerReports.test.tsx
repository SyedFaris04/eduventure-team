import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const rpc = vi.hoisted(() =>
  vi.fn(async (fn: string) => ({
    data: fn === 'open_reports' ? [
      { id: 7, reported_public_id: 'pid-1', name: 'Rude Rider', reason: 'rude_name', place: 'greenhaven', created_at: '2026-11-21T01:00:00Z', open_count: 3 },
      { id: 8, reported_public_id: 'pid-2', name: 'Chatty', reason: 'bad_behaviour', place: 'friend_chat', created_at: '2027-01-03T01:00:00Z', open_count: 1 },
    ] : null,
    error: null,
  })),
)
vi.mock('../../services/supabase', () => ({ supabase: { rpc } }))
const cyber = vi.hoisted(() => vi.fn())
vi.mock('../cyber/api', () => ({ cyber }))

const { PlayerReports } = await import('./PlayerReports')
const show = () => render(<QueryClientProvider client={new QueryClient()}><PlayerReports /></QueryClientProvider>)

describe('PlayerReports', () => {
  beforeEach(() => void cyber.mockResolvedValue([{ id: 3, sender: 'pid-2', phrase: null, body: 'something mean' }, { id: 2, sender: 'pid-9', phrase: 'f01', body: null }]))
  afterEach(() => rpc.mockClear())

  it('shows the reported chat messages of that player as proof, and the reports even when they cannot be read', async () => {
    const first = show()
    expect(await screen.findByText('something mean')).toBeTruthy()
    expect(screen.queryByText('phrase f01')).toBeNull()
    first.unmount()
    cyber.mockRejectedValue(new Error('offline'))
    show()
    expect(await screen.findByText('Chatty')).toBeTruthy()
    expect(screen.getByText(/reported messages could not be loaded/i)).toBeTruthy()
  })

  it('lists open reports and closes one', async () => {
    show()
    expect(await screen.findByText('Rude Rider')).toBeTruthy()
    expect(screen.getByText(/3 open/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Close report 7' }))
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('close_report', { p_id: 7 }))
  })

  it('bans only after the confirm box is ticked', async () => {
    show()
    await screen.findByText('Rude Rider')
    const ban = screen.getByRole('button', { name: 'Ban Rude Rider from multiplayer' }) as HTMLButtonElement
    expect(ban.disabled).toBe(true)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Confirm ban for Rude Rider' }))
    fireEvent.click(ban)
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('ban_from_multiplayer', { p_public_id: 'pid-1', p_banned: true }))
  })
})
