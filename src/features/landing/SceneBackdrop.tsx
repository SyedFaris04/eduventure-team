import { withBase } from '../../app/base'
import './landing.css'

/**
 * The storybook world behind every menu: stills of our own 3D scene (src/world3d/art/StoryScene.tsx, taken by
 * scripts/story-stills.mjs), drifting very slowly. Fixed to the whole screen, so it also fills the strips the pages keep
 * clear (a phone's camera cut-out). `friends`: with the heroes on the right, for the Welcome page without live 3D.
 */
export function SceneBackdrop({ mood = 'day', friends = false }: { mood?: 'day' | 'evening' | 'arena'; friends?: boolean }) {
  return (
    <div aria-hidden className={`pointer-events-none fixed inset-0 overflow-hidden bg-gradient-to-b ${mood === 'day' ? 'from-[#5fb0f2] via-[#cdeeff] to-[#7cb857]' : mood === 'arena' ? 'from-[#f3a8b8] via-[#f7cfa0] to-[#e0a868]' : 'from-[#171a4a] via-[#5d53b0] to-[#2f4a2c]'}`}>
      <img src={withBase(`/assets/scene/${friends ? 'friends' : mood}.webp`)} alt="" decoding="async" className={`scene-drift absolute inset-0 size-full object-cover ${friends ? 'object-[72%_50%]' : 'object-bottom'}`} />
    </div>
  )
}
