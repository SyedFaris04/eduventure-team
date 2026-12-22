import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LockKeyhole, Pencil, Send, Trash2 } from 'lucide-react'
import { CATEGORIES, cyber, sendReport, type Category, type Report } from './api'
import { useErrorText } from './useErrorText'

const EMPTY = { category: 'phishing' as Category, title: '', details: '' }

/** Scam reports: write, read, change and delete your own. They are sealed in the browser before they are sent. */
export function ReportsTab({ uid }: { uid: string }) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const errorText = useErrorText()
  const key = ['cyber', 'reports', uid]
  const list = useQuery({ queryKey: key, queryFn: () => cyber<Report[]>('GET', '/reports') })
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState<string>()
  const [confirming, setConfirming] = useState<string>()

  const reset = () => {
    setForm(EMPTY)
    setEditing(undefined)
  }
  const save = useMutation({
    mutationFn: () => sendReport(uid, form.category, { title: form.title.trim(), details: form.details.trim() }, editing),
    onSuccess: () => {
      reset()
      void client.invalidateQueries({ queryKey: key })
    },
  })
  const remove = useMutation({
    mutationFn: (id: string) => cyber<void>('DELETE', `/reports/${id}`),
    onSuccess: (_r, id) => {
      if (id === editing) reset()
      void client.invalidateQueries({ queryKey: key })
    },
  })
  const error = save.error ?? remove.error ?? list.error

  return (
    <div className="grid gap-4 md:grid-cols-2 short:grid-cols-2 short:gap-2">
      <form
        className="cy-panel flex flex-col gap-3 p-5 short:gap-1.5 short:p-2.5 short:text-sm"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate()
        }}
      >
        <h2 className="text-lg font-bold short:text-base">{t(editing ? 'cyber.report.edit' : 'cyber.report.new')}</h2>
        <div className="flex flex-col gap-3 short:grid short:grid-cols-2 short:gap-2">
          <label className="flex flex-col gap-1 font-semibold">
            {t('cyber.report.category')}
            <select className="cy-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(`cyber.report.categories.${c}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 font-semibold">
            {t('cyber.report.titleField')}
            <input className="cy-input" required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
        </div>
        <label className="flex flex-col gap-1 font-semibold">
          {t('cyber.report.details')}
          <textarea className="cy-input min-h-28 resize-y short:min-h-14" required maxLength={2000} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} />
        </label>
        <p className="text-sm text-[var(--cy-dim)] short:text-xs">{t('cyber.report.advice')}</p>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="cy-btn" disabled={save.isPending || !form.title.trim() || !form.details.trim()}>
            <Send size={18} aria-hidden /> {t(editing ? 'cyber.report.save' : 'cyber.report.send')}
          </button>
          {editing && (
            <button type="button" className="cy-btn ghost" onClick={reset}>
              {t('home.cancel')}
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="cy-chip wrong px-3 py-2 font-semibold">
            {errorText(error)}
          </p>
        )}
        {save.data && !editing && (
          <details className="cy-chip right px-3 py-2 text-sm">
            <summary className="cursor-pointer font-semibold">
              <LockKeyhole size={16} className="me-1 inline" aria-hidden /> {t('cyber.report.sealed')}
            </summary>
            <code className="mt-1 block max-h-24 overflow-y-auto text-xs break-all text-[var(--cy-mint)]">{save.data.sealed.ciphertext}</code>
          </details>
        )}
      </form>

      <section aria-label={t('cyber.report.mine')} className="flex flex-col gap-2">
        <h2 className="text-lg font-bold short:text-base">{t('cyber.report.mine')}</h2>
        {list.data?.length === 0 && <p className="text-[var(--cy-dim)]">{t('cyber.report.none')}</p>}
        <ul className="flex flex-col gap-2 short:max-h-[60dvh] short:overflow-y-auto">
          {list.data?.map((r) => (
            <li key={r.id} className="cy-panel p-3 short:p-2 short:text-sm">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-bold break-words">{r.body?.title ?? t('cyber.report.unreadable')}</p>
                  <p className="text-xs font-semibold text-[var(--cy-dim)]">
                    {t(`cyber.report.categories.${r.category}`)} · {t(`cyber.report.status.${r.status}`)} · {new Date(r.createdAt).toLocaleDateString()}
                  </p>
                </div>
                {r.status === 'new' && r.body && (
                  <button
                    type="button"
                    className="cy-chip grid size-10 place-items-center"
                    aria-label={t('cyber.report.editOne', { title: r.body.title })}
                    onClick={() => {
                      setEditing(r.id)
                      setForm({ category: r.category, ...r.body! })
                    }}
                  >
                    <Pencil size={16} aria-hidden />
                  </button>
                )}
                <button type="button" className="cy-chip grid size-10 place-items-center" aria-label={t('cyber.report.deleteOne', { title: r.body?.title ?? '' })} onClick={() => setConfirming(r.id)}>
                  <Trash2 size={16} aria-hidden />
                </button>
              </div>
              {r.body && <p className="mt-1 text-sm break-words whitespace-pre-wrap">{r.body.details}</p>}
              {confirming === r.id && (
                <div className="mt-2 flex flex-wrap items-center gap-2" role="alert">
                  <span className="font-semibold">{t('cyber.report.sure')}</span>
                  <button type="button" className="cy-btn danger" disabled={remove.isPending} onClick={() => remove.mutate(r.id)}>
                    {t('cyber.report.delete')}
                  </button>
                  <button type="button" className="cy-btn ghost" onClick={() => setConfirming(undefined)}>
                    {t('home.cancel')}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
