import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import { FitToScreen } from '../../components/ui'
import { useShortScreen } from '../../app/useShortScreen'
import { SceneBackdrop } from '../landing/SceneBackdrop'
import './cyber.css'

/** The storybook world at nightfall, with the magic gate glowing: Cyber HQ lies just behind it. */
export function CyberBackdrop() {
  return (
    <>
      <SceneBackdrop mood="evening" />
      <div aria-hidden className="cy-dusk pointer-events-none fixed inset-0" />
    </>
  )
}

type Props = { title: ReactNode; back?: string; actions?: ReactNode; children: ReactNode }

/** Page frame: header and content. On a phone held sideways the content shrinks to fit, so nothing scrolls. */
export function CyberFrame({ title, back = '/home', actions, children }: Props) {
  const { t } = useTranslation()
  const short = useShortScreen()
  return (
    <main className="cy relative min-h-dvh short:h-dvh short:overflow-hidden">
      <CyberBackdrop />
      <div className="relative mx-auto flex min-h-dvh max-w-5xl flex-col gap-4 px-4 py-5 short:h-dvh short:min-h-0 short:max-w-none short:gap-2 short:px-3 short:py-2">
        <header className="flex flex-wrap items-center gap-3 short:flex-nowrap short:gap-2">
          <Link to={back} aria-label={t('common.back')} className="cy-btn ghost px-3!">
            <ArrowLeft size={18} className="rtl:rotate-180" aria-hidden />
          </Link>
          <h1 className="flex min-w-0 items-center gap-2 text-2xl leading-tight font-bold short:text-lg">{title}</h1>
          <div className="ms-auto flex flex-wrap items-center gap-2 short:flex-nowrap">{actions}</div>
        </header>
        {/* The same element at every size: a different one would restart the mission whenever a phone is turned. */}
        <FitToScreen className={short ? 'flex-1' : 'overflow-visible! [&>*]:m-0! [&>*]:transform-none!'}>{children}</FitToScreen>
      </div>
    </main>
  )
}

export function CyberMessage({ children }: { children: ReactNode }) {
  return (
    <div className="cy-panel mx-auto max-w-lg p-6 text-center font-semibold" role="status">
      {children}
    </div>
  )
}
