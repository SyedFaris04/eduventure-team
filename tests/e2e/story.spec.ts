import { expect, test } from '@playwright/test'
import { enterWorld, newPlayer, walkUntil } from './helpers'

// A later chapter needs every chapter before it (bosses included), so each test stands in that chapter's first quest
// for the server's answer and checks the island side: the chapter's NPC stands there, tells their part, and the talk
// reaches the server. The server's own rules are checked in tests/rls/story.test.ts.
const CHAPTERS = [
  { place: 'science_island', npc: 'scientist', name: 'Dr. Aisyah', quest: 'sc_station', title: 'The Research Station', at: { x: 24.5, y: 51.5 }, line: 'You must be the Knowledge Guardian', island: 'Science Island' },
  { place: 'mathematics_mountains', npc: 'mathematician', name: 'Sifu Mei', quest: 'mm_arrival', title: 'The Broken Patterns', at: { x: 24.5, y: 54.5 }, line: 'the Knowledge Guardian', island: 'Mathematics Mountains' },
  { place: 'technology_city', npc: 'engineer', name: 'Dr. Arjun', quest: 'tc_arrival', title: 'The Glitched City', at: { x: 24.5, y: 51.5 }, line: 'Thank goodness you are here', island: 'Technology City' },
  { place: 'language_kingdom', npc: 'poet', name: 'Tok Pujangga', quest: 'lk_arrival', title: 'The Lost Words', at: { x: 24.5, y: 52.5 }, line: 'The fog is stealing words', island: 'Language Kingdom' },
]

for (const c of CHAPTERS)
  test(`${c.title}: ${c.name} on ${c.island} starts the chapter`, async ({ page }) => {
    test.setTimeout(180_000)
    await newPlayer(page)
    const state = (step: number) => ({
      quest: {
        id: c.quest, chapter: c.place, giver: c.npc, step, progress: 0,
        steps: [{ kind: 'talk', target: c.npc, amount: 1 }, { kind: 'win', target: c.place, amount: 2 }, { kind: 'talk', target: c.npc, amount: 1 }],
      },
      done: [],
    })
    const sent: unknown[] = []
    await page.route('**/rest/v1/rpc/story_sync', async (route) => {
      const body = route.request().postDataJSON() as { p_event: string | null; p_target: string | null }
      sent.push(body)
      await route.fulfill({ json: state(body.p_event === 'talk' && body.p_target === c.npc ? 2 : 1) })
    })
    await page.evaluate((place) => localStorage.setItem('eduventure-team.place', place), c.place)
    await page.goto('/home')
    await enterWorld(page)

    const tracker = page.getByRole('button', { name: /Open the quest list/ })
    await expect(tracker).toContainText(c.title)
    await expect(tracker).toContainText(`Go and see ${c.name}`)
    await walkUntil(page, c.at, 'npc', c.npc)
    await page.keyboard.press('e')
    const talk = page.getByRole('dialog', { name: c.name })
    await expect(talk).toContainText(c.line)
    await talk.getByRole('button', { name: 'Close' }).last().click()
    await expect.poll(() => sent).toContainEqual({ p_event: 'talk', p_target: c.npc })
    await expect(tracker).toContainText(`Calm confused monsters in ${c.island}: 0/2`)
  })
