import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Bot, Check, LogOut, SkipForward, Swords } from 'lucide-react'
import { Button, buttonClasses } from '../../components/ui'
import { setDuelMusic } from '../../audio/director'
import { playSfx } from '../../audio/engine'
import { styleOf } from '../../world3d/arena/cuts'
import type { FighterLook } from '../../world3d/arena/Fighter'
import { hasFastWebGL } from '../../world3d/webgl'
import { useSession } from '../authentication/useSession'
import { formatAnswer, QuestionCard } from '../battle/QuestionCard'
import type { AnswerPayload } from '../battle/battleApi'
import { DEFAULT_APPEARANCE, sanitizeAppearance } from '../character/appearance'
import { useMyCharacter } from '../character/useCharacter'
import { SceneBackdrop } from '../landing/SceneBackdrop'
import { usePet } from '../pet/usePet'
import { answerDuel, cancelDuel, duelKey, DuelError, joinArena, startPractice, useDuel, useMyDuels, type DuelState } from './duelsApi'
import { useFight } from './fight'
import { FightOverlay } from './FightOverlay'
import { RankBadge } from './RankBadge'

const ArenaScene = lazy(() => import('../../world3d/arena/ArenaScene'))
const box = 'rounded-2xl border-[3px] border-wood bg-cream/95 p-3 shadow-[0_3px_0_var(--color-wood-dark)] short:p-2'
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
const ROUND_S = 20

/** A fighter's name, title and health bar: one third for each life. */
function Corner({ name, title, lives, bot, mine }: { name: string; title: DuelState['me']['title']; lives: number; bot?: boolean; mine?: boolean }) {
  const { t } = useTranslation()
  const colour = lives >= 3 ? '#7ccf3f' : lives === 2 ? '#f7b733' : '#ef4f3f'
  return (
    <div role="group" aria-label={name} className={`flex min-w-0 flex-1 flex-col gap-1 ${mine ? 'items-start' : 'items-end'}`}>
      <span aria-label={t('duels.livesLeft', { n: lives })} role="img" className={`fight-health flex w-full gap-[3px] bg-[#2b1a10] p-[4px] px-3 short:p-[3px] short:px-3 ${mine ? '' : 'them flex-row-reverse'}`}>
        {[0, 1, 2].map((i) => (
          <span key={i} className={`fight-cell h-5 flex-1 overflow-hidden bg-[#57351f] short:h-3 ${i < lives ? '' : 'lost'}`}>
            <i style={{ background: `linear-gradient(to bottom, rgb(255 255 255 / 0.55), transparent 45%), ${colour}` }} />
          </span>
        ))}
      </span>
      <span className={`flex max-w-full items-center gap-2 rounded-full border-2 border-[#2b1a10] py-0.5 ps-3 pe-1 text-cream short:gap-1 short:py-0 short:ps-2 ${mine ? 'bg-[#2f7fc4]' : 'bg-[#c9503f]'}`}>
        <span className="truncate font-display font-bold short:text-sm">{name}</span>
        {bot ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-cream px-2 text-xs font-bold text-wood-dark"><Bot size={12} aria-hidden /> {t('duels.robotTag')}</span>
        ) : (
          <span className="shrink-0"><RankBadge title={title} /></span>
        )}
      </span>
    </div>
  )
}

/** The seconds left, in a gold ring that empties; crossed swords between questions. */
function Clock({ secs }: { secs: number | null }) {
  const { t } = useTranslation()
  const low = secs !== null && secs <= 5
  return (
    <div role="timer" aria-label={t('duels.timeLeft')} className="grid size-16 place-items-center rounded-full border-4 border-[#2b1a10] short:size-12 short:border-[3px]" style={{ background: `conic-gradient(${low ? '#ef4f3f' : '#f7c843'} ${((secs ?? ROUND_S) / ROUND_S) * 360}deg, #57351f 0)` }}>
      <span className={`grid size-11 place-items-center rounded-full bg-cream font-display text-2xl font-bold short:size-8 short:text-lg ${low ? 'text-danger' : 'text-wood-dark'}`}>{secs ?? <Swords className="size-6 short:size-4" aria-hidden />}</span>
    </div>
  )
}

/**
 * A duel (decisions #78 and #88): the same question for both, the first right answer lands a blow, 3 lives each. Fought
 * in the 3D colosseum when the device can draw it; otherwise the same duel over the storybook picture.
 */
export function DuelPage() {
  const { id } = useParams()
  return <Duel key={id} id={id} />
}

function Duel({ id }: { id: string | undefined }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const uid = useSession().session?.user.id
  const q = useDuel(id)
  const s = q.data
  const hero = useMyCharacter(uid)
  const pet = usePet(uid)
  const canPractise = useMyDuels(uid).data?.practice ?? false
  const [now, setNow] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [stage] = useState(hasFastWebGL)
  const [reduced] = useState(reducedMotion)
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  const { cut, beat, skip } = useFight(s, ready)

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(tick)
  }, [])
  // Without the 3D stage: a sound when a round is decided, and at the end.
  const decided = !stage && s?.round?.ended ? `${s.round.round}:${s.round.won_by}` : null
  useEffect(() => {
    if (decided) playSfx(decided.endsWith(':me') ? 'correct' : 'wrong')
  }, [decided])
  const ending = !stage && s?.status === 'done' ? s.winner : null
  useEffect(() => {
    if (ending) playSfx(ending === 'me' ? 'victory' : 'defeat')
  }, [ending])

  const mine = useMemo<FighterLook>(() => ({ appearance: hero.data?.appearance ?? DEFAULT_APPEARANCE, pet: pet.data ?? null }), [hero.data, pet.data])
  const foe = s?.opponent
  const bot = foe?.bot ?? false
  const theirs = useMemo<FighterLook | null>(
    () => (!foe ? null : { appearance: foe.look ? sanitizeAppearance(foe.look.appearance) : DEFAULT_APPEARANCE, pet: foe.look?.pet ?? null, robot: bot }),
    // The rest of the opponent changes with every blow; their look doesn't.
    [Boolean(foe), foe?.look, bot],
  )
  const attack = cut?.by === 'them' ? styleOf(bot ? undefined : theirs?.appearance.weapon) : styleOf(mine.appearance.weapon)

  const since = (now - q.dataUpdatedAt) / 1000
  const secs = (ms: number | null) => Math.max(0, Math.ceil((ms ?? 0) / 1000 - since))
  const them = bot ? t('duels.robot') : (foe?.name ?? t('duels.someone'))
  // The bar drops when the blow lands, not when it starts.
  const lives = (side: 'me' | 'them', n: number) => (beat === 'wind' && cut?.by && cut.by !== side && cut.kind !== 'end' ? n + 1 : n)

  async function run(work: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await work()
    } catch (e) {
      setError(t(e instanceof DuelError ? e.message : 'duels.errors.generic'))
    } finally {
      setBusy(false)
      void queryClient.invalidateQueries({ queryKey: duelKey(id) })
    }
  }
  const submit = (a: AnswerPayload) => s?.round && void run(() => answerDuel(s.id, s.round!.round, a))
  const again = () => void run(async () => navigate(`/duel/${(await joinArena()).duel_id}`, { replace: true }))
  const practise = () => void run(async () => navigate(`/duel/${(await startPractice()).duel_id}`, { replace: true }))
  const leave = () => void run(async () => {
    await cancelDuel(id!)
    if (s?.status !== 'active' || s.kind === 'practice') navigate(s?.kind === 'friend' ? '/friends' : '/arena')
  })
  const back = s?.kind === 'friend' ? '/friends' : '/arena'
  const low = 'absolute inset-x-0 bottom-3 mx-auto w-[min(44rem,94vw)] short:bottom-1.5 short:w-[min(33rem,62vw)]'

  const r = s?.round
  const open = s?.status === 'active' && r?.question && beat === 'over' ? r : null
  const countdown = s?.status === 'active' && !r && beat === 'over' ? secs(s.starts_in_ms) : null
  // The fight's music lasts until the last blow lands; then the arena's theme comes back for the winner.
  const music = open ? 'reading' : s?.status === 'active' || (s?.status === 'done' && beat === 'wind') ? 'fighting' : null
  useEffect(() => {
    setDuelMusic(music)
    return () => setDuelMusic(null)
  }, [music])

  let body: React.ReactNode = null
  if (!s) body = <p className={`${low} ${box} text-center`}>{t('common.loading')}</p>
  else if (s.status === 'waiting' || s.status === 'invited') {
    body = (
      <div className={`${low} ${box} flex flex-col items-center gap-2 text-center`}>
        <Swords size={36} className="animate-pulse text-wood-dark" aria-hidden />
        <p className="font-display text-xl font-bold">{s.status === 'waiting' ? t('duels.searching') : t('duels.waitingFriend', { name: them })}</p>
        <p className="text-sm text-wood-dark/80">{s.status === 'waiting' ? t('duels.searchingHelp') : t('duels.inviteHelp')}</p>
        <Button variant="secondary" disabled={busy} onClick={leave}>{t('duels.cancel')}</Button>
      </div>
    )
  } else if (s.status === 'expired' || s.status === 'declined' || s.status === 'cancelled') {
    const text = s.kind === 'arena' && s.status === 'expired' && !s.round ? t('duels.noOne') : s.status === 'declined' ? t('duels.declined', { name: them }) : s.status === 'expired' ? t('duels.expired') : t('duels.cancelled')
    body = (
      <div className={`${low} ${box} flex flex-col items-center gap-2 text-center`}>
        <p className="font-display text-lg font-bold">{text}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {s.kind === 'arena' && <Button disabled={busy} onClick={again}>{t('duels.tryAgain')}</Button>}
          {canPractise && s.kind !== 'friend' && <Button variant={s.kind === 'arena' ? 'secondary' : 'primary'} disabled={busy} onClick={practise}><Bot size={18} aria-hidden /> {t('duels.practice')}</Button>}
          <Link to={back} className={buttonClasses('secondary', 'md')}>{t('common.back')}</Link>
        </div>
      </div>
    )
  } else if (s.status === 'done' && beat === 'over') {
    // After a last blow the winner poses on their side of the screen, so the results go on the other.
    const beside = cut?.kind === 'ko' ? `absolute top-1/2 -translate-y-1/2 w-[min(26rem,46vw)] ${cut.by === 'me' ? 'right-[4%]' : 'left-[4%]'}` : low
    body = (
      <div className={`${beside} ${box} flex flex-col items-center gap-2 text-center`}>
        <p className={`fight-word font-display text-5xl leading-tight font-bold short:text-3xl ${s.winner === 'them' ? 'text-[#ffb09a]' : 'text-gold'}`}>
          {s.winner === 'me' ? t('duels.win') : s.winner === 'them' ? t('duels.lose', { name: them }) : t('duels.draw')}
        </p>
        {s.rating && (
          <>
            <p className="font-display font-bold">{t('duels.rating', { before: s.rating.before, after: s.rating.after })}</p>
            <p className="flex items-center gap-2 font-semibold">{t('duels.yourTitle')} <RankBadge title={s.rating.title} /></p>
          </>
        )}
        {s.kind === 'practice' && <p className="text-sm font-semibold text-wood-dark">{t('duels.practiceEnd')}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          {s.kind === 'arena' && <Button disabled={busy} onClick={again}>{t('duels.again')}</Button>}
          {s.kind === 'practice' && <Button disabled={busy} onClick={practise}>{t('duels.practiceAgain')}</Button>}
          <Link to={back} className={buttonClasses('secondary', 'md')}>{s.kind === 'friend' ? t('friends.title') : t('duels.arena')}</Link>
        </div>
      </div>
    )
  } else if (countdown !== null) {
    body = (
      <div className="pointer-events-none absolute inset-x-0 top-[34%] text-center">
        <p className="fight-word font-display text-3xl font-bold text-cream">{t('duels.getReady')}</p>
        <p key={countdown} className="fight-count fight-word font-display text-8xl font-bold text-gold italic short:text-7xl">{countdown > 1 ? countdown - 1 : t('duels.fight')}</p>
      </div>
    )
  } else if (open) {
    body = (
      <div className={`${low} flex max-h-[62%] flex-col gap-1.5 short:max-h-[calc(100dvh-4.7rem)] short:w-[min(38rem,72vw)]! tiny:w-[94vw]! tiny:max-h-[calc(100dvh-4.2rem)]`}>
        {open.ended && (
          <p role="status" className="self-center rounded-full border-[3px] border-wood-dark bg-gold px-4 py-0.5 text-center font-display font-bold short:text-sm">
            {open.won_by === 'me' ? t('duels.wonRound', { name: them }) : open.won_by === 'them' ? t('duels.lostRound', { name: them }) : t('duels.noneRound')}
            {s.next_in_ms !== null && <span className="ms-2 text-sm font-semibold text-wood-dark short:text-xs">{t('duels.nextIn', { s: secs(s.next_in_ms) })}</span>}
          </p>
        )}
        {!open.ended && open.my_answer && <p role="status" className="self-center rounded-full bg-cream px-4 py-0.5 font-display font-semibold short:text-sm">{open.my_answer.correct ? t('duels.youRight') : t('duels.youWrong')}</p>}
        {!open.ended && !open.my_answer && open.their_answered && <p className="self-center rounded-full bg-cream px-4 py-0.5 text-sm font-semibold text-wood-dark">{t('duels.theyAnswered', { name: them })}</p>}
        {/* On the smallest screens the subject line makes way for the question (a duel's are all about cybersecurity). */}
        <div className={`${box} min-h-0 overflow-y-auto tiny:[&>div>div:first-child]:hidden`}>
          {open.ended && open.reveal ? (
            // Only seconds to read before the next round, and little room: the answer and why it is right.
            <div className="flex flex-col gap-2 short:gap-1 short:text-sm">
              <p dir="auto" className="line-clamp-2 font-display text-lg leading-tight font-semibold short:text-sm">{open.question!.prompt.split('\n\n')[0]}</p>
              <p className="flex items-start gap-1.5 rounded-xl border-2 border-grass-dark bg-grass/30 px-2 py-1 font-semibold"><Check size={18} className="shrink-0 text-grass-dark" aria-hidden /> <bdi>{formatAnswer(open.question!, open.reveal.answer, t)}</bdi></p>
              <p dir="auto" className="leading-snug">{open.reveal.explanation}</p>
            </div>
          ) : (
          <QuestionCard key={`${open.round}:${open.question!.id}`} question={open.question!} busy={busy} answered={Boolean(open.my_answer) || open.ended} result={null} onSubmit={submit} />
          )}
        </div>
      </div>
    )
  }

  const finale = cut?.kind === 'ko'
  return (
    <main className="relative h-dvh overflow-hidden bg-[#e9b878]">
      {!ready && <SceneBackdrop mood="arena" />}
      {stage && (hero.isFetched || hero.isError) && (
        <div aria-hidden className={`absolute inset-0 transition-opacity duration-500 ${ready ? '' : 'opacity-0'}`}>
          <Suspense fallback={null}>
            <ArenaScene me={mine} them={theirs} cut={cut} reduced={reduced} onReady={onReady} />
          </Suspense>
        </div>
      )}
      {cut && beat !== 'over' && <FightOverlay cut={cut} me={t('duels.you')} them={them} attack={attack} />}
      <header dir="ltr" className={`absolute inset-x-0 top-0 mx-auto flex max-w-6xl items-start gap-2 px-3 pt-3 transition-opacity duration-300 short:pt-1.5 ${finale ? 'opacity-0' : ''}`}>
        <Corner name={t('duels.you')} title={s?.me.title ?? 'common'} lives={lives('me', s?.me.lives ?? 3)} mine />
        <div className="flex shrink-0 flex-col items-center">
          <Clock secs={open && !open.ended ? secs(open.ends_in_ms) : null} />
          {r && <span className="-mt-1.5 rounded-full border-2 border-[#2b1a10] bg-wood px-2 text-xs font-bold text-cream">{t('duels.round', { n: r.round })}</span>}
        </div>
        {foe ? <Corner name={them} title={foe.title} lives={lives('them', foe.lives)} bot={bot} /> : <span className="flex-1" />}
      </header>
      {body}
      {finale && beat !== 'over' && (
        <Button variant="secondary" onClick={skip} className="absolute! end-3 bottom-3 z-10"><SkipForward size={18} aria-hidden /> {t('duels.skip')}</Button>
      )}
      {s?.status === 'active' && !finale && (
        <Button variant="secondary" onClick={() => setLeaving(true)} className="absolute! start-3 top-24 min-h-9! px-3! text-sm short:top-14"><LogOut size={16} aria-hidden /> {t('duels.leave')}</Button>
      )}
      {(leaving || error) && (
        <div className="absolute inset-x-0 top-28 z-20 mx-auto flex w-[min(34rem,92vw)] flex-col gap-2 short:top-16">
          {leaving && (
            <div className={`${box} flex flex-wrap items-center gap-2 text-sm`}>
              <span className="flex-1 font-semibold">{s?.kind === 'practice' ? t('duels.leavePractice') : t('duels.leaveConfirm')}</span>
              <Button variant="secondary" onClick={() => setLeaving(false)}>{t('duels.stay')}</Button>
              <Button onClick={() => { setLeaving(false); leave() }}>{t('duels.leaveYes')}</Button>
            </div>
          )}
          {error && <p role="alert" className="rounded-xl border-2 border-danger bg-cream p-2 text-sm font-semibold">{error}</p>}
        </div>
      )}
    </main>
  )
}
