import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../services/supabase'
import type { AnswerPayload, AnswerResult } from '../battle/battleApi'
import type { PublicQuestion } from '../battle/questionSchema'
import type { Pet } from '../pet/petRules'
import type { RankId } from './ranks'

/** Duels, the arena and the weekly leaderboard (decision #78). The server runs every duel; this is what a player sees. */
export type DuelRound = {
  round: number
  ends_in_ms: number
  question: PublicQuestion | null
  my_answer: { correct: boolean } | null
  their_answered: boolean
  won_by: 'me' | 'them' | null
  ended: boolean
  reveal: { answer: AnswerResult['correct_answer']; explanation: string } | null
}
export type DuelState = {
  id: string
  kind: 'friend' | 'arena' | 'practice'
  status: 'invited' | 'waiting' | 'active' | 'done' | 'declined' | 'expired' | 'cancelled'
  me: { lives: number; title: RankId }
  /** `bot`: the training robot of a practice fight. `look`: the player's hero and pet (not sent by an older server). */
  opponent: { public_id: string | null; name: string | null; level?: number | null; lives: number; title: RankId; bot?: boolean; look?: { appearance: Record<string, unknown> | null; pet: Pick<Pet, 'species' | 'stage' | 'form' | 'look'> | null } } | null
  round: DuelRound | null
  next_in_ms: number | null
  starts_in_ms: number | null
  winner: 'me' | 'them' | 'draw' | null
  rating: { before: number; after: number; title: RankId } | null
}
export type DuelInvite = { duel_id: string; public_id: string; name: string | null }
export type MyDuels = { invites: DuelInvite[]; current: { duel_id: string; kind: string; status: string } | null; /** This server has the training robot. */ practice?: boolean }
export type BoardRow = { rank: number; name: string | null; title: RankId; points: number; wins: number; played: number; me: boolean }
export type Leaderboard = {
  week: string
  ends_at: string
  can_play: boolean
  reason: string | null
  rows: BoardRow[]
  me: { points: number; wins: number; played: number; rating: number; title: RankId; rank: number | null }
}

export class DuelError extends Error {}
const ERRORS: [RegExp, string][] = [
  [/already in a duel/, 'busy'],
  [/friend is busy/, 'friendBusy'],
  [/Too many challenges/, 'tooMany'],
  [/duel is over|round is over|challenge has ended/, 'over'],
  [/Already answered/, 'answered'],
  [/cannot (duel|join the arena)/, 'cannot'],
  [/Not friends/, 'notFriends'],
]
export const duelErrorKey = (message: string) => `duels.errors.${ERRORS.find(([re]) => re.test(message))?.[1] ?? 'generic'}`

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase!.rpc(fn, args)
  if (error) throw new DuelError(duelErrorKey(error.message))
  return data as T
}

export const duelKey = (id: string | undefined) => ['duel', id]
export const myDuelsKey = (uid: string | undefined) => ['my-duels', uid]
export const leaderboardKey = (uid: string | undefined) => ['arena-board', uid]

/** One duel, polled about once a second while it is open (each poll also moves it on). */
export const useDuel = (id: string | undefined) =>
  useQuery({
    queryKey: duelKey(id),
    enabled: Boolean(id),
    queryFn: () => call<DuelState>('duel_state', { p_duel: id }),
    refetchInterval: (q) => (q.state.data && ['active', 'invited', 'waiting'].includes(q.state.data.status) ? 800 : false),
  })

/** Challenges waiting for me and my open duel, checked every 5 s on Home, the world and Friends. */
export const useMyDuels = (uid: string | undefined) =>
  useQuery({ queryKey: myDuelsKey(uid), enabled: Boolean(uid), queryFn: () => call<MyDuels>('my_duels'), refetchInterval: 5_000 })

export const useLeaderboard = (uid: string | undefined) =>
  useQuery({ queryKey: leaderboardKey(uid), enabled: Boolean(uid), queryFn: () => call<Leaderboard>('arena_leaderboard'), refetchInterval: 30_000 })

export const challengeFriend = (publicId: string) => call<{ duel_id: string }>('challenge_friend', { p_public_id: publicId })
export const answerInvite = (duel: string, accept: boolean) => call<void>('answer_duel_invite', { p_duel: duel, p_accept: accept })
export const joinArena = () => call<{ duel_id: string; status: 'waiting' | 'active' }>('join_arena')
export const startPractice = () => call<{ duel_id: string }>('start_practice')
export const answerDuel = (duel: string, round: number, answer: AnswerPayload) => call<{ correct: boolean }>('answer_duel', { p_duel: duel, p_round: round, p_answer: answer })
export const cancelDuel = (duel: string) => call<void>('cancel_duel', { p_duel: duel })
