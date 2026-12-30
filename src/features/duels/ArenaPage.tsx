import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Bot, Swords, Trophy } from 'lucide-react'
import { Button, buttonClasses } from '../../components/ui'
import { useShortScreen } from '../../app/useShortScreen'
import { hasFastWebGL } from '../../world3d/webgl'
import { useSession } from '../authentication/useSession'
import { usePresence } from '../friends/friendsApi'
import { SceneBackdrop } from '../landing/SceneBackdrop'
import { DuelError, joinArena, startPractice, useLeaderboard, useMyDuels } from './duelsApi'
import { RankBadge } from './RankBadge'
import { DuelInvites } from './DuelInvites'

const box = 'rounded-2xl border-[3px] border-wood bg-cream/95 p-3 shadow-[0_3px_0_var(--color-wood-dark)] short:p-2'

/** The arena (decision #78): find a real opponent, see my title, and this week's leaderboard. */
export function ArenaPage() {
  const { t, i18n } = useTranslation()
  const short = useShortScreen()
  const navigate = useNavigate()
  const uid = useSession().session?.user.id
  usePresence(uid)
  const board = useLeaderboard(uid).data
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canPractise = useMyDuels(uid).data?.practice ?? false
  // The colosseum loads while the player reads, so the fight's walk in isn't missed.
  useEffect(() => {
    if (hasFastWebGL()) void import('../../world3d/arena/ArenaScene').catch(() => undefined)
  }, [])

  const enter = async (start: () => Promise<{ duel_id: string }>) => {
    setBusy(true)
    setError(null)
    try {
      navigate(`/duel/${(await start()).duel_id}`)
    } catch (e) {
      setError(t(e instanceof DuelError ? e.message : 'duels.errors.generic'))
      setBusy(false)
    }
  }
  const rows = board?.rows.slice(0, short ? 6 : 20) ?? []

  return (
    <main className="relative min-h-dvh short:h-dvh short:overflow-hidden">
      <SceneBackdrop mood="arena" />
      <div className="relative mx-auto flex max-w-4xl flex-col gap-3 px-4 py-6 short:h-dvh short:gap-2 short:py-2">
        <header className="flex items-center gap-3 short:gap-2">
          <Link to="/home" aria-label={t('common.back')} className={buttonClasses('secondary', 'md', 'px-3!')}>
            <ArrowLeft size={18} className="rtl:rotate-180" aria-hidden />
          </Link>
          <h1 className="flex items-center gap-2 rounded-full bg-cream/90 px-4 py-1 text-2xl font-bold text-wood-dark short:py-0.5 short:text-lg">
            <Swords aria-hidden /> {t('duels.arena')}
          </h1>
        </header>
        {!board ? (
          <p className={box}>{t('common.loading')}</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] short:min-h-0 short:flex-1 short:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] short:gap-2">
            <section aria-label={t('duels.yourRank')} className={`${box} flex flex-col gap-2`}>
              <p className="text-sm text-wood-dark/90 short:text-xs">{t('duels.arenaHelp')}</p>
              <p className="flex items-center gap-2 font-display font-bold">
                {t('duels.yourTitle')} <RankBadge title={board.me.title} />
              </p>
              <p className="text-sm font-semibold">{t('duels.yourWeek', { points: board.me.points, wins: board.me.wins })}</p>
              {board.can_play ? (
                <Button disabled={busy} onClick={() => void enter(joinArena)} className="short:min-h-9">
                  <Swords size={18} aria-hidden /> {t('duels.find')}
                </Button>
              ) : (
                <p className="font-semibold">{t(`duels.reason.${board.reason ?? 'other'}`, { defaultValue: t('duels.reason.other') })}</p>
              )}
              {canPractise && (
                <>
                  <Button variant="secondary" disabled={busy} onClick={() => void enter(startPractice)} className="short:min-h-9">
                    <Bot size={18} aria-hidden /> {t('duels.practice')}
                  </Button>
                  <p className="text-xs font-semibold text-wood-dark/80">{t('duels.practiceHelp')}</p>
                </>
              )}
              {error && <p role="alert" className="rounded-xl border-2 border-danger bg-danger/10 p-2 text-sm font-semibold">{error}</p>}
            </section>
            <section className={`${box} flex min-h-0 flex-col gap-1`}>
              <p className="flex items-center gap-2 font-display font-bold text-wood-dark">
                <Trophy size={18} aria-hidden /> {t('duels.leaderboard')}
                <span className="ms-auto text-xs font-semibold text-wood-dark">
                  {t('duels.weekEnds', { date: new Date(board.ends_at).toLocaleDateString(i18n.language, { weekday: 'long', day: 'numeric', month: 'short' }) })}
                </span>
              </p>
              {rows.length === 0 ? (
                <p className="text-sm font-semibold text-wood-dark/80">{t('duels.leaderboardEmpty')}</p>
              ) : (
                <table aria-label={t('duels.leaderboard')} className="w-full text-sm short:text-xs">
                  <thead>
                    <tr className="text-start text-xs text-wood-dark">
                      <th className="text-start">#</th>
                      <th className="text-start">{t('duels.player')}</th>
                      <th className="text-start">{t('duels.titleCol')}</th>
                      <th className="text-end">{t('duels.points')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={`${r.rank}:${r.name}:${r.me}`} className={r.me ? 'bg-gold/30 font-bold' : ''}>
                        <td className="py-0.5">{r.rank}</td>
                        <td className="max-w-32 truncate py-0.5">{r.me ? t('duels.you') : (r.name ?? t('duels.someone'))}</td>
                        <td className="py-0.5"><RankBadge title={r.title} /></td>
                        <td className="py-0.5 text-end">{r.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </div>
        )}
      </div>
      <DuelInvites />
    </main>
  )
}
