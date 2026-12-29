import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { buttonClasses, Paged } from '../../components/ui'
import { useShortScreen } from '../../app/useShortScreen'
import { SceneBackdrop } from '../landing/SceneBackdrop'
import { PRIVACY_CONTACT, privacyText } from './privacyText'

/** The plain-language privacy notice. Sideways phones show one part at a time instead of scrolling. */
export function PrivacyPage() {
  const { t, i18n } = useTranslation()
  const short = useShortScreen()
  const text = privacyText(i18n.language)
  const lang = text === privacyText('ms') ? 'ms' : 'en'
  const last = text.sections.length - 1

  return (
    <main className="relative min-h-dvh short:h-dvh short:overflow-hidden">
      <SceneBackdrop />
      <article lang={lang} dir="auto" className="relative mx-auto flex max-w-3xl flex-col gap-3 px-4 py-6 short:h-dvh short:py-2 short:gap-1.5">
        <header className="flex flex-wrap items-center gap-3 short:gap-2">
          <Link to="/" className={buttonClasses('secondary', 'md', 'px-3')}>
            <ArrowLeft size={18} className="rtl:rotate-180" aria-hidden /> {t('common.back')}
          </Link>
          <h1 className="flex items-center gap-2 rounded-2xl bg-cream/90 px-3 font-display text-3xl font-bold text-wood-dark short:text-xl">
            <ShieldCheck aria-hidden /> {text.title}
          </h1>
          <p className="ms-auto rounded-full bg-cream/90 px-3 py-0.5 text-xs font-semibold text-wood-dark">{text.updated}</p>
        </header>
        <Paged items={text.sections} perPage={short ? 1 : Infinity} label={text.title} className="flex min-h-0 flex-col gap-3">
          {(s, i) => (
            <section key={s.title} className="rounded-2xl border-[3px] border-wood bg-cream/95 p-4 short:p-2.5">
              {i === 0 && <p className="mb-2 font-semibold short:text-xs">{text.intro}</p>}
              <h2 className="font-display text-xl font-bold text-wood-dark short:text-base">{s.title}</h2>
              <ul className="mt-1 list-disc space-y-1 ps-5 short:space-y-0.5 short:text-xs">
                {s.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {i === last && (
                <p className="mt-2 font-semibold short:text-xs">
                  {PRIVACY_CONTACT ? text.contact.replace('{{contact}}', PRIVACY_CONTACT) : text.contactPlanned}
                </p>
              )}
            </section>
          )}
        </Paged>
      </article>
    </main>
  )
}
