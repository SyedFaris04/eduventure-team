import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Award, Fingerprint, Flame, KeyRound, Laptop, Mail, Network, Settings2, ShieldCheck, Siren, type LucideIcon } from 'lucide-react'
import { playSfx } from '../../audio/engine'
import { useMyRoles } from '../admin/review'
import { useSession } from '../authentication/useSession'
import { cyber, cyberConnected, useMissions, useMyCertificate, type Certificate, type MissionSummary } from './api'
import { CyberFrame, CyberMessage } from './CyberFrame'
import { DevicesTab } from './DevicesTab'
import { ReportsTab } from './ReportsTab'
import { useErrorText } from './useErrorText'

const LOOK: Record<string, { icon: LucideIcon; from: string }> = {
  phishing: { icon: Mail, from: '#ff5fb0' },
  login: { icon: Fingerprint, from: '#35e0ff' },
  rsa: { icon: KeyRound, from: '#ffd257' },
  incident: { icon: Flame, from: '#ff7a5c' },
}
const TABS = [
  ['missions', ShieldCheck],
  ['reports', Siren],
  ['devices', Laptop],
] as const

/** Cyber HQ: the missions, the certificate, scam reports and the devices signed in. */
export function CyberPage() {
  const { t } = useTranslation()
  const { session } = useSession()
  const uid = session?.user.id
  const roles = useMyRoles(uid)
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('missions')
  return (
    <CyberFrame
      title={
        <>
          <ShieldCheck className="shrink-0 text-[var(--cy-cyan)]" aria-hidden /> <span className="cy-title">{t('cyber.title')}</span>
        </>
      }
      actions={
        <>
          {cyberConnected && (
            <div role="tablist" aria-label={t('cyber.title')} className="flex gap-2">
              {TABS.map(([id, Icon]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`cy-chip flex min-h-11 items-center gap-2 px-3 font-display font-semibold short:min-h-10 short:text-sm ${tab === id ? 'on' : ''}`}>
                  <Icon size={18} aria-hidden /> {t(`cyber.tabs.${id}`)}
                </button>
              ))}
            </div>
          )}
          {cyberConnected && roles.data?.includes('admin') && (
            <Link to="/cyber/control" aria-label="Control room" className="cy-btn ghost px-3!">
              <Settings2 size={18} aria-hidden />
            </Link>
          )}
        </>
      }
    >
      {!cyberConnected ? <CyberMessage>{t('cyber.notConnected')}</CyberMessage> : tab === 'missions' ? <Missions uid={uid} /> : tab === 'reports' ? uid && <ReportsTab uid={uid} /> : <DevicesTab uid={uid} />}
    </CyberFrame>
  )
}

function Missions({ uid }: { uid?: string }) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const missions = useMissions(uid)
  if (missions.isError)
    return (
      <CyberMessage>
        <p className="mb-4">{errorText(missions.error)}</p>
        <button type="button" className="cy-btn" onClick={() => void missions.refetch()}>
          {t('common.retry')}
        </button>
      </CyberMessage>
    )
  if (!missions.data) return <CyberMessage>{t('common.loading')}</CyberMessage>
  if (!missions.data.length) return <CyberMessage>{t('cyber.noMissions')}</CyberMessage>
  return (
    <div className="flex flex-col gap-5 short:gap-2">
      <p className="max-w-2xl text-lg font-semibold text-[var(--cy-dim)] short:text-sm">{t('cyber.intro')}</p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 short:grid-cols-4 short:gap-2">
        {missions.data.map((m, i) => (
          <MissionCard key={m.id} mission={m} delay={i * 70} />
        ))}
      </ul>
      <CertificateCard uid={uid} missions={missions.data} />
    </div>
  )
}

function MissionCard({ mission: m, delay }: { mission: MissionSummary; delay: number }) {
  const { t } = useTranslation()
  const { icon: Icon, from } = LOOK[m.id] ?? { icon: Network, from: '#a78bff' }
  return (
    <li className="cy-rise flex" style={{ animationDelay: `${delay}ms` }}>
      <Link to={`/cyber/${m.id}`} onClick={() => playSfx('tap')} className="cy-panel group flex w-full flex-col items-center gap-3 p-5 text-center transition-transform duration-200 hover:-translate-y-1.5 short:gap-1 short:p-2">
        <span className="grid size-20 place-items-center rounded-3xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 short:size-11 short:rounded-xl" style={{ background: `radial-gradient(circle at 30% 20%, #ffffff, ${from} 55%)`, boxShadow: `0 0 28px ${from}77` }}>
          <Icon className="size-10 text-[#070b1f] short:size-6" aria-hidden />
        </span>
        <span className="font-display text-xl font-bold short:text-sm">{m.title}</span>
        <span className="flex-1 text-sm text-[var(--cy-dim)] short:text-xs short:leading-tight">{m.summary}</span>
        <span className={`cy-chip px-3 py-1 text-center! text-sm font-bold short:py-0 short:text-xs ${m.passed ? 'right' : ''}`}>{m.passed ? t('cyber.passedBest', { percent: m.best }) : m.best === null ? t('cyber.start') : t('cyber.best', { percent: m.best })}</span>
      </Link>
    </li>
  )
}

function CertificateCard({ uid, missions }: { uid?: string; missions: MissionSummary[] }) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const errorText = useErrorText()
  const mine = useMyCertificate(uid)
  const passed = missions.filter((m) => m.passed).length
  const claim = useMutation({
    mutationFn: () => cyber<Certificate>('POST', '/certificates'),
    onSuccess: (c) => {
      playSfx('levelup')
      client.setQueryData(['cyber', 'certificate', uid], c)
    },
  })
  return (
    <section className="cy-panel flex flex-wrap items-center gap-4 p-5 short:gap-3 short:p-2">
      <Award className={`size-12 shrink-0 short:size-8 ${passed === missions.length ? 'text-[var(--cy-gold)]' : 'text-[var(--cy-dim)]'}`} aria-hidden />
      <div className="min-w-56 flex-1">
        <h2 className="text-lg font-bold short:text-base">{t('cyber.cert.title')}</h2>
        <p className="text-sm text-[var(--cy-dim)]">{claim.isError ? errorText(claim.error) : t(mine.data ? 'cyber.cert.have' : 'cyber.cert.progress', { passed, total: missions.length })}</p>
      </div>
      {mine.data ? (
        <Link to={`/verify/${mine.data.code}`} className="cy-btn gold">
          <Award size={18} aria-hidden /> {t('cyber.cert.view')}
        </Link>
      ) : (
        <button type="button" className="cy-btn gold" disabled={passed < missions.length || claim.isPending} onClick={() => claim.mutate()}>
          <Award size={18} aria-hidden /> {t('cyber.cert.claim')}
        </button>
      )}
    </section>
  )
}
