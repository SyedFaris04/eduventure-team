import { useTranslation } from 'react-i18next'
import { Award, Crown, Flame, Gem, Shield, Star, type LucideIcon } from 'lucide-react'
import type { RankId } from './ranks'

const LOOK: Record<RankId, { icon: LucideIcon; className: string }> = {
  common: { icon: Shield, className: 'border-wood/50 bg-cream text-wood-dark' },
  intermediate: { icon: Star, className: 'border-grass-dark bg-[#e6f2d6] text-[#3f6420]' },
  advanced: { icon: Award, className: 'border-water-dark bg-[#e3f3fb] text-water-dark' },
  expert: { icon: Gem, className: 'border-[#7e57c2] bg-[#ede7f6] text-[#5e35b1]' },
  master: { icon: Flame, className: 'border-[#ef6c00] bg-[#fff3e0] text-[#c45200]' },
  legend: { icon: Crown, className: 'border-wood-dark bg-gold text-ink' },
}

/** A player's rank title (decision #78), from Common to Legend. */
export function RankBadge({ title }: { title: RankId }) {
  const { t } = useTranslation()
  const { icon: Icon, className } = LOOK[title]
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border-2 px-2 text-xs font-bold ${className}`}>
      <Icon size={12} aria-hidden /> {t(`ranks.${title}`)}
    </span>
  )
}
