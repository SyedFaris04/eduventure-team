import type { BuildingId } from './buildings'
import { create } from 'zustand'
import type { Point } from './iso'
import type { BossId, MonsterKind, NpcId, Material } from './map'
import type { PlaceId } from './places'

export type Prompt =
  | { kind: 'npc'; id: NpcId }
  | { kind: 'monster'; id: string; monster: MonsterKind; returning: boolean }
  | { kind: 'boss'; id: BossId }
  | { kind: 'harvest'; x: number; y: number; material: Material }
  | { kind: 'workbench' }
  | { kind: 'board' }
  | { kind: 'chest'; x: number; y: number }
  | { kind: 'building'; id: BuildingId }

type GameState = {
  /** Joystick vector in screen space (−1..1); keyboard is read inside Phaser. */
  stick: Point
  /** Nearest thing the player can interact with, if any. */
  prompt: Prompt | null
  /** Bumped by the Interact button; Phaser treats each change as one press. */
  interactSeq: number
  /** An NPC conversation; `story` when it is the story's next step (decided when the talk began, see src/features/story). */
  dialogue: { npc: NpcId; page: number; story?: { quest: string; step: number; kind: 'talk' | 'deliver' } } | null
  battle: { monsterId: string; monster: MonsterKind; returning?: boolean } | null
  boss: BossId | null
  /** Player tile position for the minimap (updated a few times per second). */
  player: Point
  /** Monsters currently in the world, for the minimap. */
  monsters: { id: string; kind: MonsterKind; x: number; y: number }[]
  /** Set by the battle panel when a defeated monster's sprite should be removed. */
  defeated: string[]
  /** The defeat cutscene is playing (the battle panel steps aside until it ends); see src/world3d/finisher.ts. */
  finisher: { monsterId: string; name: string; startedAt: number; flawless?: boolean; combo?: number } | null
  /** A phone is held upright and the "turn your phone" screen covers the game: the world pauses (src/app/RotatePrompt). */
  upright: boolean
  /** Bumped on a wrong answer / a won battle; the hero flinches or cheers once the panel closes. */
  hitSeq: number
  cheerSeq: number
  /** The boatman's destination list is open. */
  jetty: boolean
  /** A harvest in progress (the node the player is harvesting). */
  /** A slash at a harvest node (each press of the action button near a tree, rock, herb bush or crystal). */
  slashReq: { x: number; y: number; material: Material; seq: number } | null
  /** Counts the hero's swings (plays the attack animation). */
  slashSeq: number
  /** What a finished slash gave, or why it was refused. */
  harvestToast: { text: string; ok: boolean; seq: number } | null
  /** Build mode on My island: the chosen item and turn, or moving / removing. */
  build: { open: boolean; item: string | null; rot: number; mode: 'place' | 'move' | 'remove'; moving: number | null }
  /** A tile tapped while building (instead of walking there). */
  buildTap: { x: number; y: number; seq: number } | null
  /** The tile under the pointer while building (laptops), for the ghost. */
  buildHover: { x: number; y: number } | null
  /** The camp workbench is open. */
  workbench: boolean
  /** A chest the player asked to open (src/features/treasure/ChestOpener). */
  chestReq: { x: number; y: number; seq: number } | null
  /** A production building's panel is open (My island, decision #76). */
  building: BuildingId | null
  /** The island's camp board is open. */
  board: boolean
  /** The settings panel is open. */
  settings: boolean
  /** Customise controls is open (decision #79): the player is moving and resizing the on-screen controls. */
  customising: boolean
  /** Sailing to another place (the boat ride is showing). */
  travel: { to: PlaceId } | null
  /** Name of the area the player is standing in, for the banner. */
  area: string | null
  /** A teacher (Cikgu Byte or Cikgu Lina) was asked to open Cyber HQ; the world page navigates there. */
  hq: boolean
  /** Another player's card is open (their public id). */
  playerCard: string | null
}

export const useGame = create<GameState>(() => ({
  stick: { x: 0, y: 0 },
  prompt: null,
  interactSeq: 0,
  dialogue: null,
  battle: null,
  boss: null,
  player: { x: 0, y: 0 },
  monsters: [],
  defeated: [],
  finisher: null,
  upright: false,
  hitSeq: 0,
  cheerSeq: 0,
  jetty: false,
  slashReq: null,
  slashSeq: 0,
  harvestToast: null,
  build: { open: false, item: null, rot: 0, mode: 'place', moving: null },
  buildTap: null,
  buildHover: null,
  workbench: false,
  board: false,
  chestReq: null,
  building: null,
  settings: false,
  customising: false,
  travel: null,
  area: null,
  hq: false,
  playerCard: null,
}))

// Development builds only: lets automated tests and debugging read the game state.
if (import.meta.env.DEV) (window as unknown as { __game: typeof useGame }).__game = useGame

/** True while a panel owns the input (dialogue, battle, boss, jetty or settings) or the phone is upright: the world pauses movement. */
export const worldPaused = () => {
  const s = useGame.getState()
  return Boolean(s.dialogue || s.battle || s.boss || s.jetty || s.settings || s.customising || s.workbench || s.board || s.building || s.upright)
}

/** Hero reaction after an answer: a flinch for a wrong one, a cheer for a win. */
export const reactToAnswer = (correct: boolean, won: boolean) =>
  useGame.setState((s) => ({ hitSeq: s.hitSeq + (correct ? 0 : 1), cheerSeq: s.cheerSeq + (won ? 1 : 0) }))

export const pressInteract = () => useGame.setState((s) => ({ interactSeq: s.interactSeq + 1 }))
