import { useEffect, useState } from 'react'
import { Gamepad2, Languages, Menu, Smartphone, X } from 'lucide-react'
import type { SiteCopy } from './App'
import type { Lang } from './copy'
import { APK_URL, PLAY_URL } from './links'
import { asset } from './ui'

export const SECTIONS = ['features', 'worlds', 'gameplay', 'community', 'safety'] as const

/** The logo symbol, the gold name and the tagline: links back to the top. */
export function Brand({ t, size = 'md' }: { t: SiteCopy; size?: 'md' | 'lg' }) {
  return (
    // Named by its visible words (WCAG 2.5.3): "EDUVENTURE Learn by playing".
    <a href="#top" className="flex min-w-0 items-center gap-2">
      <img src={asset('branding/logo/eduventure-symbol.svg')} alt="" width={size === 'lg' ? 52 : 40} height={size === 'lg' ? 52 : 40} className="shrink-0" />
      <span className="flex min-w-0 flex-col leading-none">
        <span className={`title-gold font-display font-bold tracking-wide ${size === 'lg' ? 'text-3xl' : 'text-xl sm:text-2xl'}`}>EDUVENTURE</span>
        {' '}
        <span className="mt-0.5 truncate text-xs font-bold text-mist">{t.footer.tagline}</span>
      </span>
    </a>
  )
}

/** The navigation: light over the hero, a parchment bar once the page scrolls; a menu on small screens. */
export function Nav({ t, lang, setLang }: { t: SiteCopy; lang: Lang; setLang: (l: Lang) => void }) {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open])

  const other: Lang = lang === 'en' ? 'ms' : 'en'
  const language = (
    <button type="button" onClick={() => setLang(other)} lang={other} className="btn btn-glass min-h-11! px-3! text-sm">
      <Languages size={18} aria-hidden /> <span className="hidden xl:inline">{t.nav.switchTo}</span>
      <span className="xl:hidden">{t.nav.switchShort}</span>
    </button>
  )

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${scrolled || open ? 'border-b-4 border-wood bg-cream shadow-[0_2px_0_var(--color-wood-dark)]' : 'border-b-4 border-transparent bg-cream/85'}`}>
      <nav aria-label={t.nav.label} className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:h-20">
        <div className="me-auto min-w-0">
          <Brand t={t} />
        </div>
        <ul className="hidden items-center gap-5 lg:flex">
          {SECTIONS.map((s) => (
            <li key={s}>
              <a href={`#${s}`} className="nav-link">{t.nav[s]}</a>
            </li>
          ))}
        </ul>
        <div className="hidden items-center gap-2 lg:flex">
          {language}
          <a href={APK_URL} aria-label={t.nav.android} title={t.nav.android} className="btn btn-gem min-h-11! px-3!">
            <Smartphone size={20} aria-hidden />
          </a>
          <a href={PLAY_URL} className="btn btn-gold min-h-11!">
            <Gamepad2 size={20} aria-hidden /> {t.nav.play}
          </a>
        </div>
        {/* Phones: the icon only, so the name beside it never gets cut off (the hero has the big Play button). */}
        <a href={PLAY_URL} aria-label={t.nav.play} className="btn btn-gold min-h-11! px-3! text-sm whitespace-nowrap sm:px-4! lg:hidden">
          <Gamepad2 size={20} aria-hidden /> <span className="hidden sm:inline">{t.nav.play}</span>
        </a>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="site-menu" aria-label={open ? t.nav.close : t.nav.menu} className="btn btn-glass min-h-11! px-3! lg:hidden">
          {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
        </button>
      </nav>
      {open && (
        <div id="site-menu" className="border-t border-wood/30 px-4 pb-5 lg:hidden">
          <ul className="mx-auto flex max-w-7xl flex-col py-2">
            {SECTIONS.map((s) => (
              <li key={s}>
                <a href={`#${s}`} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 text-lg font-bold text-star hover:bg-wood/10">
                  {t.nav[s]}
                </a>
              </li>
            ))}
          </ul>
          <div className="mx-auto flex max-w-7xl flex-wrap gap-2">
            {language}
            <a href={APK_URL} className="btn btn-gem min-h-11! flex-1">
              <Smartphone size={18} aria-hidden /> {t.nav.android}
            </a>
          </div>
        </div>
      )}
    </header>
  )
}
