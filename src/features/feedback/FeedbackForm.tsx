import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Star } from 'lucide-react'
import { Button, Select } from '../../components/ui'
import { useSession } from '../authentication/useSession'
import { cyber, sealWords } from '../cyber/api'

export const CATEGORIES = ['bug', 'idea', 'like', 'other'] as const
type Category = (typeof CATEGORIES)[number]
export const PRESETS = Array.from({ length: 12 }, (_, i) => `f${String(i + 1).padStart(2, '0')}`)
const MAX_BODY = 500

// Coarse on purpose (decision #58): the system and screen size help with bugs; nothing that singles a device out.
const device = () => `${/Android|iPhone|iPad|Windows|Mac|CrOS|Linux/.exec(navigator.userAgent)?.[0] ?? 'other'} ${innerWidth}x${innerHeight}`

const ERRORS: Record<string, string> = { too_many: 'feedback.tooMany', slow_down: 'feedback.tooMany', no_contact: 'feedback.notAllowed' }

/** A type, 1–5 stars and a ready-made sentence; 13 and over may also type. The server checks everything again. */
export function FeedbackForm({ canType, screen }: { canType: boolean; screen: string }) {
  const { t } = useTranslation()
  const { session } = useSession()
  const [category, setCategory] = useState<Category | null>(null)
  const [rating, setRating] = useState<number | null>(null)
  const [preset, setPreset] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const textId = useId()

  const text = canType ? body.trim() : ''
  const ready = Boolean(category && (rating || preset || text)) && !busy

  async function send() {
    setBusy(true)
    setError(null)
    try {
      const sealed = text ? await sealWords(session!.user.id, { text }) : null
      await cyber('POST', '/feedback', { category, rating, preset: preset || null, sealed, screen, device: device(), version: import.meta.env.VITE_APP_VERSION ?? 'dev' })
      setSent(true)
    } catch (e) {
      setError(ERRORS[(e as { code?: string }).code ?? ''] ?? 'feedback.generic')
    } finally {
      setBusy(false)
    }
  }

  if (sent)
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <p role="status" className="font-display text-lg font-bold">{t('feedback.thanks')}</p>
        <Button
          variant="secondary"
          onClick={() => {
            setSent(false)
            setCategory(null)
            setRating(null)
            setPreset('')
            setBody('')
          }}
        >
          {t('feedback.again')}
        </Button>
      </div>
    )

  return (
    <div className="flex flex-col gap-3 short:gap-2">
      <p className="text-sm short:hidden">{t('feedback.intro')}</p>
      <div className="grid gap-3 short:grid-cols-2 short:gap-x-4 short:gap-y-2">
        <div className="flex flex-col gap-2">
          <div role="group" aria-label={t('feedback.what')} className="grid grid-cols-2 gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={`min-h-10 rounded-xl border-2 px-2 text-sm font-semibold ${category === c ? 'border-wood-dark bg-gold' : 'border-wood/30 bg-white/70'}`}
              >
                {t(`feedback.${c}`)}
              </button>
            ))}
          </div>
          <Select label={t('feedback.pick')} value={preset} onChange={(e) => setPreset(e.target.value)}>
            <option value="">—</option>
            {PRESETS.map((p) => (
              <option key={p} value={p}>
                {t(`feedback.presets.${p}`)}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <div role="group" aria-label={t('feedback.rating')} className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={t('feedback.star', { n })}
                aria-pressed={rating === n}
                onClick={() => setRating(rating === n ? null : n)}
                className="grid size-10 place-items-center rounded-xl"
              >
                <Star aria-hidden className={`size-7 ${rating && n <= rating ? 'fill-gold text-wood-dark' : 'text-wood/50'}`} />
              </button>
            ))}
          </div>
          {canType && (
            <div className="flex flex-col gap-1">
              {/* The smallest phones show the label as a placeholder instead (still read out by screen readers). */}
              <label htmlFor={textId} className="font-display font-medium short:text-sm tiny:sr-only">{t('feedback.more')}</label>
              <textarea
                id={textId}
                value={body}
                maxLength={MAX_BODY}
                rows={3}
                placeholder={t('feedback.more')}
                onChange={(e) => setBody(e.target.value)}
                className="rounded-xl border-[3px] border-wood/60 bg-white px-3 py-2 text-base short:text-sm tiny:h-14 tiny:py-1"
              />
              <span className="text-xs text-ink/70">{t('feedback.hint')}</span>
            </div>
          )}
          {error && <p role="alert" className="text-sm font-semibold text-danger">{t(error)}</p>}
          <Button disabled={!ready} onClick={() => void send()} className="mt-auto">
            {t('feedback.send')}
          </Button>
        </div>
      </div>
    </div>
  )
}
