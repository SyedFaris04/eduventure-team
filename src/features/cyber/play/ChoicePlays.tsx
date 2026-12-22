import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowDown, ArrowUp, Check } from 'lucide-react'
import { playSfx } from '../../../audio/engine'
import { solutionOf, type PlayProps } from './types'

export function PickPlay({ payload, busy, result, onAnswer }: PlayProps<'pick'>) {
  const { t } = useTranslation()
  const [picked, setPicked] = useState<string[]>([])
  const key = solutionOf<'pick'>(result)
  const choose = (id: string) => {
    playSfx('tap')
    setPicked((s) => (!payload.many ? [id] : s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  }
  return (
    <div className="flex flex-col gap-3 short:gap-2">
      <p className="text-lg font-semibold short:text-base">{payload.prompt}</p>
      <div className="grid gap-3 md:grid-cols-2 short:grid-cols-2 short:gap-2">
        {payload.options.map((o) => (
          <button
            key={o.id}
            type="button"
            disabled={busy || Boolean(result)}
            aria-pressed={picked.includes(o.id)}
            onClick={() => choose(o.id)}
            className={`cy-chip min-h-14 px-4 py-3 font-semibold short:min-h-11 short:py-1.5 short:text-sm ${key ? (key.picked.includes(o.id) ? 'right' : picked.includes(o.id) ? 'wrong' : '') : ''}`}
          >
            {o.text}
          </button>
        ))}
      </div>
      {!result && (
        <button type="button" className="cy-btn self-center" disabled={busy || !picked.length} onClick={() => onAnswer({ picked })}>
          <Check size={18} aria-hidden /> {t('cyber.play.lockIn')}
        </button>
      )}
    </div>
  )
}

export function OrderPlay({ payload, busy, result, onAnswer }: PlayProps<'order'>) {
  const { t } = useTranslation()
  const [order, setOrder] = useState(() => payload.steps.map((s) => s.id))
  const key = solutionOf<'order'>(result)
  const move = (i: number, by: number) => {
    playSfx('tap')
    setOrder((o) => {
      const next = [...o]
      ;[next[i], next[i + by]] = [next[i + by], next[i]]
      return next
    })
  }
  const shown = key ? key.order : order
  return (
    <div className="flex flex-col gap-3 short:gap-2">
      <p className="text-lg font-semibold short:text-base">{payload.prompt}</p>
      <ol className="flex flex-col gap-2 short:gap-1.5">
        {shown.map((id, i) => {
          const text = payload.steps.find((s) => s.id === id)!.text
          return (
            <li key={id} className={`cy-chip flex items-center gap-3 px-3 py-2 short:py-1 short:text-sm ${key ? (order[i] === id ? 'right' : 'wrong') : ''}`}>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--cy-cyan)] font-display font-bold text-[#04122b] short:size-6">{i + 1}</span>
              <span className="flex-1 font-semibold">{text}</span>
              {!result && (
                <span className="flex gap-1">
                  <button type="button" className="cy-chip grid size-10 place-items-center short:size-9" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label={t('cyber.play.up', { text })}>
                    <ArrowUp size={18} aria-hidden className={i === 0 ? 'opacity-30' : ''} />
                  </button>
                  <button type="button" className="cy-chip grid size-10 place-items-center short:size-9" disabled={busy || i === shown.length - 1} onClick={() => move(i, 1)} aria-label={t('cyber.play.down', { text })}>
                    <ArrowDown size={18} aria-hidden className={i === shown.length - 1 ? 'opacity-30' : ''} />
                  </button>
                </span>
              )}
            </li>
          )
        })}
      </ol>
      {!result && (
        <button type="button" className="cy-btn self-center" disabled={busy} onClick={() => onAnswer({ order })}>
          <Check size={18} aria-hidden /> {t('cyber.play.lockIn')}
        </button>
      )}
    </div>
  )
}
