import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Flag, Mail, ShieldAlert, ShieldCheck } from 'lucide-react'
import { playSfx } from '../../../audio/engine'
import { solutionOf, type PlayProps } from './types'

/** An email to inspect: tap what looks wrong, then report it or trust it. */
export function EmailPlay({ payload, busy, result, onAnswer }: PlayProps<'email'>) {
  const { t } = useTranslation()
  const [flags, setFlags] = useState<string[]>([])
  const key = solutionOf<'email'>(result)
  const toggle = (id: string) => {
    playSfx('tap')
    setFlags((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))
  }
  const part = (id: string, content: React.ReactNode, className = '') => (
    <button
      key={id}
      type="button"
      disabled={busy || Boolean(result)}
      aria-pressed={flags.includes(id)}
      onClick={() => toggle(id)}
      className={`cy-chip flag flex w-full items-start gap-2 px-3 py-2 short:py-1 ${key ? (key.clues.includes(id) ? 'wrong' : '') : ''} ${className}`}
    >
      <span className="min-w-0 flex-1 break-words">{content}</span>
      {(flags.includes(id) || key?.clues.includes(id)) && <Flag size={16} className="mt-1 shrink-0 text-[var(--cy-pink)]" aria-label={t('cyber.play.flagged')} />}
    </button>
  )
  return (
    <div className="flex flex-col gap-3 short:gap-2">
      <p className="font-semibold text-[var(--cy-dim)] short:text-sm">{t('cyber.play.emailHelp')}</p>
      <article className="cy-panel flex flex-col gap-2 p-4 short:gap-1 short:p-2 short:text-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold short:text-base">
          <Mail size={20} aria-hidden /> {payload.subject}
        </h2>
        {part(
          'from',
          <>
            <b>{payload.from.name}</b> <span className="text-[var(--cy-cyan)]">&lt;{payload.from.address}&gt;</span>
          </>,
        )}
        {payload.parts.map((p) => part(p.id, p.text))}
      </article>
      {!result && (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="cy-btn danger" disabled={busy} onClick={() => onAnswer({ phish: true, clues: flags })}>
            <ShieldAlert size={20} aria-hidden /> {t('cyber.play.report')}
          </button>
          <button type="button" className="cy-btn" disabled={busy} onClick={() => onAnswer({ phish: false, clues: [] })}>
            <ShieldCheck size={20} aria-hidden /> {t('cyber.play.trust')}
          </button>
        </div>
      )}
    </div>
  )
}
