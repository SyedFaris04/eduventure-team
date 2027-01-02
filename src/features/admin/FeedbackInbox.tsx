import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui'
import { supabase } from '../../services/supabase'
import { cyber } from '../cyber/api'

type Item = {
  id: number
  category: string
  rating: number | null
  preset: string | null
  body: string | null
  screen: string | null
  device: string | null
  appVersion: string | null
  ageBand: string
  createdAt: string
  /** Sent before feedback moved to Cloudflare, and still kept in Supabase. */
  old?: true
}
type OldItem = Omit<Item, 'appVersion' | 'ageBand' | 'createdAt'> & { app_version: string | null; age_band: string; created_at: string }
const key = ['admin', 'feedback']

/** Admins and moderators (English, like the rest of /admin): new player feedback, with the age band but never who sent it. */
export function FeedbackInbox() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const inbox = useQuery({
    queryKey: key,
    queryFn: async () => {
      // shortcut: reads both stores; drop the Supabase half (and its table) once every older note is marked done.
      const [now, { data, error }] = await Promise.all([cyber<Item[]>('GET', '/feedback'), supabase!.rpc('feedback_inbox')])
      if (error) throw error
      return [...now, ...(data as OldItem[]).map(({ app_version, age_band, created_at, ...f }): Item => ({ ...f, appVersion: app_version, ageBand: age_band, createdAt: created_at, old: true }))]
    },
  })

  async function close({ id, old }: Item) {
    await (old ? supabase!.rpc('close_feedback', { p_id: id }) : cyber('POST', `/feedback/${id}/done`))
    await queryClient.invalidateQueries({ queryKey: key })
  }

  return (
    <section aria-label="Player feedback" className="flex flex-col gap-2 rounded-2xl border-2 border-wood/40 bg-white p-3 text-sm">
      <h2 className="font-display text-lg font-bold text-wood-dark">Player feedback</h2>
      {inbox.error && <p role="alert">{inbox.error.message}</p>}
      {inbox.data?.length === 0 && <p>No new feedback.</p>}
      {inbox.data && inbox.data.filter((f) => !f.old).length >= 20 && <p>These are the newest 20. Mark some done to see the rest.</p>}
      <ul className="flex flex-col gap-2">
        {inbox.data?.map((f) => (
          <li key={`${f.old}${f.id}`} className="flex flex-wrap items-start gap-2 rounded-xl border border-wood/30 p-2">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-bold">
                {f.category}
                {f.rating && ` · ${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)}`}
              </span>
              {f.preset && <span>“{t(`feedback.presets.${f.preset}`, { lng: 'en' })}”</span>}
              {f.body && <span className="whitespace-pre-wrap break-words">{f.body}</span>}
              <span className="text-ink/60">
                {f.ageBand} · {f.screen ?? '—'} · {f.device ?? '—'} · {f.appVersion ?? '—'} · {new Date(f.createdAt).toLocaleString()}
              </span>
            </div>
            <Button variant="secondary" aria-label={`Mark ${f.old ? 'older ' : ''}feedback ${f.id} done`} onClick={() => void close(f)}>
              Done
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
