import { expect, it } from 'vitest'
import type { GameMap } from '../game/map'
import { cableRuns } from './cables'

/** '.' is grass, '#' road, 'x' road with something standing on it. */
const map = (...rows: string[]) =>
  ({ width: rows[0].length, height: rows.length, cells: rows.map((r) => [...r].map((c) => ({ tile: c === '.' ? 'grass' : 'path', ...(c === 'x' && { prop: 'crate' }) }))) }) as unknown as GameMap

it('lays a cable only on long, clear road', () => {
  expect(cableRuns(map('######..', '........', '........', '###.####'))).toEqual([{ x: 0, y: 0, along: 'x', length: 6 }])
  expect(cableRuns(map('###x####'))).toEqual([])
})

it('lays one cable on a wide road, not one on each lane', () => {
  expect(cableRuns(map('######', '######'))).toHaveLength(1)
})
