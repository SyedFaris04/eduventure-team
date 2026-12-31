import { useState } from 'react'
import { Check, ExternalLink } from 'lucide-react'
import { asset } from '../ui'
import { DEMO, DOCS } from './content'
import { Frame, Icon, nth } from './parts'

export function Demo() {
  const [seen, setSeen] = useState<number[]>([])
  return (
    <Frame id="demo">
      <div className="grid flex-1 grid-cols-[36rem_1fr] gap-[2.6rem]">
        <div className="flex flex-col gap-[0.9rem]">
          <h2 className="in" style={nth(1)}>Written down</h2>
          {DOCS.map(([icon, name, what], i) => (
            <div key={name} className="board fact in flex-1" style={nth(2 + i)}>
              <Icon name={icon} />
              <div><b>{name}</b><span>{what}</span></div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-[0.9rem]">
          <h2 className="in" style={nth(2)}>Live demo: open a stop</h2>
          <ol className="flex flex-1 flex-col gap-[0.9rem]">
            {DEMO.map(([name, what, time, path], i) => (
              <li key={name} className="in flex flex-1" style={nth(3 + i)}>
                <a href={asset(`play/${path}`)} target="_blank" rel="noreferrer" onClick={() => setSeen([...seen, i])} className="board flex flex-1 items-center gap-5 py-2! transition-transform hover:-translate-y-0.5">
                  <span className={`grid size-[3.2rem] shrink-0 place-items-center rounded-full border-[0.2rem] border-wood-dark font-display text-[1.7rem] font-bold ${seen.includes(i) ? 'bg-[#93d04f]' : 'bg-gold'}`}>{seen.includes(i) ? <Check className="size-[2rem]" aria-label="opened" /> : i + 1}</span>
                  <span className="flex-1"><b className="block font-display text-[1.6rem] leading-tight">{name}</b><span className="text-[1.25rem] text-[#5c4633]">{what}</span></span>
                  <span className="text-[1.25rem] font-bold">{time}</span>
                  <ExternalLink className="size-[1.9rem] text-[#1b6591]" aria-hidden />
                </a>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Frame>
  )
}
