import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { KeyRound, Lock, LockOpen } from 'lucide-react'
import { playSfx } from '../../../audio/engine'
import { modPow, privateExponent, rsaAnswerOk } from '../../../../server/api/src/game/rules'
import type { PlayProps } from './types'

/** One step of making and using an RSA key pair. The key machine does the big sums; choosing the right key is the puzzle. */
export function RsaPlay({ payload: q, busy, result, onAnswer }: PlayProps<'rsa'>) {
  const { t } = useTranslation()
  const [value, setValue] = useState<number | null>(null)
  const [power, setPower] = useState(1)
  const n = q.p * q.q
  const phi = (q.p - 1) * (q.q - 1)
  const base = q.step === 'encrypt' ? q.message : q.step === 'decrypt' ? q.cipher : undefined
  // What is known by now: each step uncovers one more number of the key pair.
  const at = ['n', 'phi', 'e', 'd', 'encrypt', 'decrypt'].indexOf(q.step)
  const facts: [string, number | string][] = [['p', q.p], ['q', q.q], ['n', at > 0 ? n : '?'], ['φ(n)', at > 1 ? phi : '?'], ['e', at > 2 ? q.e! : '?'], ['d', at > 3 ? privateExponent(q.e!, phi) : '?']]
  const open = result?.correct ?? false

  return (
    <div className="flex flex-col gap-3 short:gap-2">
      <p className="text-lg font-semibold short:text-sm">{q.prompt}</p>
      <div className="grid items-center gap-4 md:grid-cols-[12rem_1fr] short:grid-cols-[8rem_1fr] short:gap-3">
        <div className="grid place-items-center">
          <div className={`grid size-36 place-items-center rounded-full border-4 transition-all duration-700 short:size-24 ${open ? 'rotate-[360deg] border-[var(--cy-mint)] shadow-[0_0_44px_rgb(63_242_168/0.6)]' : 'border-[var(--cy-cyan)] shadow-[0_0_30px_rgb(53_224_255/0.4)]'} ${result && !open ? 'cy-shake border-[var(--cy-red)]!' : ''}`}>
            {open ? <LockOpen className="size-16 text-[var(--cy-mint)] short:size-10" aria-hidden /> : <Lock className="size-16 text-[var(--cy-cyan)] short:size-10" aria-hidden />}
          </div>
        </div>
        <div className="flex flex-col gap-3 short:gap-2">
          <dl className="grid grid-cols-6 gap-2 text-center">
            {facts.map(([k, v]) => (
              <div key={k} className={`cy-chip px-1 py-1.5 text-center! ${v === '?' ? 'opacity-55' : 'on'}`}>
                <dt className="text-xs font-bold text-[var(--cy-dim)]">{k}</dt>
                <dd className="font-display text-xl font-bold short:text-base">{v}</dd>
              </div>
            ))}
          </dl>
          {q.step === 'd' && (
            <Machine label={t('cyber.play.tryD')} value={power} max={phi - 1} onChange={setPower} disabled={Boolean(result)}>
              {q.e} × {power} = {q.e! * power} → <b className="text-[var(--cy-gold)]">{(q.e! * power) % phi}</b>
            </Machine>
          )}
          {base !== undefined && (
            <Machine label={t('cyber.play.keyMachine')} value={power} max={phi - 1} onChange={setPower} disabled={Boolean(result)}>
              {base}
              <sup>{power}</sup> mod {n} = <b className="text-[var(--cy-gold)]">{modPow(base, power, n)}</b>
            </Machine>
          )}
          <div className="grid grid-cols-4 gap-2">
            {q.options.map((o) => (
              <button
                key={o}
                type="button"
                disabled={busy || Boolean(result)}
                aria-pressed={value === o}
                onClick={() => {
                  playSfx('tap')
                  setValue(o)
                }}
                className={`cy-chip min-h-12 text-center! font-display text-xl font-bold short:min-h-10 short:text-base ${result ? (rsaAnswerOk(q, o) ? 'right' : value === o ? 'wrong' : '') : ''}`}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
      </div>
      {!result && (
        <button type="button" className="cy-btn self-center" disabled={busy || value === null} onClick={() => onAnswer({ value: value! })}>
          <KeyRound size={18} aria-hidden /> {t('cyber.play.turnKey')}
        </button>
      )}
    </div>
  )
}

function Machine({ label, value, max, onChange, disabled, children }: { label: string; value: number; max: number; onChange: (n: number) => void; disabled: boolean; children: React.ReactNode }) {
  return (
    <div className="cy-panel flex flex-wrap items-center gap-3 px-4 py-2 short:px-3 short:py-1">
      <label className="flex min-w-40 flex-1 items-center gap-3 text-sm font-bold">
        {label}
        <input type="range" min={1} max={max} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className="min-w-20 flex-1 accent-[var(--cy-cyan)]" />
      </label>
      <output className="min-w-44 text-end font-display text-lg font-semibold short:text-base">{children}</output>
    </div>
  )
}
