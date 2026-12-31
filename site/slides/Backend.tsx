import { useState } from 'react'
import { Database, Gauge, KeyRound, Layers, Mail, MonitorSmartphone, ShieldX, SquareCheckBig, Trophy } from 'lucide-react'
import { FACTS } from './content'
import { ask, Facts, Frame, nth, ReplyLine, useShow, wait, type Reply } from './parts'

const STOPS = [
  ['Browser', 'sends a request', MonitorSmartphone],
  ['Who are you?', 'signed token', KeyRound],
  ['How often?', 'rate limit', Gauge],
  ['Is it valid?', 'zod schema', SquareCheckBig],
  ['Is it right?', 'marking rules', Trophy],
  ['Drizzle ORM', 'typed queries', Layers],
  ['D1', 'database', Database],
] as const

/** `path` asks the live server. An answer to a question needs a signed-in player, so that one shows a recorded reply. */
const REQUESTS = [
  { name: 'Answer a question', line: 'POST /attempts/…/answers', stop: 6, path: null, recorded: { status: 200, body: '{"points":10,"correct":true,"solution":{…},"explanation":"…"}' } },
  { name: 'No sign-in', line: 'GET /missions', stop: 1, path: '/missions', recorded: { status: 401, body: '{"error":"sign_in"}' } },
  { name: 'Is it alive?', line: 'GET /health', stop: 0, path: '/health', recorded: { status: 200, body: '{"ok":true}' } },
] as const

export function Backend() {
  const [now, setNow] = useState<{ r: (typeof REQUESTS)[number]; at: number; stopped: boolean; back: boolean } | null>(null)
  const [reply, setReply] = useState<Reply | null | 'waiting'>(null)
  const show = useShow()
  const send = (r: (typeof REQUESTS)[number]) =>
    void show(async (alive) => {
      setReply('waiting')
      const answer = r.path ? ask(r.path, r.recorded) : null
      for (let at = 0; at <= r.stop; at++) {
        if (!alive()) return
        setNow({ r, at, stopped: false, back: false })
        await wait(420)
      }
      const got = await answer
      if (!alive()) return
      setNow({ r, at: r.stop, stopped: r.recorded.status >= 400, back: false })
      await wait(500)
      if (!alive()) return
      setNow({ r, at: 0, stopped: r.recorded.status >= 400, back: true })
      setReply(got ?? { ...r.recorded, ms: 0, live: false })
    })
  return (
    <Frame id="backend">
      <div className="board in relative" style={nth(1)}>
        <div className="absolute top-[4.9rem] right-[8rem] left-[8rem] border-t-[0.3rem] border-dashed border-wood/50" aria-hidden />
        <ol className="relative grid grid-cols-7">
          {STOPS.map(([name, what, I], i) => {
            const bad = now?.stopped && i === now.r.stop
            const lit = now && i <= (now.back ? now.r.stop : now.at) && now.r.stop > 0
            return (
              <li key={name} className="flex flex-col items-center text-center">
                <span className={`grid size-[6.6rem] place-items-center rounded-full border-[0.28rem] transition-all duration-300 ${bad ? 'shake scale-110 border-[#7d2118] bg-danger text-white' : lit ? 'border-[#3d6b24] bg-[#93d04f] text-[#10240c]' : 'border-wood bg-cream text-wood-dark'}`}>
                  {bad ? <ShieldX className="size-[3.2rem]" aria-hidden /> : <I className="size-[3.2rem]" aria-hidden />}
                </span>
                <b className="mt-2 font-display text-[1.55rem] leading-tight">{name}</b>
                <span className="text-[1.25rem] text-[#5c4633]">{what}</span>
              </li>
            )
          })}
        </ol>
        {now && (
          <span className="absolute top-[0.1rem] grid size-[3.6rem] -translate-x-1/2 place-items-center rounded-[0.9rem] border-[0.2rem] border-wood-dark bg-gold shadow-md transition-[left] duration-[400ms] ease-in-out" style={{ left: `calc(1.6rem + (100% - 3.2rem) * ${(now.at + 0.5) / 7} + 2.6rem)` }} aria-hidden>
            <Mail className="size-[2rem] text-wood-dark" />
          </span>
        )}
      </div>
      <div className="grid flex-1 grid-cols-[1fr_27rem] gap-[2rem]">
        <div className="night in flex flex-col gap-[1rem]" style={nth(4)}>
          <h2>Our live server on Cloudflare Workers</h2>
          <div className="flex gap-[0.9rem]">
            {REQUESTS.map((r) => (
              <button key={r.name} type="button" className="press" aria-pressed={now?.r === r} onClick={() => send(r)}>{r.name}</button>
            ))}
          </div>
          <div className="flex flex-1 flex-col justify-center gap-2 rounded-[1rem] bg-[#0d0e30] px-6 [&_.code]:text-[1.7rem]!">
            {now && <p className="code text-[#8fe6ff]">{now.r.line}</p>}
            {now && !now.r.path && reply && reply !== 'waiting' ? (
              <p className="code swap" role="status"><span className="text-[#7dffc4]">200</span> {reply.body}<span className="block text-[1.15rem] font-normal text-[#c0c9f2]">example: a real one needs a signed-in player</span></p>
            ) : (
              <ReplyLine reply={reply} />
            )}
          </div>
        </div>
        <Facts list={FACTS.backend} from={5} className="flex flex-col justify-between gap-[0.7rem] [&_.fact]:py-[0.55rem]" />
      </div>
    </Frame>
  )
}
