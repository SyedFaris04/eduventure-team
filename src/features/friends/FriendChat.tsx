import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Flag, Send } from 'lucide-react'
import { Button, Modal } from '../../components/ui'
import { useSession } from '../authentication/useSession'
import { chatKey, friendsKey, FriendsError, PHRASES, phraseKey, reportMessage, sendMessage, useFriendChat, type ChatMessage, type Friend } from './friendsApi'

/**
 * Chat with one friend (decision #77): typed, filtered text when both are 13 or over, ready-made phrases otherwise,
 * nothing when a parent or a rule has turned chat off. Their messages can be reported.
 */
export function FriendChat({ friend, onClose }: { friend: Friend; onClose: () => void }) {
  const { t } = useTranslation()
  const uid = useSession().session?.user.id
  const queryClient = useQueryClient()
  const chat = useFriendChat(uid, friend.public_id)
  const messages = chat.data ?? []
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  const [reporting, setReporting] = useState<ChatMessage | null>(null)
  const end = useRef<HTMLLIElement>(null)
  const name = friend.name ?? t('friends.someone')

  // Braces matter: newer browsers return a promise from scrollIntoView, and an effect must return nothing or a cleanup.
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: 'end' })
  }, [messages.length])

  async function run(work: () => Promise<unknown>, ok?: string) {
    setBusy(true)
    setNote(null)
    try {
      await work()
      if (ok) setNote({ ok: true, text: ok })
    } catch (e) {
      setNote({ ok: false, text: t(e instanceof FriendsError ? e.message : 'friends.errors.generic') })
    } finally {
      setBusy(false)
      void queryClient.invalidateQueries({ queryKey: chatKey(uid, friend.public_id) })
      void queryClient.invalidateQueries({ queryKey: friendsKey(uid) })
    }
  }
  const send = (m: { phrase?: string; body?: string }) =>
    run(async () => {
      const sent = await sendMessage(friend.public_id, m)
      queryClient.setQueryData(chatKey(uid, friend.public_id), (old: ChatMessage[] | undefined) => [...(old ?? []), sent])
      if (m.body) setText('')
    })

  return (
    <Modal open onClose={onClose} title={t('friends.chatWith', { name })}>
      <div className="flex min-h-0 flex-col gap-2 p-3">
        <ul aria-live="polite" aria-label={t('friends.chatWith', { name })} className="flex max-h-[40dvh] min-h-24 flex-col gap-1.5 overflow-y-auto rounded-2xl border-2 border-wood/30 bg-white/60 p-2 short:max-h-[30dvh]">
          {messages.length === 0 && (
            <li role={chat.isError ? 'alert' : undefined} className="m-auto text-sm text-wood-dark">{t(chat.isError ? 'friends.errors.generic' : 'friends.chatEmpty')}</li>
          )}
          {messages.map((m) => (
            <li key={`${m.old}${m.id}`} className={`flex max-w-[85%] items-end gap-1 ${m.mine ? 'self-end' : 'self-start'}`}>
              <span className={`rounded-2xl px-3 py-1 text-sm font-semibold ${m.mine ? 'bg-grass/30' : 'bg-cream'} border-2 border-wood/30`}>
                {m.phrase ? t(phraseKey(m.phrase)) : m.body}
              </span>
              {!m.mine && (
                <button type="button" aria-label={t('friends.report')} title={t('friends.report')} onClick={() => setReporting(m)} className="rounded p-1 text-wood-dark hover:bg-wood/10">
                  <Flag size={14} aria-hidden />
                </button>
              )}
            </li>
          ))}
          <li ref={end} aria-hidden />
        </ul>

        {reporting !== null && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-danger/50 bg-danger/5 p-2 text-sm">
            <span className="flex-1 font-semibold">{t('friends.reportConfirm')}</span>
            <Button variant="secondary" onClick={() => setReporting(null)}>{t('friends.cancel')}</Button>
            <Button onClick={() => { const m = reporting; setReporting(null); void run(() => reportMessage(m), t('friends.reported')) }}>{t('friends.reportYes')}</Button>
          </div>
        )}
        {note && (
          <p role={note.ok ? 'status' : 'alert'} className={`rounded-xl border-2 p-2 text-sm font-semibold ${note.ok ? 'border-grass-dark bg-grass/20' : 'border-danger bg-danger/10'}`}>
            {note.text}
          </p>
        )}

        {friend.chat === 'none' ? (
          <p className="text-sm font-semibold text-wood-dark">{t('friends.chatNone')}</p>
        ) : (
          <>
            {friend.chat === 'typed' && (
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (text.trim()) void send({ body: text.trim() })
                }}
              >
                <input aria-label={t('friends.typeHere')} placeholder={t('friends.typeHere')} value={text} maxLength={200} onChange={(e) => setText(e.target.value)} className="min-h-11 min-w-0 flex-1 rounded-xl border-2 border-wood/40 bg-white px-3" />
                <Button type="submit" disabled={busy || !text.trim()} aria-label={t('friends.send')}>
                  <Send size={16} aria-hidden />
                </Button>
              </form>
            )}
            {friend.chat === 'phrases' && <p className="text-xs font-semibold text-wood-dark/80">{t('friends.phrasesOnly')}</p>}
            <div role="group" aria-label={t('friends.phrases')} className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto short:max-h-20">
              {PHRASES.map((p) => (
                <button key={p} type="button" disabled={busy} onClick={() => void send({ phrase: p })} className="rounded-full border-2 border-wood/40 bg-cream px-2.5 py-0.5 text-xs font-semibold hover:bg-gold/40 disabled:opacity-50">
                  {t(phraseKey(p))}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
