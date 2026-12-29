import { ArrowDown } from 'lucide-react'
import type { SiteCopy } from '../App'
import { BrandIcon, Section, Shot, still } from '../ui'

type Key = keyof SiteCopy['features']['items']
// An uneven grid: two wide pictures, three square ones and one banner. Every picture is a real screenshot.
const CARDS: { key: Key; icon: string; shot?: string; span: string }[] = [
  { key: 'explore', icon: 'compass', shot: 'world-greenhaven', span: 'lg:col-span-2' },
  { key: 'quests', icon: 'book', shot: 'play-phishing', span: '' },
  { key: 'battles', icon: 'swords', shot: 'play-battle', span: '' },
  { key: 'pet', icon: 'paw', span: '' },
  { key: 'progress', icon: 'shield', shot: 'play-creator', span: '' },
  { key: 'island', icon: 'island', shot: 'world-my-island', span: 'lg:col-span-3' },
]

/** What you do in the game, in six cards. */
export function Features({ t }: { t: SiteCopy }) {
  return (
    <Section id="features" title={t.features.title} lead={t.features.lead}>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map(({ key, icon, shot, span }) => {
          const item = t.features.items[key]
          const wide = span === 'lg:col-span-3'
          return (
            <li key={key} className={`glass lift group flex overflow-hidden rounded-3xl ${span} ${wide ? 'flex-col lg:flex-row' : 'flex-col'}`}>
              <div className={`relative overflow-hidden ${wide ? 'aspect-video lg:aspect-auto lg:w-3/5' : span ? 'aspect-video' : 'aspect-video lg:aspect-auto lg:min-h-44 lg:flex-1'}`}>
                {shot ? (
                  <Shot name={shot} alt="" className="zoom h-full w-full object-cover" />
                ) : (
                  // The pet has no screenshot here: its live 3D version is further down the page.
                  <div className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_50%_40%,#fff6d0,transparent_62%),linear-gradient(180deg,#a9dcfb,#d9f0b8)]">
                    <img src={still('pets')} alt="" width={480} height={270} loading="lazy" decoding="async" className="zoom h-full w-full object-contain" />
                  </div>
                )}
                <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-wood-dark/30 to-transparent" />
              </div>
              <div className={`flex flex-col gap-2 p-5 ${wide ? 'flex-1 lg:justify-center lg:p-8' : span ? 'flex-1' : ''}`}>
                <h3 className="flex items-center gap-3 font-display text-xl font-bold text-star">
                  <BrandIcon name={icon} size={36} /> {item.title}
                </h3>
                <p className="text-mist">{item.text}</p>
                {key === 'pet' && (
                  <a href="#pet" className="mt-auto inline-flex items-center gap-1 self-start font-bold text-glow underline-offset-4 hover:underline">
                    {t.pet.title} <ArrowDown size={16} aria-hidden />
                  </a>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
