import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, CircleCheck, CircleX, RotateCcw, ShieldCheck } from 'lucide-react'
import { ITEM_POINTS, type Answer, type PublicItem } from '../../../server/api/src/game/types'
import { playSfx } from '../../audio/engine'
import { useSession } from '../authentication/useSession'
import { cyber, CyberError, cyberConnected, type AnswerResult, type Attempt } from './api'
import { CyberFrame, CyberMessage } from './CyberFrame'
import { OrderPlay, PickPlay } from './play/ChoicePlays'
import { EmailPlay } from './play/EmailPlay'
import { NetworkPlay } from './play/NetworkPlay'
import { PasswordPlay } from './play/PasswordPlay'
import { RsaPlay } from './play/RsaPlay'
import { useErrorText } from './useErrorText'

function Item({ item, ...rest }: { item: PublicItem; busy: boolean; result: AnswerResult | null; onAnswer: (a: Answer) => void }) {
  switch (item.kind) {
    case 'email':
      return <EmailPlay payload={item.payload} {...rest} />
    case 'password':
      return <PasswordPlay payload={item.payload} {...rest} />
    case 'order':
      return <OrderPlay payload={item.payload} {...rest} />
    case 'pick':
      return <PickPlay payload={item.payload} {...rest} />
    case 'rsa':
      return <RsaPlay payload={item.payload} {...rest} />
    case 'network':
      return <NetworkPlay payload={item.payload} {...rest} />
  }
}

export function MissionPage() {
  const { t } = useTranslation()
  const { mission = '' } = useParams()
  const uid = useSession().session?.user.id
  const errorText = useErrorText()
  const [round, setRound] = useState(0)
  const attempt = useQuery({
    queryKey: ['cyber', 'attempt', uid, mission, round],
    enabled: cyberConnected && Boolean(uid),
    staleTime: Infinity,
    gcTime: 0, // coming back later asks the server where this attempt had got to
    queryFn: () => cyber<Attempt>('POST', `/missions/${encodeURIComponent(mission)}/attempts`),
  })
  return (
    <CyberFrame back="/cyber" title={<span className="cy-title">{attempt.data?.title ?? t('cyber.title')}</span>}>
      {!cyberConnected ? (
        <CyberMessage>{t('cyber.notConnected')}</CyberMessage>
      ) : attempt.isError ? (
        <CyberMessage>
          <p className="mb-4">{errorText(attempt.error)}</p>
          <button type="button" className="cy-btn" onClick={() => void attempt.refetch()}>
            {t('common.retry')}
          </button>
        </CyberMessage>
      ) : attempt.data ? (
        <Play key={attempt.data.attemptId} attempt={attempt.data} onAgain={() => setRound((r) => r + 1)} />
      ) : (
        <CyberMessage>{t('common.loading')}</CyberMessage>
      )}
    </CyberFrame>
  )
}

function Play({ attempt, onAgain }: { attempt: Attempt; onAgain: () => void }) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const errorText = useErrorText()
  const [points, setPoints] = useState<Record<string, number>>(() => Object.fromEntries(attempt.done.map((d) => [d.itemId, d.points])))
  const [index, setIndex] = useState(() => Math.max(0, attempt.items.findIndex((i) => !attempt.done.some((d) => d.itemId === i.id))))
  const [result, setResult] = useState<AnswerResult | null>(null)
  const [finished, setFinished] = useState<AnswerResult['end']>(null)
  const item = attempt.items[index]

  const send = useMutation({
    mutationFn: (answer: Answer) => cyber<AnswerResult>('POST', `/attempts/${attempt.attemptId}/answers`, { itemId: item.id, answer }),
    onSuccess: (r) => {
      playSfx(r.correct ? 'correct' : 'wrong')
      setPoints((p) => ({ ...p, [item.id]: r.points }))
      setResult(r)
      if (r.end) void client.invalidateQueries({ queryKey: ['cyber', 'missions'] })
    },
    onError: (e) => {
      // Already answered in another tab: ask the server where this attempt really is.
      if (e instanceof CyberError && ['already_answered', 'finished'].includes(e.code)) onAgain()
    },
  })
  const next = () => {
    if (result?.end) {
      playSfx(result.end.passed ? 'victory' : 'defeat')
      return setFinished(result.end)
    }
    setResult(null)
    setIndex(attempt.items.findIndex((i, k) => k > index && points[i.id] === undefined))
  }

  if (finished) return <Finish end={finished} passPercent={attempt.passPercent} onAgain={onAgain} />

  return (
    <div className="flex flex-col gap-4 short:gap-2">
      <ol className="flex gap-2" aria-label={t('cyber.play.progress', { n: index + 1, total: attempt.items.length })}>
        {attempt.items.map((i, k) => {
          const got = points[i.id]
          return <li key={i.id} className={`h-2.5 flex-1 rounded-full transition-colors short:h-1.5 ${got === undefined ? (k === index ? 'bg-[var(--cy-cyan)] shadow-[0_0_10px_var(--cy-cyan)]' : 'bg-white/15') : got >= ITEM_POINTS * 0.6 ? 'bg-[var(--cy-mint)]' : 'bg-[var(--cy-red)]'}`} />
        })}
      </ol>
      <div key={item.id} className="cy-rise">
        <Item item={item} busy={send.isPending} result={result} onAnswer={(a) => send.mutate(a)} />
      </div>
      {send.isError && (
        <p role="alert" className="cy-chip wrong px-4 py-2 font-semibold">
          {errorText(send.error)}
        </p>
      )}
      {result && (
        <section role="status" className={`cy-panel cy-rise flex flex-wrap items-center gap-4 border-2! p-4 short:gap-2 short:p-2 ${result.correct ? 'border-[var(--cy-mint)]!' : 'border-[var(--cy-red)]!'}`}>
          {result.correct ? <CircleCheck className="cy-pop size-10 shrink-0 text-[var(--cy-mint)] short:size-7" aria-hidden /> : <CircleX className="cy-pop size-10 shrink-0 text-[var(--cy-red)] short:size-7" aria-hidden />}
          <div className="min-w-56 flex-1">
            <h2 className="font-bold">
              {t(result.correct ? 'cyber.play.correct' : 'cyber.play.incorrect')} · {t('cyber.play.points', { points: result.points, total: ITEM_POINTS })}
            </h2>
            <p className="short:text-sm short:leading-snug">{result.explanation}</p>
          </div>
          <button type="button" className="cy-btn gold" onClick={next} autoFocus>
            {t(result.end ? 'cyber.play.finish' : 'cyber.play.next')} <ArrowRight size={18} className="rtl:rotate-180" aria-hidden />
          </button>
        </section>
      )}
    </div>
  )
}

function Finish({ end, passPercent, onAgain }: { end: { percent: number; passed: boolean }; passPercent: number; onAgain: () => void }) {
  const { t } = useTranslation()
  const r = 52
  const round = 2 * Math.PI * r
  return (
    <section role="status" className="cy-panel cy-rise mx-auto flex w-full max-w-xl flex-col items-center gap-4 p-8 text-center short:gap-2 short:p-3">
      <svg viewBox="0 0 120 120" className="cy-pop size-44 short:size-28" role="img" aria-label={`${end.percent}%`}>
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={end.passed ? '#3ff2a8' : '#ff6b7d'} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(round * end.percent) / 100} ${round}`} transform="rotate(-90 60 60)" />
        <text x="60" y="71" textAnchor="middle" fontSize="30" fontWeight="700" fill="#e8f0ff" fontFamily="var(--font-display)">
          {end.percent}%
        </text>
      </svg>
      <h2 className="text-2xl font-bold short:text-xl">{t(end.passed ? 'cyber.play.passed' : 'cyber.play.failed')}</h2>
      <p className="text-[var(--cy-dim)]">{t(end.passed ? 'cyber.play.passedBody' : 'cyber.play.failedBody', { percent: passPercent })}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="cy-btn ghost" onClick={onAgain}>
          <RotateCcw size={18} aria-hidden /> {t('cyber.play.again')}
        </button>
        <Link to="/cyber" className="cy-btn">
          <ShieldCheck size={18} aria-hidden /> {t('cyber.title')}
        </Link>
      </div>
    </section>
  )
}
