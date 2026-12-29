import { lazy, Suspense, useState } from 'react'
import { hasFastWebGL } from '../src/world3d/webgl'
import { can3D, useInView } from './useInView'
import { Fallback } from './ErrorBoundary'
import { asset } from './ui'

const StoryScene = lazy(() => import('../src/world3d/art/StoryScene'))
// ?still draws the scene without movement, for taking the sharing image (scripts/site-images.mjs).
const stillMode = typeof location !== 'undefined' && new URLSearchParams(location.search).has('still')
// Phones and tablets get the still picture: the living scene is for screens wide enough to show it beside the words.
const wideScreen = () => window.matchMedia?.('(min-width: 1024px)').matches ?? true

/** The game's own world and heroes, alive behind the words on wide screens; a picture of the same scene below them elsewhere. */
export function Hero3D({ label }: { label: string }) {
  const { ref, near, visible } = useInView<HTMLDivElement>()
  const [three] = useState(() => stillMode || (can3D() && hasFastWebGL() && wideScreen()))
  const picture = <img src={asset(wideScreen() ? 'hero-wide.webp' : 'hero-friends.webp')} alt="" width={1600} height={1000} className="h-full w-full object-cover" />
  return (
    <div ref={ref} role="img" aria-label={label} data-testid="hero-scene" className="scene-3d relative aspect-[16/11] w-full lg:absolute lg:inset-0 lg:aspect-auto lg:h-full">
      {three && near ? (
        <Fallback still={picture}>
          <Suspense fallback={picture}>
            <StoryScene active={visible} still={stillMode} shift={3.6} />
          </Suspense>
        </Fallback>
      ) : (
        picture
      )}
    </div>
  )
}
