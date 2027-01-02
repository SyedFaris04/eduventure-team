import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { PET_SPECIES } from '../../src/features/pet/petRules'
import { PLACES } from '../../src/game/places'
import { CATALOGUE } from '../../src/features/shop/catalogue'
import { QUESTIONS } from '../quiz'
import { answer, FRESH, next } from './Arena'
import { CRUD, DEMO, FACTS, JOURNEY, LINKS, SLIDES, SYSTEMS, TABLES } from './content'
import { LANGS } from './Look'
import { genuine } from './Security'
import { isTyping, keyTarget } from './sync'

const read = (path: string) => readFileSync(path, 'utf8')
const words = JSON.stringify(FACTS) + JSON.stringify(SLIDES)

test('one slide for each criterion, with the lecturer’s marks', () => {
  expect(SLIDES.filter((s) => s.marks).map((s) => [s.title, s.marks])).toEqual([
    ['Immersive & Interactive Experience', 20],
    ['Frontend Development & UI/UX', 15],
    ['Backend Development & Server-side Logic', 15],
    ['Database Design & Integration', 15],
    ['Web Application Security Methods', 15],
    ['System Functionality & Integration', 10],
    ['Code Quality & Testing', 5],
    ['Documentation & Project Demonstration', 5],
  ])
  for (const s of SLIDES) expect(s.say.length, s.id).toBeGreaterThan(60)
})

describe('what the slides say is what the code has', () => {
  const schema = read('server/api/src/db/schema.ts')
  test('the sixteen tables and every column', () => {
    const real = schema.split('sqliteTable(').slice(1).map((part) => {
      const name = /'(\w+)'/.exec(part)![1]
      const body = part.slice(0, part.search(/\n {2}\},|\n\}\)/))
      return [name, [...body.matchAll(/^ {2,4}\w+: (?:(?:text|integer)\('(\w+)'|(created)\(\))/gm)].map((m) => m[1] ?? 'created_at')]
    })
    expect(Object.fromEntries(real)).toEqual(Object.fromEntries(TABLES.map((t) => [t.name, t.columns.map((c) => c[0])])))
    // Each foreign key in the drawing is one in the schema.
    expect(schema.match(/\.references\(|foreignKey\(\{/g)).toHaveLength(LINKS.length)
    // quest_progress points at a membership with two columns together, so there is one more column than there are keys.
    expect(TABLES.flatMap((t) => t.columns).filter((c) => c[1] === 'FK')).toHaveLength(LINKS.length + 1)
    for (const c of CRUD) for (const t of c.tables) expect(TABLES.some((x) => x.name === t)).toBe(true)
  })
  test('the counts', () => {
    const routes = [...readdirSync('server/api/src/http').map((f) => `server/api/src/http/${f}`), 'server/api/src/app.ts'].map(read).join('\n').match(/\.(get|post|put|patch|delete)\('\//g)!
    expect(words).toContain(`${routes.length} REST endpoints`)
    expect(words).toContain(`${PET_SPECIES.length} pets, ${CATALOGUE.filter((i) => i.slot === 'pet_skin').length} skins`)
    expect(words).toContain(`${readdirSync('src/i18n/locales').length} languages`)
    expect(LANGS).toHaveLength(readdirSync('src/i18n/locales').length)
    expect(Object.keys(PLACES)).toHaveLength(6)
  })
  test('every picture exists and every system is one of the five', () => {
    const pics = [...JOURNEY.map((j) => j.shot), ...LANGS.flatMap(([c]) => [`home-${c}-laptop`, `home-${c}-phone`])]
    for (const p of pics) expect(existsSync(`site/public/slides/${p}.webp`), p).toBe(true)
    for (const j of JOURNEY) for (const u of j.uses) expect(SYSTEMS[u]).toBeTruthy()
  })
  test('every demo stop is a page of the game', () => {
    const app = read('src/app/App.tsx')
    const missions = read('server/api/seed.sql')
    for (const [, , , path] of DEMO) {
      const mission = /^cyber\/(?!control)(\w+)$/.exec(path)?.[1]
      if (mission) expect(missions, path).toContain(`'${mission}'`)
      else expect(app, path).toContain(`path: '/${path}'`)
    }
  })
})

test('the class always wins the arena in the end, however many answers are wrong', () => {
  let m = FRESH
  for (const q of QUESTIONS) {
    q.options.en.forEach((_, i) => i !== q.answer && (m = answer(m, i)))
    expect(m.us).toBeGreaterThan(0)
    m = answer(m, q.answer)
    if (m.bot) m = next(m)
  }
  expect(m.bot).toBe(0)
  expect(m.last).toBe('me')
})

test('the sample certificate is genuine until one letter changes', async () => {
  expect(await genuine('Aina Siber')).toBe(true)
  expect(await genuine('Aina Sibar')).toBe(false)
})

test('keys: clickers and arrows turn the page, typing never does', () => {
  expect(keyTarget('PageDown', 0, 10)).toBe(1)
  expect(keyTarget('ArrowLeft', 0, 10)).toBe(0)
  expect(keyTarget('End', 3, 10)).toBe(9)
  expect(keyTarget('5', 0, 10)).toBe(5)
  expect(keyTarget('n', 0, 10)).toBeNull()
  const input = document.createElement('input')
  expect(isTyping('5', input)).toBe(true)
  expect(isTyping(' ', document.createElement('button'))).toBe(true)
  expect(isTyping('ArrowRight', document.createElement('button'))).toBe(false)
})
