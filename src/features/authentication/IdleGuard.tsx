import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Modal } from '../../components/ui'
import { cyber, cyberConnected } from '../cyber/api'
import { endExpiredSession, idleLeft, isAccount, stamp, WARN_MS } from './idle'
import { useSession } from './useSession'

const EVENTS = ['pointerdown', 'keydown', 'touchstart', 'wheel'] as const
/** While someone is playing, the server hears about it this often, so its own 30 minutes end when this device's do: Home asks it too. */
const TOUCH_MS = 60_000

/** Watches for a player who has walked away: warns a minute before, then signs the account out. */
export function IdleGuard() {
  const { t } = useTranslation()
  const { session } = useSession()
  const [seconds, setSeconds] = useState<number | null>(null)
  const account = Boolean(session && !session.user.is_anonymous)
  const signedInAt = Date.parse(session?.user.last_sign_in_at ?? '') || 0

  useEffect(() => {
    let last = 0
    let touched = 0
    const check = () => {
      if (!isAccount()) return setSeconds(null)
      const left = idleLeft(Date.now(), signedInAt)
      if (left <= 0) void endExpiredSession('idle')
      setSeconds(left > 0 && left <= WARN_MS ? Math.ceil(left / 1000) : null)
    }
    const active = () => {
      const now = Date.now()
      if (now - last < 1000) return
      // The time may have run out while this tab slept: a late click must not bring the session back.
      if (isAccount() && idleLeft(now, signedInAt) <= 0) return check()
      last = now
      stamp(now)
      if (cyberConnected && isAccount() && now - touched > TOUCH_MS) {
        touched = now
        void cyber('POST', '/sessions/touch').catch(() => undefined)
      }
      setSeconds(null)
    }
    check()
    const timer = setInterval(check, 1000)
    for (const e of EVENTS) window.addEventListener(e, active, { passive: true, capture: true })
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      for (const e of EVENTS) window.removeEventListener(e, active, { capture: true })
      document.removeEventListener('visibilitychange', check)
    }
  }, [account, signedInAt])

  const stay = () => {
    stamp()
    setSeconds(null)
  }
  return (
    <Modal open={account && seconds !== null} onClose={stay} title={t('cyber.idle.title')}>
      <p className="mb-4">{t('cyber.idle.body', { seconds: seconds ?? 0 })}</p>
      <Button onClick={stay}>{t('cyber.idle.stay')}</Button>
    </Modal>
  )
}
