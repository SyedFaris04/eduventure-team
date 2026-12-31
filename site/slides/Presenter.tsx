import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { SLIDES } from './content'
import { isTyping, keyTarget, linkWindows } from './sync'

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/** The presenter's own window (key P): what to say and press, what may be asked, what comes next, and the time. */
export function Presenter() {
  const [at, setAt] = useState(() => Math.max(0, Math.min(SLIDES.length - 1, Number(location.hash.slice(1)) || 0)))
  const [secs, setSecs] = useState(0)
  const line = useRef<ReturnType<typeof linkWindows> | null>(null)
  useEffect(() => {
    const l = (line.current = linkWindows(setAt))
    const t = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => {
      l.close()
      clearInterval(t)
    }
  }, [])
  const go = (n: number) => {
    const to = Math.max(0, Math.min(SLIDES.length - 1, n))
    setAt(to)
    line.current?.tell(to)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.key, document.activeElement)) return
      const to = keyTarget(e.key, at, SLIDES.length)
      if (to !== null) go(to)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const s = SLIDES[at]
  return (
    <main className="h-dvh overflow-y-auto bg-[#fff6e3] p-[24px] text-[22px] leading-[1.45]">
      <header className="flex items-center gap-[16px]">
        <h1 className="flex-1 font-display text-[30px] font-bold">{at ? `${at}. ` : ''}{s.title}</h1>
        <output className="font-display text-[34px] font-bold tabular-nums">{clock(secs)}</output>
        <button type="button" aria-label="Start the clock again" className="tool size-[46px]! [&_svg]:size-[22px]!" onClick={() => setSecs(0)}><RotateCcw aria-hidden /></button>
        <button type="button" aria-label="Previous slide" className="tool size-[46px]! [&_svg]:size-[22px]!" onClick={() => go(at - 1)}><ChevronLeft aria-hidden /></button>
        <button type="button" aria-label="Next slide" className="tool size-[46px]! [&_svg]:size-[22px]!" onClick={() => go(at + 1)}><ChevronRight aria-hidden /></button>
      </header>
      <p className="mt-[18px]">{s.say}</p>
      {s.press && <p className="mt-[16px] rounded-[12px] bg-gold/50 p-[12px]"><b>Press:</b> {s.press}</p>}
      {s.ask && (
        <dl className="mt-[18px]">
          {s.ask.map(([q, a]) => (
            <div key={q} className="mt-[10px]"><dt className="font-bold">{q}</dt><dd>{a}</dd></div>
          ))}
        </dl>
      )}
      {SLIDES[at + 1] && <p className="mt-[22px] text-[#5c4633]">Next: {SLIDES[at + 1].title}</p>}
    </main>
  )
}
