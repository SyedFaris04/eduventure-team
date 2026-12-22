import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RotateCcw, ShieldCheck } from 'lucide-react'
import { playSfx } from '../../../audio/engine'
import { networkStart, networkTurn } from '../../../../server/api/src/game/rules'
import type { PlayProps } from './types'

/** Stop the ransomware: tap a machine to unplug it, and the infection crosses every live cable. */
export function NetworkPlay({ payload: net, busy, result, onAnswer }: PlayProps<'network'>) {
  const { t } = useTranslation()
  const [moves, setMoves] = useState<string[]>([])
  const state = useMemo(() => moves.reduce((s, m) => networkTurn(net, s, m), networkStart(net)), [net, moves])
  const at = (id: string) => net.nodes.find((n) => n.id === id)!
  const locked = busy || Boolean(result) || state.over

  const unplug = (id: string) => {
    if (locked || state.isolated.includes(id)) return
    const next = networkTurn(net, state, id)
    playSfx(next.infected.length > state.infected.length ? 'wrong' : 'clink')
    setMoves([...moves, id])
  }
  // The plot is 100 wide and 56 tall; node heights are percentages of it.
  const y = (v: number) => 4 + v * 0.44

  return (
    <div className="flex flex-col gap-3 short:gap-2">
      <p className="text-lg font-semibold short:text-sm">{net.prompt}</p>
      <div className="cy-panel p-2">
        <svg viewBox="0 0 100 54" className="mx-auto block max-h-[52dvh] w-full short:max-h-[46dvh]" role="group" aria-label={t('cyber.play.network')}>
          {net.links.map(([a, b]) => {
            const [m, n] = [at(a), at(b)]
            const cut = state.isolated.includes(a) || state.isolated.includes(b)
            const hot = !cut && (state.infected.includes(a) || state.infected.includes(b))
            return <line key={a + b} x1={m.x} y1={y(m.y)} x2={n.x} y2={y(n.y)} stroke={cut ? '#4a5582' : hot ? '#ff6b7d' : '#35e0ff'} strokeWidth={cut ? 0.35 : 0.7} strokeDasharray={cut ? '1 2' : undefined} opacity={cut ? 0.5 : 0.9} className={cut ? undefined : 'cy-flow'} />
          })}
          {net.nodes.map((n) => {
            const sick = state.infected.includes(n.id)
            const off = state.isolated.includes(n.id)
            const colour = sick ? '#ff6b7d' : off ? '#7d8bb8' : n.critical ? '#ffd257' : '#3ff2a8'
            const status = t(`cyber.play.${sick ? 'infected' : off ? 'unplugged' : 'clean'}`)
            return (
              <g
                key={n.id}
                role="button"
                tabIndex={locked || off ? -1 : 0}
                aria-disabled={locked || off}
                aria-label={`${n.label}: ${status}`}
                onClick={() => unplug(n.id)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return
                  e.preventDefault()
                  unplug(n.id)
                }}
                className={locked || off ? '' : 'cursor-pointer'}
              >
                {/* A generous invisible target for thumbs. */}
                <circle cx={n.x} cy={y(n.y)} r={8} fill="transparent" />
                {sick && !off && <circle cx={n.x} cy={y(n.y)} r={6} fill={colour} opacity={0.35} className="cy-pulse" />}
                <rect x={n.x - 4.6} y={y(n.y) - 3.6} width={9.2} height={6.4} rx={1.2} fill="#0a1236" stroke={colour} strokeWidth={0.7} />
                <text x={n.x} y={y(n.y) + 1.3} textAnchor="middle" fontSize={4} aria-hidden>
                  {sick ? '🔒' : off ? '🔌' : n.critical ? '💾' : '🖥️'}
                </text>
                <text x={n.x} y={y(n.y) + 6.4} textAnchor="middle" fontSize={2.9} fontWeight={700} fill={colour}>
                  {n.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3" aria-live="polite">
        <span className="font-bold">{t('cyber.play.netScore', { clean: net.nodes.length - state.infected.length, total: net.nodes.length })}</span>
        {!result && (
          <>
            <button type="button" className="cy-btn ghost" disabled={busy || !moves.length} onClick={() => setMoves([])}>
              <RotateCcw size={18} aria-hidden /> {t('cyber.play.restart')}
            </button>
            <button type="button" className="cy-btn" disabled={busy || !state.over} onClick={() => onAnswer({ moves })}>
              <ShieldCheck size={18} aria-hidden /> {t('cyber.play.contain')}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
