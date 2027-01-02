import { expect, test } from '@playwright/test'
import { standIn } from './standIn'

// Friend chat between two browsers, and the admin who reads a reported message: real pages against the real API code on an
// empty in-memory D1. Only the sign-in and the friendship, which Supabase keeps, are made up (see control.spec.ts).
const ids: Record<string, string> = { amir: '00000000-0000-4000-8000-00000000000a', aina: '00000000-0000-4000-8000-00000000000b' }
const names: Record<string, string> = { amir: 'Amir', aina: 'Aina' }
const reports: unknown[] = []

const { signedIn, errors, stored } = standIn(
  {
    my_room_card: (u) => ({ public_id: ids[u] }),
    my_friends: (u) => ({
      rights: { can_friend: true, can_chat: true, can_type: true, reason: null }, code: 'K7QW2M', incoming: [], outgoing: [],
      friends: Object.keys(ids).filter((o) => u in ids && o !== u).map((o) => ({ public_id: ids[o], name: names[o], level: 3, online: true, chat: 'typed', unread: 0 })),
    }),
    friend_chat: () => [],
    text_ok: (_u, { p_text }) => (/\d{7}/.test(String(p_text)) ? 'phone' : null),
    report_player: (_u, a) => {
      reports.push({ id: 1, reported_public_id: a.p_public_id, name: 'Amir', reason: a.p_reason, place: a.p_place, evidence: null, created_at: new Date().toISOString(), open_count: 1 })
      return null
    },
    open_reports: () => reports,
    my_roles: (u) => (u === 'boss' ? ['admin'] : []),
  },
  (state) => state.admins.add('boss'),
)

test('two friends chat in two browsers; a reported message goes to the admin', async ({ browser }) => {
  const amir = await signedIn(browser, 'amir')
  await amir.goto('/friends')
  await amir.getByRole('button', { name: 'Chat with Aina' }).click()
  await expect(amir.getByText('No messages yet. Say hello!')).toBeVisible()
  const type = amir.getByLabel('Type a message')
  await type.fill('call me 0123456789')
  await type.press('Enter')
  await expect(amir.getByRole('alert')).toContainText('no phone numbers')
  await type.fill('Shall we do Phish Detective?')
  await type.press('Enter')
  await expect(amir.getByText('Shall we do Phish Detective?')).toBeVisible()
  await expect(type).toHaveValue('')
  await amir.getByRole('button', { name: 'Want to duel?' }).click()

  const aina = await signedIn(browser, 'aina', { width: 740, height: 360 })
  await aina.goto('/friends')
  await expect(aina.getByText('2 new')).toBeVisible()
  await aina.getByRole('button', { name: 'Chat with Amir' }).click()
  await expect(aina.getByText('Shall we do Phish Detective?')).toBeVisible()
  await aina.getByLabel('Type a message').fill('Yes, now!')
  await aina.getByRole('button', { name: 'Send' }).click()
  // The first browser asks again every few seconds.
  await expect(amir.getByText('Yes, now!')).toBeVisible()
  if (process.env.CYBER_SHOTS) for (const [n, p] of [['amir', amir], ['aina', aina]] as const) await p.screenshot({ path: `${process.env.CYBER_SHOTS}/chat-${n}.png` })

  await aina.getByRole('button', { name: 'Report this message' }).first().click()
  await aina.getByRole('button', { name: 'Yes, report it' }).click()
  await expect(aina.getByText('Reported. Thank you for keeping the game friendly.')).toBeVisible()
  await expect(aina.getByText('Shall we do Phish Detective?')).toBeHidden()

  const kept = await stored('select * from chat_messages')
  expect(kept).toHaveLength(3)
  expect(JSON.stringify(kept)).not.toMatch(/Phish|Yes, now/)

  const boss = await signedIn(browser, 'boss')
  await boss.goto('/admin')
  await expect(boss.getByRole('region', { name: 'Player reports' }).getByText('Shall we do Phish Detective?')).toBeVisible()
  expect(errors).toEqual([])
})
