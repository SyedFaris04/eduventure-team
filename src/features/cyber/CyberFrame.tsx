import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import { FitToScreen } from '../../components/ui'
import { useShortScreen } from '../../app/useShortScreen'
import './cyber.css'

/** x, width, height and colour of each tower; drawn once, no script runs. */
const TOWERS = [
  [2, 7, 30, '#141d4d'], [10, 5, 44, '#101840'], [16, 8, 26, '#182257'], [25, 5, 52, '#111a47'], [31, 9, 34, '#151f52'], [41, 4, 24, '#111a47'],
  [55, 5, 28, '#131c4a'], [61, 8, 46, '#101840'], [70, 6, 32, '#182257'], [77, 5, 56, '#111a47'], [83, 8, 38, '#151f52'], [92, 6, 27, '#101840'],
] as const

/** The night city behind every cyber page. */
export function CyberBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden cy-sky">
      <svg className="absolute inset-x-0 bottom-[34%] h-[46%] w-full opacity-45" viewBox="0 0 100 60" preserveAspectRatio="none">
        {TOWERS.map(([x, w, h, fill], i) => (
          <g key={i}>
            <rect x={x} y={60 - h} width={w} height={h} fill={fill} />
            <rect x={x} y={60 - h} width={w} height={0.5} fill={i % 2 ? '#35e0ff' : '#ff5fb0'} opacity={0.8} />
            {Array.from({ length: Math.floor(h / 5) }, (_, r) => [0.2, 0.6].map((c, k) =>
              (i * 7 + r * 3 + k) % 4 ? <rect key={`${r}-${k}`} x={x + w * c} y={62.5 - h + r * 5} width={w * 0.2} height={1.6} fill={(i + r + k) % 3 ? '#4aa8ff' : '#ffd257'} opacity={0.65} /> : null,
            ))}
          </g>
        ))}
      </svg>
      <div className="cy-floor" />
      <div className="cy-haze" />
    </div>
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
