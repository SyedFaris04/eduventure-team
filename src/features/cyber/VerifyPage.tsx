import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, Copy, Printer, Search, ShieldX } from 'lucide-react'
import { verifyText } from '../../../server/api/src/game/sealing'
import { appUrl, withBase } from '../../app/base'
import { cyber, CyberError, cyberConnected, useKeys, type Certificate, type CertificateBody } from './api'
import { CyberFrame, CyberMessage } from './CyberFrame'
import { useErrorText } from './useErrorText'

/** Checks a certificate, open to anyone. The RSA signature is checked here, in the visitor's own browser. */
export function VerifyPage() {
  const { t } = useTranslation()
  const { code } = useParams()
  const navigate = useNavigate()
  const errorText = useErrorText()
  const [typed, setTyped] = useState(code ?? '')
  const cert = useQuery({ queryKey: ['cyber', 'verify', code], enabled: cyberConnected && Boolean(code), retry: false, queryFn: () => cyber<Certificate>('GET', `/verify/${encodeURIComponent(code!)}`, undefined, true) })
  return (
    <CyberFrame back="/" title={<span className="cy-title">{t('cyber.verify.title')}</span>}>
      <div className="flex flex-col gap-4 short:gap-2 print:hidden">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (typed.trim()) navigate(`/verify/${encodeURIComponent(typed.trim().toUpperCase())}`)
          }}
        >
          <input className="cy-input flex-1 font-display tracking-widest uppercase" aria-label={t('cyber.verify.code')} placeholder="EDU-XXXX-XXXX-XXXX" maxLength={24} value={typed} onChange={(e) => setTyped(e.target.value)} />
          <button type="submit" className="cy-btn" disabled={!cyberConnected}>
            <Search size={18} aria-hidden /> {t('cyber.verify.check')}
          </button>
        </form>
      </div>
      {!cyberConnected ? (
        <CyberMessage>{t('cyber.notConnected')}</CyberMessage>
      ) : cert.isError ? (
        <CyberMessage>{cert.error instanceof CyberError && cert.error.code === 'not_found' ? t('cyber.verify.none') : errorText(cert.error)}</CyberMessage>
      ) : cert.data ? (
        <Checked key={cert.data.code} cert={cert.data} />
      ) : code ? (
        <CyberMessage>{t('common.loading')}</CyberMessage>
      ) : (
        <CyberMessage>{t('cyber.verify.intro')}</CyberMessage>
      )}
    </CyberFrame>
  )
}

function Checked({ cert }: { cert: Certificate }) {
  const { t, i18n } = useTranslation()
  const errorText = useErrorText()
  const keys = useKeys()
  const real = JSON.parse(cert.payload) as CertificateBody
  const [name, setName] = useState(real.name)
  const [valid, setValid] = useState<boolean | null>(null)
  const [copied, setCopied] = useState(false)
  const forged = name !== real.name
  // The text is signed exactly as it was written, so a forger's version is the same text with another name in it.
  const text = forged ? JSON.stringify({ ...real, name }) : cert.payload

  useEffect(() => {
    if (!keys.data) return
    let live = true
    void verifyText(keys.data.sign.jwk, text, cert.signature)
      .then((ok) => ok && cert.keyId === keys.data.sign.keyId, () => false)
      .then((ok) => live && setValid(ok))
    return () => void (live = false)
  }, [keys.data, text, cert])

  const good = valid === true && !cert.revoked
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[3fr_2fr] short:mt-2 short:grid-cols-[3fr_2fr] short:gap-2">
      <article className="cy-rise relative overflow-hidden rounded-3xl border-4 border-[var(--cy-gold)] bg-[linear-gradient(150deg,#16235f,#0a1236_55%,#2b1a5c)] p-8 text-center shadow-[0_0_40px_rgb(255_210_87/0.25)] short:p-3 print:border-black print:bg-none print:text-black print:shadow-none">
        <img src={withBase('/branding/logo/eduventure-symbol.svg')} alt="" className="mx-auto size-16 short:size-9" />
        <p className="mt-2 font-display text-sm font-semibold tracking-[0.3em] text-[var(--cy-cyan)] uppercase short:mt-0 short:text-xs print:text-black">{t('cyber.cert.title')}</p>
        <h2 className="my-3 font-display text-4xl font-bold break-words text-[var(--cy-gold)] short:my-1 short:text-2xl print:text-black">{name || '…'}</h2>
        <p className="mx-auto max-w-md short:text-sm">{t('cyber.cert.body')}</p>
        <ul className="mx-auto mt-4 grid max-w-md grid-cols-2 gap-2 text-sm short:mt-2 short:gap-1 short:text-xs">
          {real.missions.map((m) => (
            <li key={m.title} className="cy-chip flex justify-between gap-2 px-3 py-1">
              <span>{m.title}</span> <b>{m.percent}%</b>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-[var(--cy-dim)] short:mt-1 short:text-xs print:text-black">
          {new Date(real.issuedAt).toLocaleDateString(i18n.language, { dateStyle: 'long' })} · {real.code}
        </p>
      </article>

      <div className="flex flex-col gap-3 short:gap-2 print:hidden">
        <section role="status" className={`cy-panel flex items-center gap-3 border-2! p-4 short:p-2 ${valid === null ? '' : good ? 'border-[var(--cy-mint)]!' : 'cy-shake border-[var(--cy-red)]!'}`}>
          {good ? <BadgeCheck className="size-10 shrink-0 text-[var(--cy-mint)]" aria-hidden /> : <ShieldX className="size-10 shrink-0 text-[var(--cy-red)]" aria-hidden />}
          <div>
            <h3 className="text-lg font-bold short:text-base">{keys.isError ? errorText(keys.error) : t(valid === null ? 'common.loading' : cert.revoked ? 'cyber.verify.revoked' : valid ? 'cyber.verify.valid' : 'cyber.verify.invalid')}</h3>
            <p className="text-sm text-[var(--cy-dim)]">RSA-PSS · 3072 bit · SHA-256</p>
          </div>
        </section>
        <section className="cy-panel flex flex-col gap-2 p-4 short:gap-1 short:p-2 short:text-sm">
          <label className="flex flex-col gap-1 font-bold">
            {t('cyber.verify.forge')}
            <input className="cy-input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <p className="text-sm text-[var(--cy-dim)] short:text-xs">{t('cyber.verify.forgeHelp')}</p>
          {forged && (
            <button type="button" className="cy-btn ghost self-start" onClick={() => setName(real.name)}>
              {t('cyber.verify.undo')}
            </button>
          )}
        </section>
        <details className="cy-panel p-4 text-sm short:hidden">
          <summary className="cursor-pointer font-bold">{t('cyber.verify.signature')}</summary>
          <code className="mt-2 block text-xs break-all text-[var(--cy-mint)]">{cert.signature}</code>
        </details>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="cy-btn ghost"
            onClick={() =>
              void navigator.clipboard?.writeText(appUrl(`/verify/${real.code}`)).then(
                () => setCopied(true),
                () => undefined,
              )
            }
          >
            <Copy size={18} aria-hidden /> {t(copied ? 'cyber.verify.copied' : 'cyber.verify.copy')}
          </button>
          <button type="button" className="cy-btn ghost" disabled={forged} onClick={() => window.print()}>
            <Printer size={18} aria-hidden /> {t('cyber.verify.print')}
          </button>
        </div>
      </div>
    </div>
  )
}
