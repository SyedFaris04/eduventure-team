import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Flag, Home, Maximize, NotebookText, Volume2, VolumeX } from 'lucide-react'
import { playSfx, setAmbience, setMusicMood, unlockAudio } from '../../src/audio/engine'
import { useAudioSettings } from '../../src/audio/settings'
import type { Mood } from '../../src/audio/theory'
import { Fallback } from '../ErrorBoundary'
import { asset, still } from '../ui'
import { can3D } from '../useInView'
import { hasFastWebGL } from '../../src/world3d/webgl'
import { Arena } from './Arena'
import { Backend } from './Backend'
import { SLIDES } from './content'
import { DatabaseSlide } from './DatabaseSlide'
import { Demo } from './Demo'
import { End, Start } from './Ends'
import { Journey } from './Journey'
import { Look } from './Look'
import { Quality } from './Quality'
import { Security } from './Security'
import { isTyping, keyTarget, linkWindows } from './sync'

const StoryScene = lazy(() => import('../../src/world3d/art/StoryScene'))
const LAST = SLIDES.length - 1
const fromHash = () => Math.max(0, Math.min(LAST, Number(location.hash.slice(1)) || 0))
const TUNES: Record<string, Mood> = { immersive: 'duel', security: 'cyber', end: 'arena' }

/** The game's world behind every slide: the friends greet the class on the first and last, and step aside for the rest. */
function Backdrop({ at }: { at: number }) {
  const [three] = useState(() => can3D() && hasFastWebGL())
  const ends = at === 0 || at === LAST
  const picture = <img src={asset(ends ? 'hero-wide.webp' : 'hero-friends.webp')} alt="" />
  return (
    <div className="backdrop" aria-hidden>
      {three ? (
        <Fallback still={picture}>
          <Suspense fallback={picture}>
            <div><StoryScene empty={!ends} shift={ends ? 3.6 : 0} active={SLIDES[at].id !== 'immersive'} /></div>
          </Suspense>
        </Fallback>
      ) : (
        picture
      )}
      <div className="veil" style={{ opacity: ends ? 0 : 1 }} />
    </div>
  )
}

export function Deck() {
  const [at, setAt] = useState(fromHash)
  const [notes, setNotes] = useState(false)
  const { muted, set } = useAudioSettings()
  const line = useRef<ReturnType<typeof linkWindows> | null>(null)
  const slide = SLIDES[at]

  useEffect(() => {
    const l = (line.current = linkWindows(setAt))
    const back = () => setAt(fromHash())
    addEventListener('hashchange', back)
    return () => {
      l.close()
      removeEventListener('hashchange', back)
    }
  }, [])
  const go = useCallback((n: number) => {
    const to = Math.max(0, Math.min(LAST, n))
    setAt(to)
    line.current?.tell(to)
    playSfx('tap')
  }, [])

  useEffect(() => {
    history.replaceState(null, '', `#${at}`)
    document.title = `${SLIDES[at].title} · EDUVENTURE`
  }, [at])
  useEffect(() => {
    if (muted) return
    void setMusicMood(TUNES[slide.id] ?? 'title')
    void setAmbience(slide.id === 'immersive' ? 'crowd' : null)
  }, [muted, slide.id])

  const sound = () => {
    set({ muted: !muted })
    unlockAudio()
  }
  const full = () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.key, document.activeElement)) return
      const to = keyTarget(e.key, at, SLIDES.length)
      if (to !== null) {
        e.preventDefault()
        if (to !== at) go(to)
      } else if (e.key === 'n') setNotes((v) => !v)
      else if (e.key === 'm') sound()
      else if (e.key === 'f') full()
      else if (e.key === 'p') window.open(`?presenter#${at}`, 'eduventure-presenter', 'width=760,height=820')
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  const PAGES: Record<string, ReactNode> = {
    start: <Start go={() => go(1)} />, immersive: <Arena />, frontend: <Look />, backend: <Backend />, database: <DatabaseSlide />,
    security: <Security />, integration: <Journey />, quality: <Quality />, demo: <Demo />, end: <End />,
  }
  return (
    <>
      <Backdrop at={at} />
      <main className="stage" key={slide.id}>{PAGES[slide.id]}</main>
      <div className="stage pointer-events-none z-[2]">
        {notes && (
          <aside className="notes board pointer-events-auto" aria-label="Notes">
            <p>{slide.say}</p>
            {slide.press && <p className="mt-2"><b>Press:</b> {slide.press}</p>}
          </aside>
        )}
        <div className="road pointer-events-auto">
          <nav className="trail" aria-label="Slides">
            {SLIDES.map((s, i) => (
              <button key={s.id} type="button" className={`stop ${i <= at ? 'done' : ''}`} aria-label={s.title} title={s.title} aria-current={i === at ? 'page' : undefined} onClick={() => go(i)}>
                {i === 0 ? <Home aria-hidden /> : i === LAST ? <Flag aria-hidden /> : i}
              </button>
            ))}
            <span className="walker" style={{ left: `calc(2.9rem + (100% - 5.8rem) * ${at / LAST})` }} aria-hidden>
              <img key={at} src={still('cat')} alt="" className="walker hop static! m-0!" />
            </span>
          </nav>
          <button type="button" className="tool" aria-label={muted ? 'Turn the sound on' : 'Turn the sound off'} title="Sound (M)" onClick={sound}>{muted ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}</button>
          <button type="button" className="tool" aria-label="Notes" aria-pressed={notes} title="Notes (N). Presenter window: P" onClick={() => setNotes(!notes)}><NotebookText aria-hidden /></button>
          <button type="button" className="tool" aria-label="Full screen" title="Full screen (F)" onClick={full}><Maximize aria-hidden /></button>
        </div>
      </div>
    </>
  )
}
