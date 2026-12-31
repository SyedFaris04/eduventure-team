import { useState, type CSSProperties, type ReactNode } from 'react'
import { Accessibility, BookOpen, Boxes, Braces, EyeOff, FolderTree, Gamepad2, Gauge, Languages, LifeBuoy, Music, Palette, PawPrint, Route, ScrollText, Server, ShieldCheck, Signpost, Smartphone, Swords, Wrench, type LucideIcon } from 'lucide-react'
import { CYBER_API_URL } from '../links'
import { SLIDES, type Fact } from './content'

const ICONS: Record<string, LucideIcon> = { Accessibility, BookOpen, Boxes, Braces, EyeOff, FolderTree, Gamepad2, Gauge, Languages, LifeBuoy, Music, Palette, PawPrint, Route, ScrollText, Server, ShieldCheck, Signpost, Smartphone, Swords, Wrench }
export const Icon = ({ name }: { name: string }) => {
  const I = ICONS[name]
  return <I aria-hidden />
}

export const pic = (name: string) => `${import.meta.env.BASE_URL}slides/${name}.webp`
/** Its place in the order things arrive when a slide opens. */
export const nth = (i: number, more?: CSSProperties) => ({ '--i': i, ...more }) as CSSProperties
export const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** A criterion's slide: its number, its name exactly as in the rubric, and its marks. */
export function Frame({ id, hidden, children }: { id: string; hidden?: boolean; children: ReactNode }) {
  const n = SLIDES.findIndex((s) => s.id === id)
  const s = SLIDES[n]
  return (
    <section className="slide" aria-labelledby={`${id}-title`}>
      <header className="head transition-opacity duration-300" style={hidden ? { opacity: 0 } : undefined}>
        <span className="medal slam" aria-hidden>{n}</span>
        <h1 id={`${id}-title`} className="title-gold in">{s.title}</h1>
        <span className="marks in" style={nth(2)}>{s.marks} marks</span>
      </header>
      {children}
    </section>
  )
}

export function Facts({ list, from = 1, className = '' }: { list: Fact[]; from?: number; className?: string }) {
  return (
    <ul className={className}>
      {list.map(([icon, big, small], i) => (
        <li key={big} className="board fact in" style={nth(from + i)}>
          <Icon name={icon} />
          <div>
            <b>{big}</b>
            {small && <span>{small}</span>}
          </div>
        </li>
      ))}
    </ul>
  )
}

export type Reply = { status: number; body: string; ms: number; live: boolean }
/** Asks the real server. Without a network it shows the reply recorded on 31 December, and says so. */
export async function ask(path: string, recorded: { status: number; body: string }): Promise<Reply> {
  const start = performance.now()
  try {
    const r = await fetch(CYBER_API_URL + path, { signal: AbortSignal.timeout(6000) })
    return { status: r.status, body: await r.text(), ms: Math.round(performance.now() - start), live: true }
  } catch {
    return { ...recorded, ms: 0, live: false }
  }
}
export function ReplyLine({ reply }: { reply: Reply | null | 'waiting' }) {
  if (!reply) return <p className="code opacity-70">Press a button: this is our live server.</p>
  if (reply === 'waiting') return <p className="code opacity-70">Waiting for the server…</p>
  return (
    <p className="code swap" role="status">
      <span className={reply.status < 400 ? 'text-[#7dffc4]' : 'text-[#ffb0b9]'}>{reply.status}</span> {reply.body}
      <span className="block text-[1.3rem] font-normal text-[#c0c9f2]">{reply.live ? `live answer in ${reply.ms} ms` : 'no network: answer recorded on 31 December 2026'}</span>
    </p>
  )
}

/** Runs a step-by-step show; starting again stops the last one. */
export function useShow() {
  const [run] = useState(() => ({ id: 0 }))
  return async (play: (alive: () => boolean) => Promise<void>) => {
    const mine = ++run.id
    await play(() => run.id === mine)
  }
}
