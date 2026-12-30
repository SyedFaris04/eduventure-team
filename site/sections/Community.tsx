import { Clock, Radio, Smile, Swords, Trophy, Users, type LucideIcon } from 'lucide-react'
import type { SiteCopy } from '../App'
import { asset, Section, still } from '../ui'

type Key = keyof SiteCopy['community']['items']
// What is live in the game today (room server deployed 30 Nov 2026), and what is not built yet.
const LIVE: { key: Key; Icon: LucideIcon }[] = [
  { key: 'players', Icon: Smile },
  { key: 'friends', Icon: Users },
  { key: 'duels', Icon: Swords },
  { key: 'arena', Icon: Trophy },
]

/** Playing with others, honestly: live features marked live, the rest marked coming soon. No player counts. */
export function Community({ t }: { t: SiteCopy }) {
  const c = t.community
  return (
    <Section id="community" title={c.title} lead={c.lead}>
      <div className="grid items-center gap-8 lg:grid-cols-[1fr_2fr]">
        <div className="relative mx-auto w-56 sm:w-64">
          <div aria-hidden className="absolute inset-0 rounded-full bg-[radial-gradient(circle,#ffffff,transparent_68%)]" />
          <img src={still('cat')} alt="" width={256} height={256} loading="lazy" className="float relative w-full" />
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {LIVE.map(({ key, Icon }) => (
            <li key={key} className="glass lift rounded-3xl p-5">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-gem/15 px-2.5 py-0.5 text-xs font-bold text-gem">
                <Radio size={12} aria-hidden /> {c.live}
              </p>
              <h3 className="mt-3 flex items-center gap-2 font-display text-xl font-bold text-star">
                <Icon size={22} className="text-glow" aria-hidden /> {c.items[key].title}
              </h3>
              <p className="mt-1 text-mist">{c.items[key].text}</p>
            </li>
          ))}
          <li className="rounded-3xl border border-dashed border-wood/30 p-5 sm:col-span-2">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-wood/10 px-2.5 py-0.5 text-xs font-bold text-mist">
              <Clock size={12} aria-hidden /> {c.soon}
            </p>
            <h3 className="mt-3 font-display text-xl font-bold text-star">{c.items.clans.title}</h3>
            <p className="mt-1 text-mist">{c.items.clans.text}</p>
          </li>
        </ul>
      </div>
      <img src={asset('arena.webp')} alt={c.arenaPicture} width={1200} height={675} loading="lazy" className="mt-8 w-full rounded-3xl border-4 border-wood/40 shadow-xl" />
    </Section>
  )
}
