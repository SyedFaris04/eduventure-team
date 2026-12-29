import type { Theme, TileKind } from '../game/map'

/**
 * `neon`: the colour of the island's shield and light paths. `sky`: the top of the sky; `haze`: the horizon, which the
 * distance fades into. `bed`: the bottom of the ponds.
 */
type ThemeLook = { neon: string; sky: string; haze: string; fog: [near: number, far: number]; water: string; shallow: string; pond: string; bed: string; tiles: Partial<Record<TileKind, string>> }

const BASE: Record<TileKind, string> = {
  grass: '#76b94c',
  flowers: '#76b94c',
  path: '#e6bd8a',
  sand: '#f8e3b0',
  water: '#4fb0dd',
  bridge: '#a0612f',
  jetty: '#a0612f',
  snow: '#f3f8ff',
  stone: '#cdc5dc',
  mud: '#b98d69',
  circuit: '#8d86d6',
  metal: '#a39bd0',
  cobble: '#e0d3c6',
}

/** The colours of the loading picture: a clear blue sky, fresh greens, turquoise water, lilac stone. */
export const THEMES: Record<Theme, ThemeLook> = {
  kampung: { neon: '#6fdcff', sky: '#5fb4f5', haze: '#c4ebff', fog: [40, 92], water: '#2f9fe6', shallow: '#7fe3f2', pond: '#4fbdf0', bed: '#4aa3c9', tiles: {} },
  rainforest: { neon: '#7dffc4', sky: '#5cc0c8', haze: '#c8f2dd', fog: [34, 82], water: '#239fae', shallow: '#7fe6d2', pond: '#46bfb4', bed: '#3a9a95', tiles: { grass: '#5fa84a', flowers: '#5fa84a', sand: '#ecd9a2', path: '#d9ae7c' } },
  alpine: { neon: '#a9d4ff', sky: '#6aa6ee', haze: '#dcecff', fog: [42, 94], water: '#3f8fdc', shallow: '#a5dcf7', pond: '#74c2ee', bed: '#5b9fcf', tiles: { grass: '#88bf5c', flowers: '#88bf5c', stone: '#c9c6de' } },
  kingdom: { neon: '#ffb3dc', sky: '#7fb0f2', haze: '#ffe3ee', fog: [40, 90], water: '#4f93e6', shallow: '#a3defa', pond: '#74b9f0', bed: '#6a9ed6', tiles: { grass: '#84c056', flowers: '#8ac65c', path: '#f3cfa6' } },
  tech: { neon: '#7ae8ff', sky: '#6d74d8', haze: '#d5ccff', fog: [38, 88], water: '#4a6fe0', shallow: '#8fd2ff', pond: '#6fb0ff', bed: '#5a7ad6', tiles: { grass: '#54b584', flowers: '#54b584' } },
}

export const tileColour = (theme: Theme, tile: TileKind) => THEMES[theme].tiles[tile] ?? BASE[tile]
