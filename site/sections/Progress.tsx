import type { SiteCopy } from '../App'
import { xpToNext } from '../../src/game/levels'
import { BrandIcon, Section } from '../ui'
import { MeetPet } from './MeetPet'

// The game's real level titles and arena titles (decisions #78 and the story's crystal quest).
const TITLES = [
  { key: 'kampung', icon: 'shield' },
  { key: 'explorer', icon: 'compass' },
  { key: 'scholar', icon: 'book' },
  { key: 'guardian', icon: 'crystal' },
] as const
// The example uses the game's own XP curve: level 7, three fifths of the way to level 8.
const LEVEL = 7
const NEED = xpToNext(LEVEL)
const HAVE = Math.round(NEED * 0.6)
const RANKS = [
  { key: 'common', gem: 'gem-green' },
  { key: 'intermediate', gem: 'gem-blue' },
  { key: 'advanced', gem: 'gem-purple' },
  { key: 'expert', gem: 'gem-pink' },
  { key: 'master', gem: 'gem-orange' },
  { key: 'legend', gem: 'gem-orange' },
] as const

/** XP and levels (an example, never a real player), the real titles, and the real pet. */
export function Progress({ t }: { t: SiteCopy }) {
  const p = t.progress
  return (
    <Section id="progress" title={p.title} lead={p.lead}>
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col gap-5">
          <div className="glass relative rounded-3xl p-5">
            <span className="absolute top-4 right-4 rounded-full border border-wood/30 px-2.5 py-0.5 text-xs font-bold text-mist">{p.example}</span>
            <div className="flex items-center gap-4">
              <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-gold to-ember font-display text-3xl font-bold text-ink shadow-[0_3px_0_var(--color-wood-dark)]">{LEVEL}</span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-xl font-bold text-star">{p.level} {LEVEL}</p>
                <div className="mt-2 h-4 overflow-hidden rounded-full border border-wood/30 bg-night-950/70" role="img" aria-label={`${p.example}: ${p.xp} ${HAVE} / ${NEED}`}>
                  <div className="h-full w-3/5 rounded-full bg-gradient-to-r from-glow to-magic" />
                </div>
                <p className="mt-1 text-sm text-mist">{HAVE} / {NEED} · {p.xp}</p>
              </div>
            </div>
          </div>

          <div className="glass rounded-3xl p-5">
            <h3 className="font-display text-xl font-bold text-star">{p.journey}</h3>
            <ol className="mt-4 grid gap-3 sm:grid-cols-4">
              {TITLES.map(({ key, icon }, i) => (
                <li key={key} className="relative flex flex-col items-center gap-1 rounded-2xl border border-wood/30 bg-white/60 p-3 text-center">
                  <BrandIcon name={icon} size={44} />
                  <span className="font-display font-bold text-star">{p.titles[key]}</span>
                  <span className="text-xs font-bold text-glow">{p.titleAt[key]}</span>
                  {i < TITLES.length - 1 && <span aria-hidden className="absolute top-1/2 -right-3 hidden text-glow sm:block">›</span>}
                </li>
              ))}
            </ol>
          </div>

          <div className="glass rounded-3xl p-5">
            <h3 className="font-display text-xl font-bold text-star">{p.ranksTitle}</h3>
            <p className="mt-1 text-sm text-mist">{p.ranksLead}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {RANKS.map(({ key, gem }) => (
                <li key={key} className="flex items-center gap-1.5 rounded-full border border-wood/30 bg-white/60 px-3 py-1.5 text-sm font-bold text-star">
                  <BrandIcon name={gem} size={20} /> {p.ranks[key]}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <MeetPet t={t} />
      </div>
    </Section>
  )
}
