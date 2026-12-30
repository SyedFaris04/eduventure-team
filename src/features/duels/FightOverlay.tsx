import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { HIT, KO, type Style } from '../../world3d/arena/cuts'
import type { Playing } from './fight'

const at = (ms: number, length?: number) => ({ '--at': `${ms}ms`, ...(length ? { '--for': `${length}ms` } : {}) }) as CSSProperties

/** The words and flashes over a cutscene: the names at the start, the slam of a blow, and the last one's name and K.O. */
export function FightOverlay({ cut, me, them, attack }: { cut: Playing; me: string; them: string; /** The winner's fighting style. */ attack: { style: Style; colour: string } }) {
  const { t } = useTranslation()
  const mine = cut.by === 'me'
  if (cut.kind === 'intro')
    return (
      <div key={cut.id} className="fight-layer pointer-events-none absolute inset-0 flex items-center justify-center gap-3 px-4" style={{ '--for': '2700ms' } as CSSProperties}>
        <p className="fight-side fight-word flex-1 truncate py-2 text-end font-display text-4xl font-bold text-[#8fd3ff] short:text-3xl" style={{ '--side': 1 } as CSSProperties}>{me}</p>
        <p className="fight-word font-display text-6xl font-bold text-gold italic short:text-5xl" aria-hidden>VS</p>
        <p className="fight-side fight-word flex-1 truncate py-2 text-start font-display text-4xl font-bold text-[#ffb09a] short:text-3xl" style={{ '--side': -1 } as CSSProperties}>{them}</p>
      </div>
    )
  if (cut.kind === 'hit')
    return (
      <div key={cut.id} role="status" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="fight-lines absolute inset-0" style={at(HIT.impact - 420)} />
        <div className="fight-flash absolute inset-0" style={at(HIT.impact)} />
        <div className="fight-slam absolute inset-x-0 top-[24%] text-center" style={at(HIT.impact + 40, 1350)}>
          <p className={`fight-word font-display text-7xl font-bold italic short:text-5xl ${mine ? 'text-gold' : 'text-[#ff8a75]'}`}>{mine ? t('duels.hitThem') : t('duels.hitMe')}</p>
        </div>
      </div>
    )
  if (cut.kind !== 'ko') return null
  return (
    <div key={cut.id} role="status" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="finisher-bar top-0" />
      <div className="finisher-bar bottom-0" />
      <div className="fight-band absolute inset-x-[-6%] top-[60%] flex justify-center py-2 short:py-1" style={{ ...at(KO.charge + 60, 1500), '--side': mine ? 1 : -1, background: `linear-gradient(90deg, transparent, ${attack.colour} 22%, ${attack.colour} 78%, transparent)` } as CSSProperties}>
        <p className="fight-word font-display text-6xl font-bold text-white italic short:text-4xl">{t(`duels.ultimate.${attack.style}`)}</p>
      </div>
      <div className="fight-lines absolute inset-0" style={at(KO.dive - 200)} />
      <div className="fight-flash absolute inset-0" style={at(KO.impact)} />
      <div className="fight-slam absolute inset-x-0 top-[22%] text-center" style={at(KO.impact + KO.freeze, 1900)}>
        <p className="fight-word font-display text-[9rem] leading-none font-bold text-gold italic short:text-8xl">{t('duels.ko')}</p>
      </div>
    </div>
  )
}
