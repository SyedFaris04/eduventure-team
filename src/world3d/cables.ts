import type { GameMap, TileKind } from '../game/map'

const ROAD: TileKind[] = ['path', 'circuit', 'cobble', 'bridge']
export type Run = { x: number; y: number; along: 'x' | 'y'; length: number }

/** Straight stretches of road that carry a data cable: long ones, and never two side by side the same way. */
export function cableRuns(map: Pick<GameMap, 'cells' | 'width' | 'height'>, min = 5): Run[] {
  const road = (x: number, y: number) => {
    const c = map.cells[y]?.[x]
    return Boolean(c && ROAD.includes(c.tile) && !c.prop)
  }
  const out: Run[] = []
  for (const along of ['x', 'y'] as const) {
    const [lines, tiles] = along === 'x' ? [map.height, map.width] : [map.width, map.height]
    const at = (line: number, i: number): [number, number] => (along === 'x' ? [i, line] : [line, i])
    for (let line = 0; line < lines; line++)
      for (let i = 0, start = 0; i <= tiles; i++) {
        if (i < tiles && road(...at(line, i))) continue
        const [x, y] = at(line, start)
        const length = i - start
        const beside = out.some((r) => r.along === along && Math.abs((along === 'x' ? r.y : r.x) - line) < 3 && start < (along === 'x' ? r.x : r.y) + r.length && i > (along === 'x' ? r.x : r.y))
        if (length >= min && !beside) out.push({ x, y, along, length })
        start = i + 1
      }
  }
  return out
}
