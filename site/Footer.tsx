import type { SiteCopy } from './App'
import { APK_URL, PLAY_URL, PRIVACY_URL } from './links'
import { Brand, SECTIONS } from './Nav'

/** Every link here goes somewhere real: page sections, the game, the app, and the game's privacy page. */
export function Footer({ t }: { t: SiteCopy }) {
  const col = 'flex flex-col gap-2'
  const head = 'font-display text-sm font-bold tracking-[0.15em] text-glow uppercase'
  const link = 'text-mist hover:text-star hover:underline'
  return (
    <footer className="border-t-4 border-wood bg-[#fff1d8] px-4 pt-12 pb-8">
      <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <Brand t={t} size="lg" />
          <p className="text-sm text-mist">{t.footer.made}</p>
        </div>
        <nav aria-label={t.footer.explore} className={col}>
          <p className={head}>{t.footer.explore}</p>
          {SECTIONS.map((s) => (
            <a key={s} href={`#${s}`} className={link}>{t.nav[s]}</a>
          ))}
        </nav>
        <nav aria-label={t.footer.platform} className={col}>
          <p className={head}>{t.footer.platform}</p>
          <a href={PLAY_URL} className={link}>{t.footer.play}</a>
          <a href={APK_URL} className={link}>{t.footer.download}</a>
        </nav>
        <nav aria-label={t.footer.legal} className={col}>
          <p className={head}>{t.footer.legal}</p>
          <a href={PRIVACY_URL} className={link}>{t.footer.privacy}</a>
          <a href="#safety" className={link}>{t.footer.safety}</a>
        </nav>
      </div>
      <p className="mx-auto mt-10 max-w-6xl border-t border-wood/30 pt-6 text-center text-xs text-mist">© {new Date().getFullYear()} EDUVENTURE · {t.footer.tagline}</p>
    </footer>
  )
}
