import { useRef, useState, type KeyboardEvent } from 'react'
import { Camera } from 'lucide-react'
import type { SiteCopy } from '../App'
import { Section, shot } from '../ui'

type Key = keyof SiteCopy['gameplay']['items']
// Every picture here comes from the real game (tests/e2e/site-shots.spec.ts), so it can be called gameplay.
const ITEMS: { key: Key; shot: string }[] = [
  { key: 'explore', shot: 'play-explore' },
  { key: 'battle', shot: 'play-battle' },
  { key: 'phishing', shot: 'play-phishing' },
  { key: 'creator', shot: 'play-creator' },
  { key: 'missions', shot: 'play-cyber' },
  { key: 'certificate', shot: 'play-certificate' },
]

/** A large screenshot and a row of thumbnails to choose from (click, tap or the arrow keys). */
export function Gameplay({ t }: { t: SiteCopy }) {
  const [i, setI] = useState(0)
  const thumbs = useRef<(HTMLButtonElement | null)[]>([])
  const item = ITEMS[i]
  const text = t.gameplay.items[item.key]
  const go = (n: number) => {
    const next = (n + ITEMS.length) % ITEMS.length
    setI(next)
    thumbs.current[next]?.focus()
  }
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') (e.preventDefault(), go(i + 1))
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') (e.preventDefault(), go(i - 1))
  }

  return (
    <Section id="gameplay" title={t.gameplay.title} lead={t.gameplay.lead}>
      <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <figure className="glass relative overflow-hidden rounded-3xl p-2">
          <img key={item.shot} src={shot(item.shot)} alt={text.title} width={1280} height={720} loading="lazy" decoding="async" className="pop aspect-video w-full rounded-2xl object-cover" />
          <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full border-2 border-wood bg-cream px-3 py-0.5 text-xs font-bold text-glow">
            <Camera size={14} aria-hidden /> {t.gameplay.real}
          </span>
          <figcaption className="px-3 pt-4 pb-2">
            <p className="font-display text-2xl font-bold text-star">{text.title}</p>
            <p className="mt-1 text-mist">{text.text}</p>
          </figcaption>
        </figure>
        <div role="group" aria-label={t.gameplay.choose} className="grid grid-cols-3 gap-3 lg:grid-cols-2 lg:content-start">
          {ITEMS.map((it, k) => (
            <button
              key={it.key}
              ref={(el) => {
                thumbs.current[k] = el
              }}
              type="button"
              aria-pressed={k === i}
              aria-label={t.gameplay.items[it.key].title}
              onClick={() => setI(k)}
              onKeyDown={keys}
              className={`overflow-hidden rounded-xl border-2 transition ${k === i ? 'border-wood-dark shadow-[0_0_0_3px_var(--color-gold)]' : 'border-wood/30 opacity-75 hover:opacity-100'}`}
            >
              <img src={shot(it.shot)} alt="" width={320} height={180} loading="lazy" decoding="async" className="aspect-video w-full object-cover" />
            </button>
          ))}
        </div>
      </div>
    </Section>
  )
}
