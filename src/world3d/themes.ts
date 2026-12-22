import type { Theme, TileKind } from '../game/map'

/** `neon`: the colour of the island's firewall and data cables. */
type ThemeLook = { neon: string; sky: string; fog: [near: number, far: number]; water: string; pond: string; tiles: Partial<Record<TileKind, string>> }

const BASE: Record<TileKind, string> = {
  grass: '#8bc34a',
  flowers: '#8bc34a',
  path: '#f2b872',
  sand: '#f3d9a4',
  water: '#4fb0dd',
  bridge: '#a0612f',
  jetty: '#a0612f',
  snow: '#eef3f6',
  stone: '#b8b2a6',
  mud: '#8f6a48',
  circuit: '#2fb5a8',
  metal: '#4a5266',
  cobble: '#c9b9a0',
}

/** Sky, fog, water and ground colours per place, so each island reads differently at a glance (and in a clip). */
export const THEMES: Record<Theme, ThemeLook> = {
  kampung: { neon: '#35e0ff', sky: '#5a7fd6', fog: [36, 76], water: '#2f7fd0', pond: '#4fb0ee', tiles: { grass: '#62b457', flowers: '#62b457' } },
  rainforest: { neon: '#3ff2a8', sky: '#3f8f95', fog: [26, 62], water: '#23808c', pond: '#4fb7a8', tiles: { grass: '#5f9e3c', flowers: '#5f9e3c', sand: '#d9c48f' } },
  alpine: { neon: '#8fb4ff', sky: '#7f9fe0', fog: [38, 80], water: '#4488cc', pond: '#7cc0e6', tiles: { grass: '#93c766', flowers: '#93c766' } },
  kingdom: { neon: '#ff8fd0', sky: '#c98bc0', fog: [34, 76], water: '#5b7fd0', pond: '#7fbde0', tiles: { grass: '#9ccc65', flowers: '#a5d16a' } },
  tech: { neon: '#ff5fd8', sky: '#4a3f9a', fog: [32, 74], water: '#3566c8', pond: '#6fb0f0', tiles: { grass: '#3fae7a', flowers: '#3fae7a' } },
}

export const tileColour = (theme: Theme, tile: TileKind) => THEMES[theme].tiles[tile] ?? BASE[tile]
