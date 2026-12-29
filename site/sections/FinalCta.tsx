import { Gamepad2, MessageSquareText, Smartphone } from 'lucide-react'
import type { SiteCopy } from '../App'
import { APK_URL, PLAY_URL } from '../links'
import { asset, BrandIcon, still, useReveal } from '../ui'

/** The last invitation, with the mascot celebrating, and where feedback goes (the game's own Send feedback). */
export function FinalCta({ t }: { t: SiteCopy }) {
  const ref = useReveal<HTMLDivElement>()
  return (
    <section aria-labelledby="cta-title" className="px-4 py-16">
      <div ref={ref} className="reveal relative mx-auto max-w-6xl overflow-hidden dusk rounded-[2rem] border-4 border-wood bg-[#1d2058] p-6 shadow-[0_0_0_3px_var(--color-wood-dark),0_14px_30px_rgb(59_42_30/0.35)] sm:p-10">
        <img src={asset('hero-evening.webp')} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover object-[50%_80%]" />
        <div aria-hidden className="absolute inset-0 bg-[#15184a]/70" />
        <div className="relative grid items-center gap-6 lg:grid-cols-[auto_1fr_auto]">
          <BrandIcon name="trophy" size={120} className="mx-auto hidden lg:block" />
          <div className="text-center lg:text-start">
            <h2 id="cta-title" className="title-gold font-display text-3xl leading-tight font-bold sm:text-4xl">{t.cta.title}</h2>
            <p className="mt-3 max-w-xl text-lg text-star lg:max-w-none">{t.cta.text}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <a href={PLAY_URL} className="btn btn-gold btn-lg">
                <Gamepad2 aria-hidden /> {t.cta.play}
              </a>
              <a href={APK_URL} className="btn btn-gem btn-lg">
                <Smartphone aria-hidden /> {t.cta.download}
              </a>
            </div>
          </div>
          <img src={still('slime-celebrating')} alt="" width={180} height={180} loading="lazy" className="float mx-auto w-36 sm:w-44" />
        </div>
      </div>
      <div className="glass mx-auto mt-6 flex max-w-6xl flex-col items-center gap-3 rounded-3xl p-5 text-center sm:flex-row sm:text-start">
        <MessageSquareText size={28} className="shrink-0 text-glow" aria-hidden />
        <p>
          <b className="font-display text-lg text-star">{t.cta.feedbackTitle}.</b> <span className="text-mist">{t.cta.feedbackText}</span>
        </p>
      </div>
    </section>
  )
}
