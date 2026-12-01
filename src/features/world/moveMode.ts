import { create } from 'zustand'

/** How a touch-screen player walks, one way at a time: a joystick in the corner, or tapping the ground. */
export type MoveMode = 'stick' | 'tap'
const KEY = 'eduventure-team.move'

export const touchScreen = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches

function load(): MoveMode {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '""') === 'tap' ? 'tap' : 'stick'
  } catch {
    return 'stick'
  }
}

export const useMoveMode = create<{ mode: MoveMode; set: (m: MoveMode) => void }>((set) => ({
  mode: load(),
  set: (mode) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(mode))
    } catch {
      // Private mode: the choice lasts this visit.
    }
    set({ mode })
  },
}))

/** Whether tapping (or clicking) the ground walks there. With a mouse it always does; the keys work alongside. */
export const tapWalks = () => !touchScreen() || useMoveMode.getState().mode === 'tap'
