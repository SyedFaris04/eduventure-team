import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Laptop, LogOut } from 'lucide-react'
import { supabase } from '../../services/supabase'
import { cyber, type DeviceSession } from './api'
import { useErrorText } from './useErrorText'

/** Where this account is signed in, and a way to end the others. */
export function DevicesTab({ uid }: { uid?: string }) {
  const { t, i18n } = useTranslation()
  const client = useQueryClient()
  const errorText = useErrorText()
  const key = ['cyber', 'sessions', uid]
  const list = useQuery({ queryKey: key, queryFn: () => cyber<DeviceSession[]>('GET', '/sessions') })
  const endOthers = useMutation({
    mutationFn: async () => {
      // Supabase stops the other devices renewing their sign-in; the Cyber API refuses them from now on.
      const { error } = await supabase!.auth.signOut({ scope: 'others' })
      if (error) throw error
      await cyber<void>('DELETE', '/sessions/others')
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: key }),
  })
  const when = (s: string) => new Date(s).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' })
  const error = list.error ?? endOthers.error
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-3 short:gap-2">
      <p className="text-[var(--cy-dim)] short:text-sm">{t('cyber.devices.intro')}</p>
      <ul className="flex flex-col gap-2">
        {list.data?.map((s) => (
          <li key={s.id} className={`cy-chip flex items-center gap-3 p-3 short:p-2 ${s.current ? 'on' : ''}`}>
            <Laptop className="shrink-0 text-[var(--cy-cyan)]" aria-hidden />
            <div className="flex-1">
              <p className="font-bold">
                {s.device} {s.current && <span className="text-[var(--cy-mint)]">· {t('cyber.devices.this')}</span>}
              </p>
              <p className="text-sm text-[var(--cy-dim)]">{t('cyber.devices.seen', { when: when(s.lastSeenAt) })}</p>
            </div>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="cy-chip wrong px-3 py-2 font-semibold">
          {errorText(error)}
        </p>
      )}
      <button type="button" className="cy-btn danger self-start" disabled={endOthers.isPending || (list.data?.length ?? 0) < 2} onClick={() => endOthers.mutate()}>
        <LogOut size={18} aria-hidden /> {t('cyber.devices.endOthers')}
      </button>
    </section>
  )
}
