import { beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.hoisted(() => vi.fn())
const worker = vi.hoisted(() => vi.fn())
vi.mock('../../services/supabase', () => ({ supabase: { rpc } }))
vi.mock('../cyber/api', () => ({
  cyber: worker,
  CyberError: class extends Error {
    constructor(readonly code: string) {
      super(code)
    }
  },
}))

const { loadChat, loadFriends, reportMessage, sendMessage } = await import('./friendsApi')
const { CyberError } = await import('../cyber/api')

const friend = (public_id: string, unread: number) => ({ public_id, name: null, level: 1, online: false, chat: 'typed', unread })
const answers = (o: Record<string, unknown>) => rpc.mockImplementation(async (fn: string) => ({ data: o[fn] ?? null, error: null }))

describe('friend chat, now on Cloudflare', () => {
  beforeEach(() => void vi.resetAllMocks())

  it('adds the unread messages of both stores', async () => {
    answers({ my_friends: { friends: [friend('a', 1), friend('b', 0), friend('c', 0)] } })
    worker.mockResolvedValue({ a: 2, b: 3 })
    expect((await loadFriends()).friends.map((f) => f.unread)).toEqual([3, 3, 0])
  })

  it('shows the friends also while Cloudflare cannot be reached, and asks it nothing for a player without friends', async () => {
    answers({ my_friends: { friends: [friend('a', 1)] } })
    worker.mockRejectedValue(new CyberError('offline'))
    expect((await loadFriends()).friends[0].unread).toBe(1)
    worker.mockClear()
    answers({ my_friends: { friends: [] } })
    await loadFriends()
    expect(worker).not.toHaveBeenCalled()
  })

  it('keeps the older messages, which stay in Supabase, above the new ones, and reports each where it is kept', async () => {
    answers({ friend_chat: [{ id: 1, mine: false, phrase: 'f01', body: null, created_at: '2026-12-30T10:00:00Z' }] })
    worker.mockResolvedValue([{ id: 1, mine: false, phrase: null, body: 'hi', createdAt: '2027-01-03T10:00:00Z' }])
    const [old, now] = await loadChat('a')
    expect([old, now]).toMatchObject([{ phrase: 'f01', old: true }, { body: 'hi' }])
    await reportMessage(old)
    expect(rpc).toHaveBeenLastCalledWith('report_friend_message', { p_id: 1, p_reason: 'bad_behaviour' })
    await reportMessage(now)
    expect(worker).toHaveBeenLastCalledWith('POST', '/chat/messages/1/report', undefined)
  })

  it.each([
    ['not_friends', 'notFriends'],
    ['friend_cant', 'friendCant'],
    ['cant_chat', 'cantChat'],
    ['phrases_only', 'phrasesOnly'],
    ['not_allowed', 'notAllowed'],
    ['slow_down', 'slow'],
    ['too_many', 'slow'],
    ['too_many_reports', 'reports'],
    ['offline', 'generic'],
  ])('a refusal (%s) is explained as before', async (code, key) => {
    worker.mockRejectedValue(new CyberError(code))
    await expect(sendMessage('a', { body: 'hi' })).rejects.toThrow(`friends.errors.${key}`)
  })
})
