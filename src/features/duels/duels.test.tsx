import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'
import type { DuelState, Leaderboard } from './duelsApi'

vi.mock('../authentication/useSession', () => ({ useSession: () => ({ session: { user: { id: 'u' } } }) }))
vi.mock('../friends/friendsApi', async (orig) => ({ ...(await orig<object>()), usePresence: () => undefined }))
const api = vi.hoisted(() => ({
  duel: null as unknown as DuelState,
  board: null as unknown as Leaderboard,
  joinArena: vi.fn(),
  answerDuel: vi.fn(),
  cancelDuel: vi.fn(),
  startPractice: vi.fn(),
  practice: true,
}))
vi.mock('./duelsApi', async (orig) => ({
  ...(await orig<object>()),
  useDuel: () => ({ data: api.duel, dataUpdatedAt: Date.now() }),
  useLeaderboard: () => ({ data: api.board }),
  joinArena: api.joinArena,
  answerDuel: api.answerDuel,
  cancelDuel: api.cancelDuel,
  startPractice: api.startPractice,
  useMyDuels: () => ({ data: { invites: [], current: null, ...(api.practice ? { practice: true } : {}) } }),
}))

const { DuelPage } = await import('./DuelPage')
const { ArenaPage } = await import('./ArenaPage')
const at = (path: string) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/duel/:id" element={<DuelPage />} />
          <Route path="/arena" element={<ArenaPage />} />
          <Route path="*" element={<p>elsewhere</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )

const question = { id: 'q1', type: 'mcq' as const, prompt: 'What is 3 × 4?', options: [{ id: 'a', text: '7' }, { id: 'b', text: '12' }], unit: null, difficulty: 1, subject: 'mathematics', status: 'published' as const }
const duel = (over: Partial<DuelState> = {}): DuelState => ({
  id: 'd1', kind: 'arena', status: 'active', me: { lives: 3, title: 'common' },
  opponent: { public_id: 'p2', name: 'Aina', lives: 3, title: 'advanced' },
  round: { round: 1, ends_in_ms: 15000, question, my_answer: null, their_answered: false, won_by: null, ended: false, reveal: null },
  next_in_ms: null, starts_in_ms: null, winner: null, rating: null, ...over,
})

describe('a duel', () => {
  beforeAll(async () => {
    await initI18n()
  })
  beforeEach(() => {
    api.duel = duel()
  })
  afterEach(() => vi.clearAllMocks())

  it('shows both players with their titles and lives, and the shared question; a tap answers it', () => {
    api.answerDuel.mockResolvedValue({ correct: true })
    at('/duel/d1')
    const them = screen.getByRole('group', { name: 'Aina' })
    expect(them.textContent).toMatch(/Advanced/)
    expect(within(them).getByLabelText('3 lives left')).toBeTruthy()
    expect(screen.getByText('What is 3 × 4?')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /12/ }))
    expect(api.answerDuel).toHaveBeenCalledWith('d1', 1, { choice: 'b' })
  })

  it('after a right answer, waits for the round; when the other was quicker, says so and shows the answer', () => {
    api.duel = duel({ round: { ...duel().round!, my_answer: { correct: true } } })
    const { unmount } = at('/duel/d1')
    expect(screen.getByText('Right! Waiting for the round to end…')).toBeTruthy()
    unmount()
    api.duel = duel({ me: { lives: 2, title: 'common' }, next_in_ms: 2500, round: { ...duel().round!, my_answer: { correct: true }, won_by: 'them', ended: true, reveal: { answer: 'b', explanation: '3 groups of 4 make 12.' } } })
    at('/duel/d1')
    expect(screen.getByText('Aina got it first. You lose a life.')).toBeTruthy()
    expect(screen.getByText('3 groups of 4 make 12.')).toBeTruthy()
    expect(screen.getByText(/Next question in/)).toBeTruthy()
  })

  it('searching the arena shows no opponent until a real one joins; with nobody there, it says so', () => {
    api.duel = duel({ status: 'waiting', opponent: null, round: null })
    const { unmount } = at('/duel/d1')
    expect(screen.getByText('Looking for an opponent…')).toBeTruthy()
    unmount()
    api.duel = duel({ status: 'expired', opponent: null, round: null })
    api.joinArena.mockResolvedValue({ duel_id: 'd2', status: 'waiting' })
    at('/duel/d1')
    expect(screen.getByText('Nobody is in the arena right now. Try again later, or challenge a friend.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(api.joinArena).toHaveBeenCalled()
  })

  it('a win in the arena shows the new rating and title', () => {
    api.duel = duel({ status: 'done', winner: 'me', rating: { before: 1090, after: 1106, title: 'intermediate' } })
    at('/duel/d1')
    expect(screen.getByText('You win!')).toBeTruthy()
    expect(screen.getByText('Rating 1090 → 1106')).toBeTruthy()
    expect(screen.getByText(/Intermediate/)).toBeTruthy()
  })

  it('leaving a running duel asks first: the other player wins', () => {
    api.cancelDuel.mockResolvedValue(undefined)
    at('/duel/d1')
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }))
    expect(api.cancelDuel).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Yes, leave' }))
    expect(api.cancelDuel).toHaveBeenCalledWith('d1')
  })
})

describe('practice with the robot', () => {
  beforeAll(async () => {
    await initI18n()
  })
  const practice = (over: Partial<DuelState> = {}) => duel({ kind: 'practice', opponent: { public_id: null, name: null, bot: true, lives: 3, title: 'common' }, ...over })

  it('the robot is always marked as a robot, never shown as a player', () => {
    api.duel = practice()
    at('/duel/d1')
    const robot = screen.getByRole('group', { name: 'Training Robot' })
    expect(within(robot).getByText('Robot')).toBeTruthy()
    expect(robot.textContent).not.toMatch(/Common/)
  })

  it('its end shows no rating and offers another practice', () => {
    api.duel = practice({ status: 'done', winner: 'them', me: { lives: 0, title: 'common' }, rating: null })
    api.startPractice.mockResolvedValue({ duel_id: 'd3' })
    at('/duel/d1')
    expect(screen.getByText('Training Robot wins!')).toBeTruthy()
    expect(screen.getByText('Practice only: no ranking points.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Practise again' }))
    expect(api.startPractice).toHaveBeenCalled()
  })

  it('is offered where nobody is waiting, but only by a server that has the robot', () => {
    api.duel = duel({ status: 'expired', opponent: null, round: null })
    const { unmount } = at('/duel/d1')
    expect(screen.getByRole('button', { name: 'Practise with the robot' })).toBeTruthy()
    unmount()
    api.practice = false
    at('/duel/d1')
    expect(screen.queryByRole('button', { name: 'Practise with the robot' })).toBeNull()
    api.practice = true
  })
})

describe('the arena', () => {
  beforeAll(async () => {
    await initI18n()
  })
  const board = (over: Partial<Leaderboard> = {}): Leaderboard => ({
    week: '2026-11-30', ends_at: '2026-12-06T16:00:00Z', can_play: true, reason: null,
    rows: [{ rank: 1, name: 'Aina', title: 'advanced', points: 9, wins: 3, played: 3, me: false }, { rank: 2, name: null, title: 'common', points: 3, wins: 1, played: 2, me: true }],
    me: { points: 3, wins: 1, played: 2, rating: 1016, title: 'common', rank: 2 }, ...over,
  })
  afterEach(() => vi.clearAllMocks())

  it('shows my title and this week’s leaderboard of real players with theirs', () => {
    api.board = board()
    at('/arena')
    const rows = within(screen.getByRole('table', { name: "This week's leaderboard" })).getAllByRole('row')
    expect(rows[1].textContent).toMatch(/1.*Aina.*Advanced.*9/)
    expect(rows[2].textContent).toMatch(/2.*You.*Common.*3/)
  })

  it('with no duels yet this week, an empty board says so (no made-up players)', () => {
    api.board = board({ rows: [], me: { points: 0, wins: 0, played: 0, rating: 1000, title: 'common', rank: null } })
    at('/arena')
    expect(screen.getByText('No arena duels yet this week. Be the first!')).toBeTruthy()
  })

  it('finding an opponent opens the duel; players who may not play are told why', () => {
    api.board = board()
    api.joinArena.mockResolvedValue({ duel_id: 'd9', status: 'waiting' })
    const { unmount } = at('/arena')
    fireEvent.click(screen.getByRole('button', { name: 'Find an opponent' }))
    expect(api.joinArena).toHaveBeenCalled()
    unmount()
    api.board = board({ can_play: false, reason: 'guest' })
    at('/arena')
    expect(screen.queryByRole('button', { name: 'Find an opponent' })).toBeNull()
    expect(screen.getByText('Create an account to duel in the arena.')).toBeTruthy()
    // A guest can still practise.
    api.startPractice.mockResolvedValue({ duel_id: 'd3' })
    fireEvent.click(screen.getByRole('button', { name: 'Practise with the robot' }))
    expect(api.startPractice).toHaveBeenCalled()
  })
})
