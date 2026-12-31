import { useState } from 'react'
import { Laptop, Smartphone } from 'lucide-react'
import { FACTS } from './content'
import { Facts, Frame, nth, pic } from './parts'

export const LANGS = [['en', 'English'], ['ms', 'Melayu'], ['zh', '中文'], ['ja', '日本語'], ['ar', 'العربية'], ['fr', 'Français'], ['es', 'Español']] as const

/** Real screenshots of the game's Home page, in every language, on a laptop and on a phone held sideways. */
export function Look() {
  const [phone, setPhone] = useState(false)
  const [lang, setLang] = useState<string>('en')
  return (
    <Frame id="frontend">
      <div className="grid flex-1 grid-cols-[27rem_1fr] gap-[2.6rem]">
        <div className="flex flex-col gap-[1rem]">
          <Facts list={FACTS.frontend} className="flex flex-1 flex-col gap-[1rem] [&_.fact]:flex-1" />
          <p className="night in text-center font-display text-[1.45rem] font-bold" style={nth(6)}>HTML · CSS · TypeScript<br />React · Tailwind · Three.js</p>
        </div>
        <div className="flex flex-col items-center justify-between">
          <div className="in grid h-[34rem] w-full place-items-center" style={nth(3)}>
            <div
              className="relative overflow-hidden border-[#20242e] bg-[#20242e] shadow-[0_1.2rem_2.4rem_rgb(20_30_60/0.45)] transition-all duration-700 ease-in-out"
              style={phone ? { width: '58rem', height: '28.2rem', borderWidth: '1.1rem 2.6rem', borderRadius: '3.2rem' } : { width: '58.6rem', height: '34rem', borderWidth: '0.9rem 0.9rem 1.6rem', borderRadius: '1.4rem' }}
            >
              <img key={`${lang}${phone}`} className="swap size-full object-cover" src={pic(`home-${lang}-${phone ? 'phone' : 'laptop'}`)} alt={`The game's Home page in ${LANGS.find((l) => l[0] === lang)![1]} on a ${phone ? 'phone' : 'laptop'}`} />
            </div>
          </div>
          <div className="in flex gap-[0.7rem]" style={nth(5)}>
            <button type="button" className="press" onClick={() => setPhone(!phone)}>{phone ? <Laptop aria-hidden /> : <Smartphone aria-hidden />} {phone ? 'Laptop' : 'Phone'}</button>
            {LANGS.map(([code, name]) => (
              <button key={code} type="button" lang={code} className="press plain px-[0.9rem]!" aria-pressed={lang === code} onClick={() => setLang(code)}>{name}</button>
            ))}
          </div>
        </div>
      </div>
      {/* Loaded ahead, so a change of language or screen never flickers. */}
      <div hidden>{LANGS.flatMap(([c]) => ['laptop', 'phone'].map((d) => <img key={c + d} src={pic(`home-${c}-${d}`)} alt="" />))}</div>
    </Frame>
  )
}
