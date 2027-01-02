import { useQuery } from '@tanstack/react-query'
import type { Marked, PublicItem } from '../../../server/api/src/game/types'
import { seal, type PublicKeyInfo } from '../../../server/api/src/game/sealing'
import { supabase } from '../../services/supabase'
import { endExpiredSession } from '../authentication/idle'

const BASE = (import.meta.env.VITE_CYBER_API_URL as string | undefined)?.replace(/\/$/, '')

/** False until the team's Worker address is set (server/api/README.md): Cyber HQ then says it isn't connected. */
export const cyberConnected = Boolean(BASE)

/** `code` is one of the server's short error codes, or `offline`. */
export class CyberError extends Error {
  constructor(readonly code: string) {
    super(code)
  }
}

export async function cyber<T>(method: string, path: string, json?: unknown, open = false): Promise<T> {
  if (!BASE) throw new CyberError('offline')
  const token = open ? undefined : (await supabase?.auth.getSession())?.data.session?.access_token
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(json !== undefined && { 'Content-Type': 'application/json' }) },
    body: json === undefined ? undefined : JSON.stringify(json),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => {
    throw new CyberError('offline')
  })
  if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T
  const code = ((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? 'server'
  // The server has closed this sign-in (idle, or signed out from another device): sign out here too.
  if (code === 'session_idle' || code === 'session_ended') await endExpiredSession(code === 'session_idle' ? 'idle' : 'ended')
  throw new CyberError(code)
}

export type MissionSummary = { id: string; title: string; summary: string; passPercent: number; items: number; best: number | null; passed: boolean }
export type Attempt = { attemptId: string; title: string; passPercent: number; done: { itemId: string; points: number }[]; items: PublicItem[] }
export type AnswerResult = Marked & { end: { percent: number; passed: boolean } | null }
export type Certificate = { code: string; payload: string; signature: string; keyId: string; revoked: boolean }
export type CertificateBody = { v: 1; code: string; name: string; award: string; issuedAt: string; missions: { title: string; percent: number }[] }
export const CATEGORIES = ['phishing', 'scam', 'bullying', 'malware', 'account', 'other'] as const
export type Category = (typeof CATEGORIES)[number]
export type ReportWords = { title: string; details: string }
export type Report = { id: string; category: Category; status: 'new' | 'reviewing' | 'closed'; createdAt: string; updatedAt: string; body: ReportWords | null }
export type DeviceSession = { id: string; device: string; createdAt: string; lastSeenAt: string; current: boolean }

export const useMissions = (uid?: string) => useQuery({ queryKey: ['cyber', 'missions', uid], enabled: cyberConnected && Boolean(uid), queryFn: () => cyber<MissionSummary[]>('GET', '/missions') })
export const useMyCertificate = (uid?: string) => useQuery({ queryKey: ['cyber', 'certificate', uid], enabled: cyberConnected && Boolean(uid), queryFn: () => cyber<Certificate | null>('GET', '/certificates/mine') })
export const useKeys = () => useQuery({ queryKey: ['cyber', 'keys'], enabled: cyberConnected, staleTime: Infinity, queryFn: () => cyber<{ sign: PublicKeyInfo; box: PublicKeyInfo }>('GET', '/keys', undefined, true) })

/** Encrypts words in the browser with the server's public RSA key: they never leave this device unsealed. */
export async function sealWords(uid: string, words: unknown) {
  const { box } = await cyber<{ box: PublicKeyInfo }>('GET', '/keys', undefined, true)
  return seal(box, words, uid)
}

export async function sendReport(uid: string, category: Category, words: ReportWords, id?: string) {
  const sealed = await sealWords(uid, words)
  const report = await cyber<Report>(id ? 'PUT' : 'POST', id ? `/reports/${id}` : '/reports', { category, sealed })
  return { report, sealed }
}
