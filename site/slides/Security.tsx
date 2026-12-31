import { useEffect, useState, type ReactNode } from 'react'
import { BadgeCheck, Clock, Code, Database, Fingerprint, KeyRound, ListChecks, LockKeyhole, ShieldX, UserCog, type LucideIcon } from 'lucide-react'
import { verifyText } from '../../server/api/src/game/sealing'
import { passwordStrength } from '../../src/features/authentication/password'
import sample from './certificate.json'
import { ask, Frame, nth, ReplyLine, type Reply } from './parts'

/** The same check as the game's certificate page, on a sample signed with a key made for these slides. */
export const genuine = (name: string) => {
  const real = JSON.parse(sample.payload) as { name: string }
  const text = name === real.name ? sample.payload : JSON.stringify({ ...real, name })
  return verifyText(sample.jwk, text, sample.signature)
}

function Certificate() {
  const [name, setName] = useState('Aina Siber')
  const [ok, setOk] = useState<boolean | null>(null)
  useEffect(() => {
    let live = true
    void genuine(name).then((v) => live && setOk(v), () => live && setOk(false))
    return () => void (live = false)
  }, [name])
  return (
    <>
      <div className={`rounded-[1.4rem] border-[0.3rem] bg-[linear-gradient(150deg,#16235f,#0a1236_55%,#2b1a5c)] p-9 text-center transition-colors duration-300 ${ok === false ? 'border-[#ff6b7d]' : 'border-[#ffd257]'}`}>
        <p className="font-display text-[1.5rem] text-[#8fe6ff]">Cyber Defender Certificate</p>
        <input aria-label="Name on the certificate" className="my-1 w-full rounded-[0.8rem] border-[0.16rem] border-dashed border-[#ffd257]/60 bg-transparent text-center font-display text-[4rem] leading-tight font-bold text-[#ffd257] outline-none focus:border-solid" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
        <p>passed all four Cyber HQ missions</p>
      </div>
      <p key={String(ok)} role="status" className={`slam flex items-center justify-center gap-3 rounded-[1.1rem] p-3 font-display text-[2rem] font-bold ${ok === false ? 'bg-[#7d1f33] text-white' : 'bg-[#0f5a4a] text-[#b5ffe0]'}`}>
        {ok === false ? <ShieldX className="size-[2.8rem]" aria-hidden /> : <BadgeCheck className="size-[2.8rem]" aria-hidden />}
        {ok === null ? 'Checking…' : ok ? 'Genuine: the signature fits' : 'Fake! The signature does not fit'}
      </p>
      <p className="text-[1.25rem] text-[#c0c9f2]">RSA-PSS, 3072-bit key. Reports are locked with RSA-OAEP and AES-256.</p>
    </>
  )
}

function Password() {
  const [p, setP] = useState('Password123!')
  const level = p ? passwordStrength(p) : 1
  const [word, colour] = ([['Refused: easy to guess', '#ff6b7d'], ['Fine', '#ffd257'], ['Strong', '#3ff2a8']] as const)[level - 1]
  return (
    <>
      <input aria-label="Try a password (it stays on this slide)" className="w-full rounded-[0.8rem] border-[0.16rem] border-[#8fa2ff] bg-[#0d0e30] px-5 py-3 font-display text-[2.8rem]" value={p} maxLength={40} autoComplete="off" spellCheck={false} onChange={(e) => setP(e.target.value)} />
      <div className="flex gap-2" aria-hidden>{[1, 2, 3].map((n) => <span key={n} className="h-4 flex-1 rounded-full transition-colors" style={{ background: n <= level ? colour : 'rgb(255 255 255 / 0.18)' }} />)}</div>
      <p role="status" className="font-display text-[2rem] font-bold" style={{ color: colour }}>{word}</p>
    </>
  )
}

function Xss() {
  const [text, setText] = useState('<img src=x onerror=alert("hacked")>')
  return (
    <>
      <input aria-label="A script typed into a report" className="code w-full rounded-[0.8rem] border-[0.16rem] border-[#ff9aa6] bg-[#0d0e30] px-5 py-4 text-[1.7rem]!" value={text} maxLength={70} spellCheck={false} onChange={(e) => setText(e.target.value)} />
      <p className="text-[1.25rem] text-[#c0c9f2]">What the admin sees:</p>
      <p className="min-h-[4rem] rounded-[0.8rem] bg-cream p-5 text-[1.9rem] font-bold break-all text-ink">{text}</p>
    </>
  )
}

/** Sends one harmless attack to the live server. */
function Attack({ path, label, recorded }: { path: string; label: string; recorded: { status: number; body: string } }) {
  const [reply, setReply] = useState<Reply | null | 'waiting'>(null)
  return (
    <>
      <p className="code rounded-[0.8rem] bg-[#0d0e30] p-5 text-[1.65rem]! text-[#ffb0b9]">{label}</p>
      <button type="button" className="press self-start" onClick={() => { setReply('waiting'); void ask(path, recorded).then(setReply) }}>Attack our live server</button>
      <div className="min-h-[7.4rem] rounded-[0.8rem] bg-[#0d0e30] p-5 [&_.code]:text-[1.65rem]!"><ReplyLine reply={reply} /></div>
    </>
  )
}

const Rows = ({ list }: { list: [string, string][] }) => (
  <ul className="flex flex-col gap-3">
    {list.map(([a, b]) => (
      <li key={a} className="flex items-center justify-between gap-5 rounded-[0.8rem] bg-[#0d0e30] px-5 py-[1.1rem] text-[1.7rem]"><span>{a}</span><b className="shrink-0 text-right text-[#7dffc4]">{b}</b></li>
    ))}
  </ul>
)

const SHIELDS: { name: string; icon: LucideIcon; attack: string; defence: string; body: ReactNode }[] = [
  { name: 'RSA signature', icon: KeyRound, attack: 'Forge a certificate', defence: 'Only our private key can sign', body: <Certificate /> },
  { name: 'Authentication', icon: Fingerprint, attack: 'Come in without signing in', defence: 'Every request needs a signed token', body: <Attack path="/missions" label="GET /missions   (no token)" recorded={{ status: 401, body: '{"error":"sign_in"}' }} /> },
  { name: 'Authorization', icon: UserCog, attack: 'Do an admin’s work as a player', defence: 'The role is checked again every time', body: <Rows list={[['Visitor opens the control room', '401 sign_in'], ['Player opens the control room', '403 admins_only'], ['Player changes another’s report', '404 not_found'], ['Admin opens it', '200, and it is logged']]} /> },
  { name: 'Password security', icon: LockKeyhole, attack: 'Guess or steal a password', defence: 'Weak ones refused, only bcrypt hashes kept', body: <Password /> },
  { name: 'Input validation', icon: ListChecks, attack: 'Send rubbish', defence: 'Checked in the browser and again on the server', body: <Rows list={[['Wrong type, or an extra field', '400 bad_input'], ['More than 64 KB', '400 bad_input'], ['The same answer twice', '409 already_answered'], ['More than 60 requests a minute', '429 slow_down']]} /> },
  { name: 'SQL injection', icon: Database, attack: 'Hide SQL inside a code', defence: 'Values travel apart from the query', body: <Attack path={`/verify/${encodeURIComponent("' OR 1=1 --")}`} label={"code: ' OR 1=1 --\nselect … from \"certificates\" where \"code\" = ?"} recorded={{ status: 404, body: '{"error":"not_found"}' }} /> },
  { name: 'XSS', icon: Code, attack: 'Hide a script inside a report', defence: 'Shown as plain words, never run', body: <Xss /> },
  { name: 'Session security', icon: Clock, attack: 'Use a computer left signed in', defence: 'The server closes idle sessions', body: <Rows list={[['Nothing done for 30 minutes', 'signed out'], ['Sign out', 'session ended'], ['A lost phone', 'sign out other devices'], ['Sign-in token', 'expires, then renewed']]} /> },
]

export function Security() {
  const [at, setAt] = useState(0)
  const s = SHIELDS[at]
  return (
    <Frame id="security">
      <div className="grid flex-1 grid-cols-[38rem_1fr] gap-[2.2rem]">
        <ul className="grid grid-cols-2 grid-rows-4 gap-[1rem]">
          {SHIELDS.map(({ name, icon: I }, i) => (
            <li key={name} className="in" style={nth(1 + i)}>
              <button type="button" aria-pressed={at === i} onClick={() => setAt(i)} className={`board flex size-full cursor-pointer items-center gap-4 px-5! text-left transition-transform hover:-translate-y-0.5 ${at === i ? 'border-[#d9660c]! bg-[linear-gradient(180deg,#ffe58a,#ffb12b)]!' : ''}`}>
                <I className="size-[3rem] shrink-0 text-wood-dark" aria-hidden />
                <b className="font-display text-[1.6rem] leading-tight">{name}</b>
              </button>
            </li>
          ))}
        </ul>
        <div className="night in flex flex-col gap-[1rem]" style={nth(4)}>
          <div key={s.name} className="swap flex flex-1 flex-col gap-[1.1rem]">
            <div className="grid grid-cols-[7.6rem_1fr] items-center gap-x-4 gap-y-2">
              <b className="rounded-full bg-[#a32c42] py-1 text-center font-display text-[1.35rem]">Attack</b>
              <p className="font-display text-[1.7rem] leading-tight font-bold">{s.attack}</p>
              <b className="rounded-full bg-[#14705a] py-1 text-center font-display text-[1.35rem]">Defence</b>
              <p className="font-display text-[1.7rem] leading-tight font-bold">{s.defence}</p>
            </div>
            <div className="flex flex-1 flex-col justify-center gap-[1rem]">{s.body}</div>
          </div>
        </div>
      </div>
    </Frame>
  )
}
