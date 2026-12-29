import type { SiteCopy } from '../App'
import { useInView } from '../useInView'
import { useCountUp } from '../useCountUp'
import { BrandIcon } from '../ui'

// The game's real numbers, checked on 22 Dec 2026 (decisions #80 and #84). Never player counts.
const STATS = [
  { key: 'questions', value: 256, icon: 'book' },
  { key: 'subjects', value: 4, icon: 'cap' },
  { key: 'places', value: 6, icon: 'island' },
  { key: 'monsters', value: 15, icon: 'swords' },
  { key: 'bosses', value: 5, icon: 'trophy' },
] as const

function Stat({ value, label, icon, run }: { value: number; label: string; icon: string; run: boolean }) {
  const n = useCountUp(value, run)
  return (
    <li className="flex flex-col items-center gap-1 px-2 text-center">
      <BrandIcon name={icon} size={40} />
      <span aria-hidden className="title-gold font-display text-4xl font-bold tabular-nums sm:text-5xl">{n}</span>
      <span aria-hidden className="text-sm font-bold text-mist">{label}</span>
      <span className="sr-only">{value} {label}</span>
    </li>
  )
}

/** Five real numbers that count up once as they reach the screen. */
export function Stats({ t }: { t: SiteCopy }) {
  const { ref, visible } = useInView<HTMLDivElement>()
  return (
    <section aria-label={t.stats.label} className="relative z-10 px-4 lg:-mt-10">
      <div ref={ref} className="glass mx-auto max-w-6xl rounded-3xl px-4 py-8">
        <ul className="grid grid-cols-2 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {STATS.map(({ key, value, icon }) => (
            <Stat key={key} value={value} label={t.stats[key]} icon={icon} run={visible} />
          ))}
        </ul>
      </div>
    </section>
  )
}
