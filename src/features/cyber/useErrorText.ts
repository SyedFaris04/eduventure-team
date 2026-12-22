import { useTranslation } from 'react-i18next'
import { CyberError } from './api'

const KNOWN = ['offline', 'slow_down', 'missions_left', 'too_many_reports', 'being_reviewed', 'not_found', 'already_answered', 'finished']

/** A server error in the player's language. */
export function useErrorText() {
  const { t } = useTranslation()
  return (e: unknown) => t(`cyber.errors.${e instanceof CyberError && KNOWN.includes(e.code) ? e.code : 'server'}`)
}
