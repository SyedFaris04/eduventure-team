import { useEffect } from 'react'
import { useRouteError } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Button, Panel } from '../components/ui'
import { withBase } from './base'

/** Instead of a blank page when a screen breaks, or when its file is gone because a newer version was published. */
export function Crash() {
  const { t } = useTranslation()
  const error = useRouteError()
  useEffect(() => console.error(error), [error])
  return (
    <main className="grid min-h-dvh place-items-center bg-cream p-6 text-center">
      <Panel title={t('common.crashTitle')}>
        <p role="alert" className="mb-4 max-w-sm">
          {t('common.crashBody')}
        </p>
        {/* A full load, not a link: it also fetches the newest version. */}
        <Button size="lg" onClick={() => location.assign(withBase('/'))}>
          {t('common.backToStart')}
        </Button>
      </Panel>
    </main>
  )
}
