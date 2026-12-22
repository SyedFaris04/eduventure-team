import { Bug, Fingerprint, KeyRound, Mail, Sparkles, type LucideIcon } from 'lucide-react'
import type { SiteCopy } from '../App'
import { Section } from '../ui'

type Key = keyof SiteCopy['learn']['subjects']
const SUBJECTS: { key: Key; Icon: LucideIcon; from: string; to: string }[] = [
  { key: 'phishing', Icon: Mail, from: '#ffb12b', to: '#a04a0c' },
  { key: 'passwords', Icon: Fingerprint, from: '#2fd38a', to: '#0d6b41' },
  { key: 'encryption', Icon: KeyRound, from: '#3ee6ff', to: '#1d4fd6' },
  { key: 'malware', Icon: Bug, from: '#b57cff', to: '#5a23b8' },
]

/** The four cybersecurity topics, each with what it looks like in the game. */
export function Learn({ t }: { t: SiteCopy }) {
  return (
    <Section id="learn" title={t.learn.title} lead={t.learn.lead}>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {SUBJECTS.map(({ key, Icon, from, to }) => {
          const s = t.learn.subjects[key]
          return (
            <li key={key} className="glass lift relative flex flex-col overflow-hidden rounded-3xl p-5">
              <div aria-hidden className="absolute -top-16 -right-16 size-44 rounded-full opacity-40 blur-2xl" style={{ background: from }} />
              <span className="relative grid size-14 place-items-center rounded-2xl text-white shadow-[0_0_24px_rgb(0_0_0/0.3)]" style={{ background: `linear-gradient(160deg, ${from}, ${to})` }}>
                <Icon size={28} aria-hidden />
              </span>
              <h3 className="relative mt-4 font-display text-2xl font-bold" style={{ color: from }}>{s.name}</h3>
              <p className="relative mt-2 flex-1 text-mist">{s.text}</p>
              <p className="relative mt-4 rounded-2xl border border-white/10 bg-night-950/50 p-3 text-sm">
                <span className="flex items-center gap-1 font-bold text-glow"><Sparkles size={14} aria-hidden /> {t.learn.example}</span>
                <span className="mt-1 block text-star">{s.example}</span>
              </p>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
