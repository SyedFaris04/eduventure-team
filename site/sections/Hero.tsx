import { Gamepad2, Globe, Smartphone } from 'lucide-react'
import type { SiteCopy } from '../App'
import { APK_URL, PLAY_URL } from '../links'
import { Hero3D } from '../Hero3D'
import { BrandIcon, mascot } from '../ui'

/** The first screen: the promise, both ways to play, and the game's own heroes on a floating island at night. */
export function Hero({ t }: { t: SiteCopy }) {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden px-4 pt-24 pb-14 sm:pt-28 lg:min-h-[100svh] lg:pb-20">
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-start">
          <p className="rounded-full border border-glow/40 bg-glow/10 px-4 py-1 text-sm font-bold tracking-[0.2em] text-glow uppercase">{t.hero.eyebrow}</p>
          <h1 id="hero-title" className="title-gold mt-5 font-display text-[clamp(3rem,9vw,6rem)] leading-[0.92] font-bold">
            <span className="block">{t.hero.line1}</span>
            <span className="block">{t.hero.line2}</span>
            <span className="block">{t.hero.line3}</span>
          </h1>
          <p className="mt-5 font-display text-xl font-semibold text-star italic sm:text-2xl">{t.hero.power}</p>
          <p className="mt-3 max-w-xl text-lg text-mist">{t.hero.lead}</p>
          <div className="mt-7 flex w-full max-w-xl flex-col gap-3 sm:flex-row">
            <a href={PLAY_URL} className="btn btn-gold btn-lg pulse-glow flex-1">
              <Gamepad2 aria-hidden /> {t.hero.play}
            </a>
            <a href={APK_URL} className="btn btn-gem btn-lg flex-1">
              <Smartphone aria-hidden /> {t.hero.download}
            </a>
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm font-bold text-mist">
            <Globe size={16} aria-hidden /> {t.hero.platforms}
          </p>
          <p className="mt-1 text-sm font-bold text-gem">{t.hero.free}</p>
        </div>

        <div className="relative">
          <div aria-hidden className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgb(62_230_255/0.28),transparent_65%)] blur-2xl" />
          <Hero3D label={t.hero.scene} />
          {/* Real numbers only (checked against the live game). */}
          <div aria-hidden data-overlay className="float glass absolute top-2 left-0 flex items-center gap-2 rounded-2xl px-3 py-2 sm:left-2">
            <BrandIcon name="book" size={32} />
            <span className="font-display text-lg leading-tight font-bold">250<span className="block text-xs font-bold text-mist">{t.stats.questions.split(',')[0]}</span></span>
          </div>
          <div aria-hidden data-overlay className="float-slow glass absolute top-10 right-0 flex items-center gap-2 rounded-2xl px-3 py-2 sm:right-2">
            <BrandIcon name="swords" size={32} />
            <span className="font-display text-lg leading-tight font-bold">5<span className="block text-xs font-bold text-mist">{t.stats.bosses}</span></span>
          </div>
          <div data-overlay className="float absolute -bottom-4 left-0 w-24 sm:w-32 lg:-left-6 lg:w-36">
            <img src={mascot('happy')} alt="" width={140} height={140} className="wave w-full" />
          </div>
        </div>
      </div>
    </section>
  )
}
