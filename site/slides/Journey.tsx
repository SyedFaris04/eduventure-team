import { useEffect, useState } from 'react'
import { Cloud, Database, Fingerprint, KeyRound, Play, Server } from 'lucide-react'
import { JOURNEY, SYSTEMS } from './content'
import { Frame, nth, pic, useShow, wait } from './parts'

const LIGHTS = [Fingerprint, Database, Cloud, Server, KeyRound]

export function Journey() {
  const [at, setAt] = useState(0)
  const show = useShow()
  const play = () =>
    void show(async (alive) => {
      for (let i = 0; i < JOURNEY.length && alive(); i++) {
        setAt(i)
        await wait(2600)
      }
    })
  // Stops a journey that is still playing when the slide closes.
  useEffect(() => () => void show(async () => undefined), []) // eslint-disable-line react-hooks/exhaustive-deps
  const stop = JOURNEY[at]
  return (
    <Frame id="integration">
      <ol className="in relative grid grid-cols-6 rounded-full border-[0.2rem] border-wood-dark bg-[#fff1d8] p-2" style={nth(1)}>
        {JOURNEY.map((j, i) => (
          <li key={j.name}>
            <button type="button" aria-current={i === at ? 'step' : undefined} className={`w-full cursor-pointer rounded-full py-2 font-display text-[1.6rem] font-bold transition-colors duration-300 ${i === at ? 'bg-[#2f7fc4] text-white' : i < at ? 'bg-[#cfe8b4]' : ''}`} onClick={() => { void show(async () => undefined); setAt(i) }}>
              {i + 1}. {j.name}
            </button>
          </li>
        ))}
      </ol>
      <div className="grid flex-1 grid-cols-[1fr_29rem] gap-[2.2rem]">
        <div className="board in grid place-items-center p-3!" style={nth(3)}>
          <img key={stop.shot} src={pic(stop.shot)} alt={`The game: ${stop.name}`} className="swap h-[32rem] rounded-[1rem] object-contain" />
        </div>
        <div className="flex flex-col justify-between gap-[1rem]">
          <div className="in" style={nth(4)}>
            <h2 key={stop.line} className="swap min-h-[2.2rem] whitespace-nowrap">{stop.line}</h2>
          </div>
          <ul className="night in flex flex-1 flex-col justify-between" style={nth(5)}>
            {SYSTEMS.map((name, i) => {
              const I = LIGHTS[i]
              const on = stop.uses.includes(i)
              return (
                <li key={name} className={`flex items-center gap-4 rounded-[1rem] px-4 py-3 transition-all duration-500 ${on ? 'bg-[#1c7a5e] shadow-[0_0_1.4rem_rgb(63_242_168/0.5)]' : 'bg-[#0d0e30]/60 text-[#aab4e6]'}`}>
                  <I className="size-[2.2rem]" aria-hidden />
                  <b className="font-display text-[1.6rem]">{name}</b>
                  <span className="sr-only">{on ? 'used' : 'not used'}</span>
                </li>
              )
            })}
          </ul>
          <button type="button" className="press in" style={nth(6)} onClick={play}><Play aria-hidden /> Play the journey</button>
        </div>
      </div>
    </Frame>
  )
}
