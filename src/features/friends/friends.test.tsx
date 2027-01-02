import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'
import type { ChatMessage, Friend, MyFriends } from './friendsApi'

vi.mock('../authentication/useSession', () => ({ useSession: () => ({ session: { user: { id: 'u' } } }) }))
const api = vi.hoisted(() => ({
  mine: null as unknown as MyFriends,
  chat: [] as ChatMessage[] | undefined,
  addFriend: vi.fn(),
  answerRequest: vi.fn(),
  removeFriend: vi.fn(),
  newFriendCode: vi.fn(),
  sendMessage: vi.fn(),
  reportMessage: vi.fn(),
}))
vi.mock('./friendsApi', async (orig) => ({
  ...(await orig<object>()),
  usePresence: () => undefined,
  useFriends: () => ({ data: api.mine }),
  useFriendChat: () => ({ data: api.chat, isError: !api.chat }),
  addFriend: api.addFriend,
  answerRequest: api.answerRequest,
  removeFriend: api.removeFriend,
  newFriendCode: api.newFriendCode,
  sendMessage: api.sendMessage,
  reportMessage: api.reportMessage,
}))

const { FriendsPage } = await import('./FriendsPage')
const { FriendChat } = await import('./FriendChat')
const { FriendsError } = await import('./friendsApi')
const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>)

const aina: Friend = { public_id: 'p-aina', name: 'Aina', level: 4, online: true, chat: 'typed', unread: 2 }
const base = (): MyFriends => ({ rights: { can_friend: true, can_chat: true, can_type: true, reason: null }, code: 'K7QW2M', friends: [aina], incoming: [], outgoing: [] })

describe('the Friends page', () => {
  beforeAll(async () => {
    await initI18n()
  })
  beforeEach(() => {
    api.mine = base()
    api.chat = []
  })
  afterEach(() => vi.clearAllMocks())

  it('players who may not have friends are told why, with no code to share', () => {
    api.mine = { ...base(), rights: { can_friend: false, can_chat: false, can_type: false, reason: 'guest' }, code: null, friends: [] }
    wrap(<FriendsPage />)
    expect(screen.getByText('Create an account to add friends.')).toBeTruthy()
    expect(screen.queryByText('K7QW2M')).toBeNull()
  })

  it('shows my code to share in person, and can make a new one', async () => {
    api.newFriendCode.mockResolvedValue('ZX9PQR')
    wrap(<FriendsPage />)
    expect(screen.getByText('K7QW2M')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'New code' }))
    expect(await screen.findByText('Your old code no longer works.')).toBeTruthy()
  })

  it('adds a friend by their code', async () => {
    api.addFriend.mockResolvedValue({ status: 'requested' })
    wrap(<FriendsPage />)
    fireEvent.change(screen.getByLabelText("Friend's code"), { target: { value: 'ab c234' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(api.addFriend).toHaveBeenCalledWith('ABC234')
    expect(await screen.findByText("Request sent! They'll see it when they open Friends.")).toBeTruthy()
  })

  it('a wrong code says so', async () => {
    api.addFriend.mockRejectedValue(new FriendsError('friends.errors.code'))
    wrap(<FriendsPage />)
    fireEvent.change(screen.getByLabelText("Friend's code"), { target: { value: 'ZZZZZZ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect((await screen.findByRole('alert')).textContent).toBe('No player with that code.')
  })

  it('a request can be accepted or declined', () => {
    api.mine = { ...base(), incoming: [{ public_id: 'p-ben', name: 'Ben', level: 2 }] }
    api.answerRequest.mockResolvedValue(undefined)
    wrap(<FriendsPage />)
    const req = screen.getByRole('list', { name: 'Friend requests' })
    fireEvent.click(within(req).getByRole('button', { name: 'Accept Ben' }))
    expect(api.answerRequest).toHaveBeenCalledWith('p-ben', true)
  })

  it('lists friends with who is online and new messages; removing one asks first', async () => {
    api.removeFriend.mockResolvedValue(undefined)
    wrap(<FriendsPage />)
    const list = screen.getByRole('list', { name: 'Your friends' })
    expect(within(list).getByText('Aina').closest('li')!.textContent).toMatch(/Online.*2 new/)
    fireEvent.click(within(list).getByRole('button', { name: 'Remove Aina' }))
    expect(api.removeFriend).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Yes, remove' }))
    expect(api.removeFriend).toHaveBeenCalledWith('p-aina')
  })

  it('with no friends yet, says how to add one', () => {
    api.mine = { ...base(), friends: [] }
    wrap(<FriendsPage />)
    expect(screen.getByText('No friends yet. Swap codes with someone you know.')).toBeTruthy()
  })
})

describe('chat with a friend', () => {
  beforeAll(async () => {
    await initI18n()
  })
  beforeEach(() => {
    api.chat = [{ id: 7, mine: false, phrase: null, body: 'Hi! Study maths later?' }]
  })
  afterEach(() => vi.clearAllMocks())

  it('opens and closes in browsers whose scrollIntoView returns a promise (newer Chrome)', () => {
    const real = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = () => Promise.resolve() as unknown as void
    try {
      const { unmount } = wrap(<FriendChat friend={aina} onClose={() => undefined} />)
      expect(() => unmount()).not.toThrow()
    } finally {
      Element.prototype.scrollIntoView = real
    }
  })

  it('13 and over type a message; the server’s refusal is shown', async () => {
    api.sendMessage.mockRejectedValueOnce(new FriendsError('friends.errors.notAllowed'))
    wrap(<FriendChat friend={aina} onClose={() => undefined} />)
    expect(screen.getByText('Hi! Study maths later?')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Type a message'), { target: { value: 'call me 0123456789' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(api.sendMessage).toHaveBeenCalledWith('p-aina', { body: 'call me 0123456789' })
    expect((await screen.findByRole('alert')).textContent).toMatch(/no phone numbers/)
  })

  it('with an under-13 on either side, only ready-made phrases', () => {
    api.sendMessage.mockResolvedValue({ id: 8, mine: true, phrase: 'f01', body: null })
    wrap(<FriendChat friend={{ ...aina, chat: 'phrases' }} onClose={() => undefined} />)
    expect(screen.queryByLabelText('Type a message')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Want to duel?' }))
    expect(api.sendMessage).toHaveBeenCalledWith('p-aina', { phrase: 'f01' })
  })

  it('a chat that cannot be loaded says so, instead of looking empty', () => {
    api.chat = undefined
    wrap(<FriendChat friend={aina} onClose={() => undefined} />)
    expect(screen.queryByText(/Say hello|No messages/i)).toBeNull()
    expect(screen.getByRole('alert')).toBeTruthy()
  })

  it('when chat is off for one of them, nothing can be sent', () => {
    wrap(<FriendChat friend={{ ...aina, chat: 'none' }} onClose={() => undefined} />)
    expect(screen.getByText('Chat is turned off for one of you right now.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull()
  })

  it('their message can be reported, after a check', async () => {
    api.reportMessage.mockResolvedValue(undefined)
    wrap(<FriendChat friend={aina} onClose={() => undefined} />)
    fireEvent.click(screen.getByRole('button', { name: 'Report this message' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, report it' }))
    expect(api.reportMessage).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }))
    expect(await screen.findByText('Reported. Thank you for keeping the game friendly.')).toBeTruthy()
  })
})
