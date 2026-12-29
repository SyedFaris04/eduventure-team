import { expect, test } from '@playwright/test'
import { enterWorld, newPlayer } from './helpers'

type Store = { setState: (s: object) => void }

// Two players, two browsers: the owner opens their island and shares the code; the visitor sails over with it.
test('visiting a friend’s island by code: look around, leave a compliment, the owner sees it', async ({ browser }) => {
  test.setTimeout(240_000)
  const owner = await (await browser.newContext()).newPage()
  await newPlayer(owner, { year: '2000', name: 'Island Owner' })
  await owner.evaluate(() => localStorage.setItem('eduventure-team.place', 'my_island'))
  await owner.goto('/home')
  await enterWorld(owner)
  await owner.getByRole('button', { name: 'Visitors' }).click()
  const panel = owner.getByRole('dialog', { name: 'Visitors' })
  const open = panel.getByRole('checkbox', { name: 'Let visitors see my island' })
  await open.click() // the box follows the server's answer
  await expect(open).toBeChecked()
  await expect(panel.getByText(/Share it in person/)).toBeVisible()
  const code = (await panel.locator('p.tracking-\\[0\\.3em\\]').innerText()).trim()
  expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/)

  const visitor = await (await browser.newContext()).newPage()
  await newPlayer(visitor, { year: '2001', name: 'Kind Visitor' })
  await enterWorld(visitor)
  await visitor.evaluate(() => (window as unknown as { __game: Store }).__game.setState({ jetty: true })) // as if at Pak Hamid
  const jetty = visitor.getByRole('dialog', { name: "Pak Hamid's jetty" })
  await jetty.getByRole('textbox', { name: 'Island code' }).fill(code)
  await jetty.getByRole('button', { name: 'Visit' }).click()
  await expect(visitor.getByText("Visiting Island Owner's island")).toBeVisible({ timeout: 30_000 })
  await expect(visitor.getByRole('button', { name: 'Build' })).toHaveCount(0) // nothing to change on someone else's island
  await visitor.getByRole('button', { name: 'Leave a compliment' }).click()
  await visitor.getByRole('button', { name: 'Lovely garden!' }).click()
  await expect(visitor.getByText('Compliment sent!')).toBeVisible()

  await panel.getByRole('button', { name: 'Close' }).click()
  await owner.getByRole('button', { name: 'Visitors' }).click()
  await expect(owner.getByRole('dialog', { name: 'Visitors' }).getByText('Lovely garden!')).toBeVisible()
  // Two open worlds would slow the next test down.
  await owner.context().close()
  await visitor.context().close()
})
