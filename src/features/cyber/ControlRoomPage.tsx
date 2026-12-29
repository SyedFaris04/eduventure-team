import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react'
import { useMyRoles } from '../admin/review'
import { useSession } from '../authentication/useSession'
import { cyber, CyberError, cyberConnected, type Report } from './api'
import { CyberFrame, CyberMessage } from './CyberFrame'

// Admins only, and in English like the game's other admin pages. Hiding the page is a courtesy: the Worker checks the
// admin role on every request.

type Item = { id: string; position: number; kind: string; payload: unknown; answerKey: unknown; explanation: string }
type Mission = { id: string; title: string; summary: string; position: number; passPercent: number; active: boolean; items: Item[] }
type Stats = { players: number; attempts: number; playersPassed: number; newReports: number; certificates: number }
type Audit = { id: number; actorId: string; action: string; target: string; createdAt: string }

const SAY: Record<string, string> = { admins_only: 'Admins only.', bad_input: 'That was refused: check every field, and that the answer key fits the item.', id_taken: 'A mission with that id already exists.', slow_down: 'Too many requests. Wait a minute.' }
const say = (e: unknown) => (e instanceof CyberError && SAY[e.code]) || 'Something went wrong. Try again.'
const NEW_ITEM = JSON.stringify({ position: 1, kind: 'pick', payload: { prompt: 'Your question?', options: [{ id: 'o1', text: 'Right' }, { id: 'o2', text: 'Wrong' }], many: false }, answerKey: { picked: ['o1'] }, explanation: 'Why it is right.' }, null, 2)

export function ControlRoomPage() {
  const uid = useSession().session?.user.id
  const roles = useMyRoles(uid)
  const admin = Boolean(roles.data?.includes('admin'))
  const [tab, setTab] = useState<'missions' | 'reports' | 'audit'>('missions')
  const stats = useQuery({ queryKey: ['cyber', 'admin', 'stats'], enabled: admin && cyberConnected, queryFn: () => cyber<Stats>('GET', '/admin/stats') })
  return (
    <CyberFrame
      back="/cyber"
      title={<span className="cy-title">Control room</span>}
      actions={
        admin &&
        (['missions', 'reports', 'audit'] as const).map((id) => (
          <button key={id} type="button" aria-pressed={tab === id} className="cy-chip min-h-11 px-4 font-display font-semibold capitalize" onClick={() => setTab(id)}>
            {id}
          </button>
        ))
      }
    >
      {!cyberConnected ? (
        <CyberMessage>The Cyber API isn't connected.</CyberMessage>
      ) : !admin ? (
        <CyberMessage>{uid && roles.isPending ? 'Loading…' : 'Admins only.'}</CyberMessage>
      ) : (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-2 gap-2 md:grid-cols-5 short:grid-cols-5">
            {([['Players', stats.data?.players], ['Missions played', stats.data?.attempts], ['Players who passed one', stats.data?.playersPassed], ['New reports', stats.data?.newReports], ['Certificates', stats.data?.certificates]] as const).map(([k, v]) => (
              <div key={k} className="cy-panel p-3 text-center">
                <dt className="text-xs font-bold text-[var(--cy-dim)]">{k}</dt>
                <dd className="font-display text-2xl font-bold">{v ?? '–'}</dd>
              </div>
            ))}
          </dl>
          {tab === 'missions' ? <Missions /> : tab === 'reports' ? <Reports /> : <AuditLog />}
        </div>
      )}
    </CyberFrame>
  )
}

/** One change to the server; every admin list is read again after it. */
function useAdminChange(done?: () => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { method: string; path: string; json?: unknown }) => cyber<unknown>(v.method, `/admin${v.path}`, v.json),
    onSuccess: () => {
      done?.()
      void client.invalidateQueries({ queryKey: ['cyber'] })
    },
  })
}
const Problem = ({ error }: { error: unknown }) => (error ? <p role="alert" className="cy-chip wrong px-3 py-2 font-semibold">{say(error)}</p> : null)

function Missions() {
  const list = useQuery({ queryKey: ['cyber', 'admin', 'missions'], queryFn: () => cyber<Mission[]>('GET', '/admin/missions') })
  const [id, setId] = useState('')
  const add = useAdminChange(() => setId(''))
  return (
    <div className="flex flex-col gap-3">
      <Problem error={list.error ?? add.error} />
      {list.data?.map((m) => <MissionEditor key={m.id} mission={m} />)}
      <form
        className="cy-panel flex flex-wrap items-end gap-2 p-4"
        onSubmit={(e) => {
          e.preventDefault()
          add.mutate({ method: 'POST', path: '/missions', json: { id, title: id, summary: 'Describe this mission.', position: (list.data?.length ?? 0) + 1, passPercent: 70, active: false } })
        }}
      >
        <label className="flex flex-1 flex-col gap-1 font-semibold">
          New mission id (a–z, 0–9 and -)
          <input className="cy-input" required pattern="[a-z0-9\-]{1,40}" value={id} onChange={(e) => setId(e.target.value)} />
        </label>
        <button type="submit" className="cy-btn" disabled={add.isPending}>
          <Plus size={18} aria-hidden /> Add mission
        </button>
      </form>
    </div>
  )
}

function MissionEditor({ mission }: { mission: Mission }) {
  const { id, items, ...rest } = mission
  const [m, setM] = useState({ title: rest.title, summary: rest.summary, position: rest.position, passPercent: rest.passPercent, active: rest.active })
  const [sure, setSure] = useState(false)
  const change = useAdminChange()
  return (
    <details className="cy-panel p-4">
      <summary className="cursor-pointer font-display text-lg font-semibold">
        {mission.title} <span className="text-sm text-[var(--cy-dim)]">· {items.length} {items.length === 1 ? 'item' : 'items'} · {mission.active ? 'live' : 'hidden'}</span>
      </summary>
      <div className="mt-3 flex flex-col gap-3">
        <div className="grid gap-2 md:grid-cols-[2fr_3fr_6rem_6rem]">
          <label className="text-sm font-semibold">Title<input className="cy-input" maxLength={80} value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} /></label>
          <label className="text-sm font-semibold">Summary<input className="cy-input" maxLength={300} value={m.summary} onChange={(e) => setM({ ...m, summary: e.target.value })} /></label>
          <label className="text-sm font-semibold">Order<input className="cy-input" type="number" min={1} max={99} value={m.position} onChange={(e) => setM({ ...m, position: Number(e.target.value) })} /></label>
          <label className="text-sm font-semibold">Pass %<input className="cy-input" type="number" min={10} max={100} value={m.passPercent} onChange={(e) => setM({ ...m, passPercent: Number(e.target.value) })} /></label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="cy-btn" disabled={change.isPending} onClick={() => change.mutate({ method: 'PUT', path: `/missions/${id}`, json: m })}><Save size={18} aria-hidden /> Save</button>
          <button type="button" className="cy-btn ghost" disabled={change.isPending} onClick={() => { const next = { ...m, active: !m.active }; setM(next); change.mutate({ method: 'PUT', path: `/missions/${id}`, json: next }) }}>
            {m.active ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />} {m.active ? 'Hide from players' : 'Show to players'}
          </button>
          {sure ? (
            <button type="button" className="cy-btn danger" disabled={change.isPending} onClick={() => change.mutate({ method: 'DELETE', path: `/missions/${id}` })}>Delete it, with every player's results</button>
          ) : (
            <button type="button" className="cy-btn ghost" onClick={() => setSure(true)}><Trash2 size={18} aria-hidden /> Delete</button>
          )}
        </div>
        <Problem error={change.error} />
        {items.map((i) => (i.kind === 'pick' ? <QuestionEditor key={i.id} missionId={id} item={i} next={i.position} /> : <ItemEditor key={i.id} missionId={id} item={i} />))}
        <QuestionEditor missionId={id} next={items.length + 1} />
        <ItemEditor missionId={id} />
      </div>
    </details>
  )
}

type Option = { id: string; text: string }
type Question = { prompt: string; options: Option[]; many: boolean }
const blank = (): Option => ({ id: crypto.randomUUID(), text: '' })
const emptyQuestion = (position: number) => ({ position, prompt: '', options: [blank(), blank(), blank()], right: [] as string[], many: false, explanation: '' })

/** A multiple-choice question as an ordinary form. The other kinds of play have maps and clues in them, so they stay as JSON below. */
function QuestionEditor({ missionId, item, next }: { missionId: string; item?: Item; next: number }) {
  const from = item?.payload as Question | undefined
  const [q, setQ] = useState(() => (item && from ? { position: item.position, ...from, right: (item.answerKey as { picked: string[] }).picked, explanation: item.explanation } : emptyQuestion(next)))
  const change = useAdminChange(() => !item && setQ(emptyQuestion(q.position + 1)))
  const setOption = (id: string, text: string) => setQ({ ...q, options: q.options.map((o) => (o.id === id ? { ...o, text } : o)) })
  const json = { position: q.position, kind: 'pick', payload: { prompt: q.prompt, options: q.options, many: q.many || q.right.length > 1 }, answerKey: { picked: q.right }, explanation: q.explanation }
  return (
    <details className="cy-chip p-3">
      <summary className="cursor-pointer font-semibold">{item ? `${item.position}. question: ${from?.prompt.slice(0, 60)}` : 'Add a question'}</summary>
      <form
        className="mt-2 flex flex-col gap-2 text-sm font-semibold"
        onSubmit={(e) => {
          e.preventDefault()
          change.mutate(item ? { method: 'PUT', path: `/items/${item.id}`, json } : { method: 'POST', path: `/missions/${missionId}/items`, json })
        }}
      >
        <div className="grid gap-2 md:grid-cols-[1fr_6rem]">
          <label>Question<input className="cy-input" required maxLength={600} value={q.prompt} onChange={(e) => setQ({ ...q, prompt: e.target.value })} /></label>
          <label>Order<input className="cy-input" type="number" required min={1} max={99} value={q.position} onChange={(e) => setQ({ ...q, position: Number(e.target.value) })} /></label>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend>Answers. Tick every right one.</legend>
          {q.options.map((o, i) => (
            <div key={o.id} className="flex items-center gap-2">
              <input type="checkbox" className="size-5 shrink-0" aria-label={`Answer ${i + 1} is right`} checked={q.right.includes(o.id)} onChange={(e) => setQ({ ...q, right: e.target.checked ? [...q.right, o.id] : q.right.filter((x) => x !== o.id) })} />
              <input className="cy-input" required maxLength={400} aria-label={`Answer ${i + 1}`} value={o.text} onChange={(e) => setOption(o.id, e.target.value)} />
              {q.options.length > 2 && (
                <button type="button" className="cy-btn ghost px-3!" aria-label={`Remove answer ${i + 1}`} onClick={() => setQ({ ...q, options: q.options.filter((x) => x.id !== o.id), right: q.right.filter((x) => x !== o.id) })}><Trash2 size={18} aria-hidden /></button>
              )}
            </div>
          ))}
        </fieldset>
        <label>Why it is right<textarea className="cy-input" required maxLength={800} value={q.explanation} onChange={(e) => setQ({ ...q, explanation: e.target.value })} /></label>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="cy-btn" disabled={change.isPending || !q.right.length}><Save size={18} aria-hidden /> {item ? 'Save question' : 'Add question'}</button>
          {q.options.length < 16 && <button type="button" className="cy-btn ghost" onClick={() => setQ({ ...q, options: [...q.options, blank()] })}><Plus size={18} aria-hidden /> Another answer</button>}
          {item && <button type="button" className="cy-btn danger" disabled={change.isPending} onClick={() => change.mutate({ method: 'DELETE', path: `/items/${item.id}` })}><Trash2 size={18} aria-hidden /> Delete question</button>}
        </div>
      </form>
      <Problem error={change.error} />
    </details>
  )
}

function ItemEditor({ missionId, item }: { missionId: string; item?: Item }) {
  const start = item ? JSON.stringify({ position: item.position, kind: item.kind, payload: item.payload, answerKey: item.answerKey, explanation: item.explanation }, null, 2) : NEW_ITEM
  const [text, setText] = useState(start)
  const [broken, setBroken] = useState(false)
  const change = useAdminChange()
  const save = () => {
    let json: unknown
    try {
      json = JSON.parse(text)
    } catch {
      return setBroken(true)
    }
    setBroken(false)
    change.mutate(item ? { method: 'PUT', path: `/items/${item.id}`, json } : { method: 'POST', path: `/missions/${missionId}/items`, json })
  }
  return (
    <details className="cy-chip p-3">
      <summary className="cursor-pointer font-semibold">{item ? `${item.position}. ${item.kind}` : 'Add another kind of item (JSON)'}</summary>
      <textarea aria-label="Item as JSON" className="cy-input mt-2 min-h-56 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      <div className="mt-2 flex gap-2">
        <button type="button" className="cy-btn" disabled={change.isPending} onClick={save}><Save size={18} aria-hidden /> {item ? 'Save item' : 'Add item'}</button>
        {item && <button type="button" className="cy-btn danger" disabled={change.isPending} onClick={() => change.mutate({ method: 'DELETE', path: `/items/${item.id}` })}><Trash2 size={18} aria-hidden /> Delete item</button>}
      </div>
      {broken && <p role="alert" className="mt-2 font-semibold text-[var(--cy-red)]">That isn't valid JSON.</p>}
      <Problem error={change.error} />
    </details>
  )
}

function Reports() {
  const list = useQuery({ queryKey: ['cyber', 'admin', 'reports'], queryFn: () => cyber<Report[]>('GET', '/admin/reports') })
  const change = useAdminChange()
  return (
    <div className="flex flex-col gap-2">
      <Problem error={list.error ?? change.error} />
      {list.data?.length === 0 && <p>No reports yet.</p>}
      {list.data?.length === 20 && <p>20 are shown, open ones first. Close a report to bring up the next.</p>}
      {list.data?.map((r) => (
        <article key={r.id} className="cy-panel p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex-1 font-bold break-words">{r.body?.title ?? 'Sealed with an old key'}</h2>
            <select aria-label="Status" className="cy-input w-auto!" value={r.status} onChange={(e) => change.mutate({ method: 'PATCH', path: `/reports/${r.id}`, json: { status: e.target.value } })}>
              {['new', 'reviewing', 'closed'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <p className="text-sm text-[var(--cy-dim)]">{r.category} · {new Date(r.createdAt).toLocaleString()}</p>
          <p className="mt-1 break-words whitespace-pre-wrap">{r.body?.details}</p>
        </article>
      ))}
    </div>
  )
}

function AuditLog() {
  const list = useQuery({ queryKey: ['cyber', 'admin', 'audit'], queryFn: () => cyber<Audit[]>('GET', '/admin/audit') })
  return (
    <div className="cy-panel overflow-x-auto p-4">
      <Problem error={list.error} />
      <table className="w-full text-start text-sm">
        <thead>
          <tr className="text-[var(--cy-dim)]">{['When', 'Who', 'What', 'On'].map((h) => <th key={h} className="p-2 text-start">{h}</th>)}</tr>
        </thead>
        <tbody>
          {list.data?.map((l) => (
            <tr key={l.id} className="border-t border-white/10">
              <td className="p-2 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
              <td className="p-2 font-mono">{l.actorId.slice(0, 8)}</td>
              <td className="p-2 font-semibold">{l.action}</td>
              <td className="p-2">{l.target}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
