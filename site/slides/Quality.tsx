import { useEffect, useState } from 'react'
import { ChevronRight, Play } from 'lucide-react'
import { useCountUp } from '../useCountUp'
import { FACTS, TESTS } from './content'
import { Facts, Frame, nth, useShow, wait } from './parts'

const RUN: [text: string, colour?: string][] = [
  ['> npm test', '#8fe6ff'],
  ['✓ battles, pets, sound, 3D world, sign-in …'],
  [`Tests  ${TESTS.unit} passed | 1 skipped`, '#7dffc4'],
  ['> npm test   (server/api)', '#8fe6ff'],
  ['✓ marking, RSA, roles, sessions, injection …'],
  [`Tests  ${TESTS.api} passed`, '#7dffc4'],
  ['> npx playwright test', '#8fe6ff'],
  ['✓ sign up, battle, missions, certificate …'],
  [`${TESTS.browser} passed`, '#7dffc4'],
]
const RELEASE = ['Push', 'Tests', 'Build', 'Check the pages', 'Publish', 'Android app']

const Count = ({ n, label, run }: { n: number; label: string; run: boolean }) => (
  <li className="text-center">
    <b className="title-gold font-display text-[4.4rem] leading-none tabular-nums">{useCountUp(n, run)}</b>
    <span className="block font-bold">{label}</span>
  </li>
)

export function Quality() {
  const [lines, setLines] = useState(0)
  const show = useShow()
  const run = () =>
    void show(async (alive) => {
      for (let i = 0; i <= RUN.length && alive(); i++) {
        setLines(i)
        await wait(i % 3 === 1 ? 750 : 380)
      }
    })
  useEffect(() => () => void show(async () => undefined), []) // eslint-disable-line react-hooks/exhaustive-deps
  const step = Math.ceil((lines / RUN.length) * RELEASE.length)
  return (
    <Frame id="quality">
      <div className="grid flex-1 grid-cols-[1fr_38rem] gap-[2.2rem]">
        <div className="night in flex flex-col" style={nth(1)}>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[1.25rem] text-[#c0c9f2]">Real results, 31 December 2026</p>
            <button type="button" className="press" onClick={run}><Play aria-hidden /> Run the tests</button>
          </div>
          <div className="code flex-1 rounded-[1rem] bg-[#0d0e30] px-6 py-4 text-[1.5rem]! leading-[1.75]!" role="status">
            {RUN.slice(0, lines).map(([text, colour]) => <p key={text} className="swap" style={{ color: colour }}>{text}</p>)}
            {!lines && <p className="opacity-70">&gt; ready</p>}
          </div>
        </div>
        <div className="flex flex-col justify-between gap-[1.2rem]">
          <ul className="board in grid grid-cols-3" style={nth(2)}>
            <Count n={TESTS.unit} label="unit tests" run={lines >= 3} />
            <Count n={TESTS.api} label="API tests" run={lines >= 6} />
            <Count n={TESTS.browser} label="browser tests" run={lines >= 9} />
          </ul>
          <Facts list={FACTS.quality} from={3} className="flex flex-col gap-[0.9rem]" />
        </div>
      </div>
      <ol className="board in flex items-center justify-between py-[0.9rem]!" style={nth(6)}>
        {RELEASE.map((name, i) => (
          <li key={name} className={`flex items-center font-display text-[1.6rem] font-bold ${i < RELEASE.length - 1 ? 'flex-1' : ''}`}>
            <span className={`rounded-full border-[0.18rem] px-4 py-1 whitespace-nowrap transition-colors duration-300 ${i < step ? 'border-[#3d6b24] bg-[#93d04f]' : 'border-wood bg-cream'}`}>{name}</span>
            {i < RELEASE.length - 1 && <ChevronRight className="mx-auto size-[2rem] text-wood" aria-hidden />}
          </li>
        ))}
      </ol>
    </Frame>
  )
}
