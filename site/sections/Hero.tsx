import { Gamepad2, Globe, Smartphone } from 'lucide-react'
import type { SiteCopy } from '../App'
import { APK_URL, PLAY_URL } from '../links'
import { Hero3D } from '../Hero3D'
import { BrandIcon } from '../ui'

/** The first screen: the promise and both ways to play, on a parchment board in front of the game's own world. */
export function Hero({ t }: { t: SiteCopy }) {
  return (
    <section aria-labelledby="hero-title" className="relative flex flex-col overflow-hidden pt-20 lg:min-h-[100svh] lg:justify-center lg:pt-24 lg:pb-16">
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-6 pb-8 lg:pb-0">
        <div className="flex max-w-xl flex-col items-center text-center lg:items-start lg:text-start max-lg:mx-auto">
          <p className="rounded-full border-2 border-wood bg-cream px-4 py-1 text-sm font-bold tracking-[0.15em] text-glow uppercase">{t.hero.eyebrow}</p>
          <h1 id="hero-title" className="title-gold mt-4 font-display text-[clamp(3rem,8vw,5.25rem)] leading-[0.95] font-bold">
            <span className="block">{t.hero.line1}</span>
            <span className="block">{t.hero.line2}</span>
            <span className="block">{t.hero.line3}</span>
          </h1>
          <div className="glass mt-5 w-full rounded-3xl p-5">
            <p className="font-display text-xl font-semibold text-star sm:text-2xl">{t.hero.power}</p>
            <p className="mt-2 text-lg text-mist">{t.hero.lead}</p>
            <div className="mt-5 flex w-full flex-col gap-3 sm:flex-row">
              <a href={PLAY_URL} className="btn btn-gold btn-lg pulse-glow flex-1">
                <Gamepad2 aria-hidden /> {t.hero.play}
              </a>
              <a href={APK_URL} className="btn btn-gem btn-lg flex-1">
                <Smartphone aria-hidden /> {t.hero.download}
              </a>
            </div>
            <p className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-bold text-mist lg:justify-start">
              <span className="flex items-center gap-2">
                <Globe size={16} aria-hidden /> {t.hero.platforms}
              </span>
              <span className="text-gem">{t.hero.free}</span>
            </p>
          </div>
        </div>
      </div>
      <Hero3D label={t.hero.scene} />
      {/* Real numbers only (checked against the live game). */}
      <div aria-hidden data-overlay className="float glass absolute top-28 right-8 z-10 hidden items-center gap-2 rounded-2xl px-3 py-2 lg:flex">
        <BrandIcon name="book" size={32} />
        <span className="font-display text-lg leading-tight font-bold">256<span className="block text-xs font-bold text-mist">{t.stats.questions.split(',')[0]}</span></span>
      </div>
      <div aria-hidden data-overlay className="float-slow glass absolute top-28 right-64 z-10 hidden items-center gap-2 rounded-2xl px-3 py-2 lg:flex">
        <BrandIcon name="swords" size={32} />
        <span className="font-display text-lg leading-tight font-bold">5<span className="block text-xs font-bold text-mist">{t.stats.bosses}</span></span>
      </div>
    </section>
  )
}
