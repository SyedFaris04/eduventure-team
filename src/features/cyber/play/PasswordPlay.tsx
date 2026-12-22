import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Hammer, User } from 'lucide-react'
import { playSfx } from '../../../audio/engine'
import { solutionOf, type PlayProps } from './types'

/** Forge a passphrase out of word blocks. Blocks, not typing, so nobody types a real password into a game. */
export function PasswordPlay({ payload, busy, result, onAnswer }: PlayProps<'password'>) {
  const { t } = useTranslation()
  const [tiles, setTiles] = useState<string[]>([])
  const key = solutionOf<'password'>(result)
  const textOf = (id: string) => payload.tiles.find((x) => x.id === id)!.text
  const letters = tiles.map(textOf).join('-').length
  return (
    <div className="flex flex-col gap-3 short:gap-2">
      <p className="text-lg font-semibold short:text-sm">{payload.prompt}</p>
      <div className="grid gap-3 md:grid-cols-[14rem_1fr] short:grid-cols-[12rem_1fr] short:gap-2">
        <aside className="cy-panel p-4 short:p-2 short:text-sm">
          <h2 className="flex items-center gap-2 font-bold text-[var(--cy-gold)]">
            <User size={18} aria-hidden /> {payload.persona.name}
          </h2>
          <ul className="mt-2 list-disc ps-5 text-[var(--cy-dim)] short:mt-1">
            {payload.persona.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </aside>
        <div className="flex flex-col gap-3 short:gap-2">
          <output className="cy-panel grid min-h-14 place-items-center px-3 py-2 text-center font-display text-xl font-semibold break-all short:min-h-10 short:text-base">
            {tiles.length ? tiles.map(textOf).join('-') : <span className="text-[var(--cy-dim)]">{t('cyber.play.forgeEmpty')}</span>}
          </output>
          {/* Length only: saying which blocks are weak would give the answer away. */}
          <div className="flex items-center gap-3 text-sm font-bold">
            <div className="h-3 flex-1 overflow-hidden rounded-full bg-black/50">
              <div className="h-full rounded-full bg-gradient-to-r from-[var(--cy-red)] via-[var(--cy-gold)] to-[var(--cy-mint)] transition-[width] duration-300" style={{ width: `${Math.min(100, letters * 3)}%` }} />
            </div>
            {t('cyber.play.letters', { n: letters })}
          </div>
          <div className="flex flex-wrap gap-2">
            {payload.tiles.map((x) => (
              <button
                key={x.id}
                type="button"
                disabled={busy || Boolean(result)}
                aria-pressed={tiles.includes(x.id)}
                onClick={() => {
                  playSfx('clink')
                  setTiles((s) => (s.includes(x.id) ? s.filter((y) => y !== x.id) : [...s, x.id]))
                }}
                className={`cy-chip min-h-11 px-4 font-display font-semibold short:min-h-9 short:px-3 ${key ? (key.weak.includes(x.id) ? 'wrong' : 'right') : ''}`}
              >
                {x.text}
              </button>
            ))}
          </div>
        </div>
      </div>
      {!result && (
        <button type="button" className="cy-btn self-center" disabled={busy || !tiles.length} onClick={() => onAnswer({ tiles })}>
          <Hammer size={18} aria-hidden /> {t('cyber.play.forge')}
        </button>
      )}
    </div>
  )
}
