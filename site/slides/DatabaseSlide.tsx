import { useState } from 'react'
import { KeyRound, Link2 } from 'lucide-react'
import { CRUD, LINKS, TABLES } from './content'
import { Frame, nth } from './parts'

const W = 12.6
const H = 10.2
const GAP_X = 2.3
const GAP_Y = 3
const spot = (name: string) => {
  const [c, r] = TABLES.find((t) => t.name === name)!.at
  return { x: c * (W + GAP_X), y: r * (H + GAP_Y) }
}

/** A line between two boxes that ends in a crow's foot at the "many" end. */
function Line({ from, to, lit }: { from: string; to: string; lit: boolean }) {
  const a = spot(from)
  const b = spot(to)
  const across = a.x !== b.x
  const side = Math.sign(b.x - a.x)
  const down = Math.sign(b.y - a.y)
  const one = across ? [a.x + (side > 0 ? W : 0), a.y + H / 2] : [a.x + W / 2, a.y + (b.y > a.y ? H : 0)]
  const many = across ? [b.x + (side > 0 ? 0 : W), b.y + H / 2] : [b.x + W / 2, b.y + (b.y > a.y ? 0 : H)]
  const mid = across ? (one[0] + many[0]) / 2 : (one[1] + many[1]) / 2
  const path = across ? `M${one} H${mid} V${many[1]} H${many[0]}` : `M${one} V${many[1]}`
  const foot = across ? `M${many[0] - side} ${many[1]} l${side} -0.55 M${many[0] - side} ${many[1]} l${side} 0.55` : `M${many[0]} ${many[1] - down} l-0.55 ${down} M${many[0]} ${many[1] - down} l0.55 ${down}`
  // A player has at most one certificate, so that line has no foot.
  return <path d={to === 'certificates' ? path : `${path} ${foot}`} fill="none" stroke={lit ? '#d9660c' : '#5c3a24'} strokeWidth={lit ? 0.34 : 0.22} strokeLinecap="round" />
}

export function DatabaseSlide() {
  const [op, setOp] = useState(0)
  const [table, setTable] = useState<string | null>(null)
  const crud = CRUD[op]
  const open = TABLES.find((t) => t.name === table)
  const lit = (name: string) => (table ? table === name : (crud.tables as readonly string[]).includes(name))
  return (
    <Frame id="database">
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)_30rem] gap-[2rem]">
        <div className="board in relative px-[1.4rem]!" style={nth(1)}>
          <div className="relative mx-auto" style={{ width: `${4 * W + 3 * GAP_X}rem`, height: `${3 * H + 2 * GAP_Y}rem` }}>
            <svg className="absolute inset-0 size-full overflow-visible" viewBox={`0 0 ${4 * W + 3 * GAP_X} ${3 * H + 2 * GAP_Y}`} aria-hidden>
              {LINKS.map(([a, b]) => <Line key={a + b} from={a} to={b} lit={table !== null && (a === table || b === table)} />)}
            </svg>
            {TABLES.map((t, i) => {
              const { x, y } = spot(t.name)
              return (
                <button
                  key={t.name}
                  type="button"
                  aria-pressed={table === t.name}
                  onClick={() => setTable(table === t.name ? null : t.name)}
                  className={`in absolute flex cursor-pointer flex-col overflow-hidden rounded-[0.9rem] border-[0.2rem] text-left transition-[border-color,box-shadow] ${lit(t.name) ? 'border-[#d9660c] shadow-[0_0_0_0.3rem_rgb(247_183_51/0.7)]' : 'border-wood-dark'}`}
                  style={nth(2 + i, { left: `${x}rem`, top: `${y}rem`, width: `${W}rem`, height: `${H}rem` })}
                >
                  <b className={`px-2.5 py-1 font-display text-[1.32rem] ${lit(t.name) ? 'bg-[#f7a531] text-[#3b1d05]' : 'bg-wood text-cream'}`}>{t.name}</b>
                  <span className="flex-1 bg-white px-2 py-1 text-[1.18rem] leading-[1.45] text-ink">
                    {t.columns.slice(0, 4).map(([c, key]) => (
                      <span key={c} className="flex items-center gap-1">
                        {key ? (key === 'PK' ? <KeyRound className="size-[1.1rem] text-[#a86500]" aria-label="primary key" /> : <Link2 className="size-[1.1rem] text-[#1b6591]" aria-label="foreign key" />) : <i className="w-[1.1rem]" />}
                        {c}
                      </span>
                    ))}
                  </span>
                </button>
              )
            })}
            <p className="in absolute font-bold text-[1.35rem]" style={nth(6, { left: `${2 * (W + GAP_X)}rem`, top: '0.3rem', width: `${2 * W + GAP_X}rem` })}>
              <span className="block font-display text-[2.2rem] leading-tight">{TABLES.length} related tables</span>
              foreign keys, indexes and unique rules, on Cloudflare D1 (SQLite)
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-[1.1rem]">
          <div className="in grid grid-cols-4 gap-[0.7rem]" style={nth(4)}>
            {CRUD.map((c, i) => (
              <button key={c.op} type="button" aria-label={c.op} className="press min-w-0 px-0! text-[1.9rem]!" aria-pressed={!table && op === i} onClick={() => { setOp(i); setTable(null) }}>{c.op[0]}</button>
            ))}
          </div>
          <div className="night in flex flex-1 flex-col gap-[0.8rem]" style={nth(5)}>
            {open ? (
              <div key={open.name} className="swap">
                <h2>{open.name}</h2>
                <p className="mb-3 text-[#c0c9f2]">{open.note}</p>
                <ul className="code grid gap-x-4 text-[1.25rem]">
                  {open.columns.map(([c, key]) => (
                    <li key={c} className="flex justify-between gap-2">{c} {key && <span className={key === 'PK' ? 'text-[#ffd257]' : 'text-[#8fe6ff]'}>{key}</span>}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div key={crud.op} className="swap flex flex-1 flex-col gap-4">
                <div>
                  <h2>{crud.op}</h2>
                  <p className="text-[#c0c9f2]">{crud.who}</p>
                </div>
                <div className="flex flex-1 flex-col">
                  <p className="font-display text-[1.3rem] font-bold text-[#ffd257]">Drizzle ORM: what we write</p>
                  <p className="code grid flex-1 content-center rounded-[0.8rem] bg-[#0d0e30] p-3 text-[1.17rem]! text-[#8fe6ff]">{crud.code}</p>
                </div>
                <div className="flex flex-1 flex-col">
                  <p className="font-display text-[1.3rem] font-bold text-[#ffd257]">SQL: what it sends</p>
                  <p className="code grid flex-1 content-center rounded-[0.8rem] bg-[#0d0e30] p-3 text-[1.17rem]! text-[#7dffc4]">{crud.sql}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Frame>
  )
}
