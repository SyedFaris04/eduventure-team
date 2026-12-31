import { lazy, Suspense, useCallback, useState } from 'react'
import { ArrowRight, Check, RotateCcw } from 'lucide-react'
import { hasFastWebGL } from '../../src/world3d/webgl'
import { DEFAULT_APPEARANCE } from '../../src/features/character/appearance'
import { useFight } from '../../src/features/duels/fight'
import { FightOverlay } from '../../src/features/duels/FightOverlay'
import type { DuelState } from '../../src/features/duels/duelsApi'
import { styleOf } from '../../src/world3d/arena/cuts'
import type { FighterLook } from '../../src/world3d/arena/Fighter'
import { Fallback } from '../ErrorBoundary'
import { asset } from '../ui'
import { QUESTIONS } from '../quiz'
import { FACTS } from './content'
import { Facts, Frame, nth } from './parts'

const ArenaScene = lazy(() => import('../../src/world3d/arena/ArenaScene'))
const US: FighterLook = {
  appearance: { ...DEFAULT_APPEARANCE, weapon: 'neon_blade', top: 'cyber_jacket', bottom: 'cyber_pants', shoes: 'cyber_boots' },
  pet: { species: 'harimau', stage: 'adult', form: 'technology', look: { skin: 'pet_skin_cyber' } },
}
const BOT: FighterLook = { appearance: DEFAULT_APPEARANCE, pet: null, robot: true }
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** The class against the hacker bot: the game's real arena and cutscenes, with three questions kept in the slide. */
export type Match = { q: number; blow: number; last: 'me' | 'them' | null; tried: number[]; us: number; bot: number }
export const FRESH: Match = { q: 0, blow: 0, last: null, tried: [], us: 3, bot: 3 }
export function answer(m: Match, choice: number): Match {
  const right = choice === QUESTIONS[m.q].answer
  // The class can be hit but never knocked out: the slide has to end well.
  return right ? { ...m, blow: m.blow + 1, last: 'me', bot: m.bot - 1 } : { ...m, blow: m.blow + 1, last: 'them', us: Math.max(1, m.us - 1), tried: [...m.tried, choice] }
}
export const next = (m: Match): Match => ({ ...m, q: m.q + 1, last: null, tried: [] })

function Hearts({ name, n, mine }: { name: string; n: number; mine?: boolean }) {
  const colour = n >= 3 ? '#7ccf3f' : n === 2 ? '#f7b733' : '#ef4f3f'
  return (
    <div className={`w-[24rem] ${mine ? '' : 'text-right'}`}>
      <span role="img" aria-label={`${name}: ${n} of 3 lives`} className={`fight-health flex gap-[0.2rem] bg-[#2b1a10] px-3 py-1 ${mine ? '' : 'them flex-row-reverse'}`}>
        {[0, 1, 2].map((i) => (
          <span key={i} className={`fight-cell h-6 flex-1 overflow-hidden bg-[#57351f] ${i < n ? '' : 'lost'}`}>
            <i style={{ background: `linear-gradient(to bottom, rgb(255 255 255 / 0.55), transparent 45%), ${colour}` }} />
          </span>
        ))}
      </span>
      <b className={`mt-1 inline-block rounded-full border-2 border-[#2b1a10] px-5 font-display text-[1.4rem] text-cream ${mine ? 'bg-[#1f5f99]' : 'bg-[#a83b2c]'}`}>{name}</b>
    </div>
  )
}

export function Arena() {
  const [m, setM] = useState(FRESH)
  const [game, setGame] = useState(1)
  const [stage] = useState(hasFastWebGL)
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  const done = m.bot === 0
  // The game's own fight code plays the cutscene that this state calls for, exactly as it does for a real duel.
  const state: DuelState = {
    id: `class${game}`, kind: 'practice', status: done ? 'done' : 'active', starts_in_ms: 3000, next_in_ms: null, rating: null,
    me: { lives: m.us, title: 'common' }, opponent: { public_id: null, name: null, lives: m.bot, title: 'common', bot: true }, winner: done ? 'me' : null,
    round: m.blow ? { round: m.blow, ends_in_ms: 0, question: null, my_answer: null, their_answered: false, won_by: m.last, ended: m.last !== null, reveal: null } : null,
  }
  const { cut, beat } = useFight(state, ready)
  const q = QUESTIONS[m.q]
  const busy = stage && (!ready || beat !== 'over')
  const lives = (side: 'me' | 'them', n: number) => (beat === 'wind' && cut?.by && cut.by !== side ? n + 1 : n)
  const finale = cut?.kind === 'ko' && beat !== 'over'
  const right = m.last === 'me'

  return (
    <>
      <div className="backdrop fixed! bg-[#e9b878]" aria-hidden>
        <img src={asset('arena.webp')} alt="" />
        {stage && (
          <div className={`transition-opacity duration-500 ${ready ? '' : 'opacity-0'}`}>
            <Fallback still={null}>
              <Suspense fallback={null}>
                <ArenaScene me={US} them={BOT} cut={cut} reduced={reduced()} onReady={onReady} />
              </Suspense>
            </Fallback>
          </div>
        )}
      </div>
      {cut && beat !== 'over' && (
        <div className="fixed inset-0 z-[1]">
          <FightOverlay cut={cut} me="Our class" them="Hacker bot" attack={styleOf(cut.by === 'them' ? undefined : US.appearance.weapon)} />
        </div>
      )}
      <Frame id="immersive" hidden={finale}>
        <Facts list={FACTS.immersive} className={`grid grid-cols-5 gap-[0.9rem] transition-opacity duration-300 [&_.fact]:px-[0.7rem] [&_.fact]:py-[0.35rem] [&_b]:text-[1.4rem]! ${finale ? 'opacity-0' : ''}`} />
        <div className={`flex justify-between transition-opacity duration-300 ${finale ? 'opacity-0' : ''}`}>
          <Hearts name="Our class" n={lives('me', m.us)} mine />
          <Hearts name="Hacker bot" n={lives('them', m.bot)} />
        </div>
        {!busy && (
          <div className="board in mx-auto mt-auto w-[66rem]" style={nth(0)}>
            {done ? (
              <div className="flex items-center gap-6">
                <p className="fight-word font-display text-[4.2rem] leading-none font-bold text-gold">You win!</p>
                <p className="flex-1 font-bold">Three real cyber lessons, and nobody was bored.</p>
                <button type="button" className="press plain" onClick={() => { setM(FRESH); setGame(game + 1) }}><RotateCcw aria-hidden /> Fight again</button>
              </div>
            ) : right ? (
              <div className="flex items-center gap-6">
                <Check className="size-[3.4rem] shrink-0 rounded-full bg-grass-dark p-2 text-white" aria-hidden />
                <p className="flex-1 text-[1.45rem]"><b className="font-display">{q.options.en[q.answer]}.</b> {q.why.en}</p>
                <button type="button" className="press" onClick={() => setM(next(m))}>Next <ArrowRight aria-hidden /></button>
              </div>
            ) : (
              <>
                <h2 className="mb-3 text-center">{m.last === 'them' ? 'Ouch! Try again: ' : ''}{q.prompt.en}</h2>
                <div className="grid grid-cols-2 gap-3">
                  {q.options.en.map((o, i) => (
                    <button key={o} type="button" className="press plain" disabled={m.tried.includes(i)} onClick={() => setM(answer(m, i))}>{o}</button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </Frame>
    </>
  )
}
