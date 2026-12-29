import { useTranslation } from 'react-i18next'
import { passwordStrength } from './password'

const LOOK = { 1: ['weak', 'bg-danger'], 2: ['ok', 'bg-gold'], 3: ['strong', 'bg-grass-dark'] } as const

/** Shows, while typing, how hard a new password is to guess. The same rules decide whether the form accepts it. */
export function StrengthMeter({ password }: { password: string }) {
  const { t } = useTranslation()
  if (!password) return null
  const level = passwordStrength(password)
  const [word, colour] = LOOK[level]
  return (
    <div className="mt-1 flex items-center gap-2">
      <div className="flex flex-1 gap-1" aria-hidden>
        {[1, 2, 3].map((n) => (
          <span key={n} className={`h-2 flex-1 rounded-full transition-colors ${n <= level ? colour : 'bg-ink/15'}`} />
        ))}
      </div>
      <output className="text-sm font-semibold short:text-xs">{t(`auth.strength.${word}`)}</output>
    </div>
  )
}
