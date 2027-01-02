import { expect, test } from '@playwright/test'
import { standIn } from './standIn'

// A teacher, a student on a phone held sideways and the student's parent, each in their own browser (see standIn.ts).
const game = { approved: false, right: 0 }
const DAY = 86_400_000
const today = () => new Date().toISOString().slice(0, 10)
const monday = () => new Date(Date.now() - ((new Date().getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10)
const { signedIn, errors, stored } = standIn(
  {
    my_guardian: (u) => ({ status: u !== 'aina' ? 'not_needed' : game.approved ? 'approved' : 'none', minutes_today: 0 }),
    my_children: (u) => (u === 'mum' && game.approved ? [{ child_id: 'aina', name: 'Aina', approved_at: new Date().toISOString(), daily_limit: null, visible: true, board_writing: false, friend_chat: true }] : []),
    child_report: () => ({ week: [], questions: 0, correct: 0, lessons: 0, strong: [], practise: [], streak: 0, topics: [] }),
    remove_child: () => void (game.approved = false),
    quest_catalog: () => [{ subject: 'cybersecurity', topic: 'Phishing', questions: 20, curriculum: null, max_tp: 5 }],
    my_class_learning: (_u, { p_quests }) => ({
      name: 'Aina', today: today(), week: monday(), days: 1, questions: game.right + 1, correct: game.right,
      quests: (p_quests as { id: string }[]).map(({ id }) => ({ id, island: 'greenhaven', progress: game.right })),
    }),
  },
  (state) => state.born.set('cikgu', 1985),
)
const shot = (name: string) => ({ path: `${process.env.CYBER_SHOTS}/classes-${name}.png`, fullPage: true })

test('a class from its first day to the parent taking the child out', async ({ browser }) => {
  const teacher = await signedIn(browser, 'cikgu')
  await teacher.goto('/teacher')
  await teacher.getByLabel('Class name').fill('6 Bestari')
  await teacher.getByLabel('School (optional)').fill('SK Taman')
  await teacher.getByRole('button', { name: 'Create class' }).click()
  const code = (await teacher.getByText(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/).textContent())!
  await teacher.getByLabel('Topic').selectOption({ index: 1 })
  await teacher.getByLabel('Right answers needed').fill('5')
  await teacher.getByLabel('Due').fill('2020-01-01')
  await teacher.getByRole('button', { name: 'Set quest' }).click()
  await expect(teacher.getByRole('alert')).toContainText('from today on')
  await teacher.getByLabel('Due').fill(new Date(Date.now() + 7 * DAY).toISOString().slice(0, 10))
  await teacher.getByRole('button', { name: 'Set quest' }).click()
  await expect(teacher.getByText('0 of 0 finished')).toBeVisible()
  await expect(teacher.getByRole('alert')).toBeHidden()

  const student = await signedIn(browser, 'aina', { width: 740, height: 360 })
  const openMore = async () => {
    await student.goto('/home')
    await student.getByRole('button', { name: 'More', exact: true }).click()
  }
  await openMore()
  await expect(student.getByText(/a parent must approve your account before you can join a class/i)).toBeVisible()
  game.approved = true
  await openMore()
  await student.getByLabel('Class code').fill('WRONG')
  await student.getByRole('button', { name: 'Join' }).click()
  await expect(student.getByText('That class code is not valid.')).toBeVisible()
  await student.getByLabel('Class code').fill(code.toLowerCase())
  await student.getByRole('button', { name: 'Join' }).click()
  await expect(student.getByText('0 / 5')).toBeVisible()
  // Three right answers later.
  game.right = 3
  await openMore()
  await expect(student.getByText('3 / 5')).toBeVisible()
  if (process.env.CYBER_SHOTS) await student.screenshot(shot('student'))

  await teacher.reload()
  await teacher.getByRole('button', { name: 'Open 6 Bestari' }).click()
  const row = teacher.getByRole('row', { name: /Aina/ })
  await expect(row).toContainText('3 / 5')
  await expect(row).toContainText('3 of 4')
  if (process.env.CYBER_SHOTS) await teacher.screenshot(shot('teacher'))

  const mum = await signedIn(browser, 'mum')
  await mum.goto('/parent')
  await expect(mum.getByText('6 Bestari')).toBeVisible()
  if (process.env.CYBER_SHOTS) await mum.screenshot(shot('parent'))
  await mum.getByRole('button', { name: /remove/i }).click()
  await expect(mum.getByText('6 Bestari')).toBeHidden()
  expect(await stored('select * from class_members')).toEqual([])
  await teacher.reload()
  await teacher.getByRole('button', { name: 'Open 6 Bestari' }).click()
  await expect(teacher.getByRole('row', { name: /Aina/ })).toBeHidden()
  expect(errors).toEqual([])
})
