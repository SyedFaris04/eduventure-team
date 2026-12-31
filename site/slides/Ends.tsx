import { useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { asset } from '../ui'
import { SLIDES } from './content'
import { nth, pic } from './parts'

const NAMES = 'eduventure-team.slides.names'
const saved = () => {
  try {
    return localStorage.getItem(NAMES) ?? ''
  } catch {
    return ''
  }
}

/** The cover. The members' names are typed on the presenting computer and stay there: they are never in the public code. */
export function Start({ go }: { go: () => void }) {
  const [names, setNames] = useState(saved)
  const keep = (v: string) => {
    setNames(v)
    try {
      localStorage.setItem(NAMES, v)
    } catch {
      // Private mode: the names last until the page closes.
    }
  }
  return (
    <section className="slide justify-center" aria-labelledby="start-title">
      <div className="flex w-[50rem] flex-col items-start gap-[1.5rem]">
        <h1 id="start-title" className="slam">
          <img src={asset('branding/logo/eduventure-logo.svg')} alt="EDUVENTURE" className="w-[46rem]" />
        </h1>
        <p className="in font-display text-[2.7rem] leading-tight font-bold text-[#3b2414] [text-shadow:0_0_1rem_#fff,0_0_0.4rem_#fff]" style={nth(4)}>Spot the threat. Stop it.<br />Help others do the same.</p>
        <div className="board in w-[44rem]" style={nth(7)}>
          <p className="font-display text-[1.7rem] font-bold">Group Fastapper · SSE3308 (K1)</p>
          <p className="text-[1.35rem]">Cybersecurity Awareness Game · Universiti Putra Malaysia</p>
          <textarea aria-label="Group members" rows={2} value={names} onChange={(e) => keep(e.target.value)} placeholder="Click here and type your names" className="mt-2 w-full resize-none rounded-[0.6rem] bg-transparent text-[1.35rem] font-bold placeholder:text-[#7a5c44] focus:bg-white" />
        </div>
        <button type="button" className="press in px-10! text-[1.7rem]!" style={nth(10)} onClick={go}>Start the quest <ArrowRight aria-hidden /></button>
      </div>
    </section>
  )
}

export function End() {
  return (
    <section className="slide justify-center" aria-labelledby="end-title">
      <div className="flex w-[44rem] flex-col gap-[1.4rem]">
        <h1 id="end-title" className="title-gold slam text-[5.6rem]!">Quest complete!</h1>
        <ul className="grid grid-cols-2 gap-[0.7rem]">
          {SLIDES.filter((s) => s.marks).map((s, i) => (
            <li key={s.id} className="board in flex items-center gap-3 px-3! py-1.5!" style={nth(3 + i * 1.5)}>
              <Check className="size-[2.2rem] shrink-0 rounded-full bg-grass-dark p-1.5 text-white" aria-hidden />
              <b className="font-display text-[1.25rem] leading-tight">{s.title}</b>
            </li>
          ))}
        </ul>
        <div className="board in flex items-center gap-[1.8rem]" style={nth(16)}>
          <img src={pic('play-qr').replace('.webp', '.svg')} alt="QR code that opens the game" className="size-[11.5rem] rounded-[0.8rem]" />
          <div>
            <p className="font-display text-[2.6rem] leading-tight font-bold">Play it now</p>
            <p className="text-[1.3rem] font-bold">syedfaris04.github.io/eduventure-team</p>
            <p className="mt-2 font-display text-[1.9rem] font-bold text-[#1b6591]">Thank you. Any questions?</p>
          </div>
        </div>
      </div>
    </section>
  )
}
