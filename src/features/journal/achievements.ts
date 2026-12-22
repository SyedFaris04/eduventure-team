import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../services/supabase'

export type Category = 'exploration' | 'learning' | 'combat' | 'collection' | 'social' | 'events'
export const CATEGORIES: Category[] = ['exploration', 'learning', 'combat', 'collection', 'social', 'events']

/** Copy of public.achievements, in order (a test checks it matches the migration). The server counts and awards. */
export const ACHIEVEMENTS: { id: string; category: Category; goal: number }[] = [
  { id: 'first_adventure', category: 'exploration', goal: 1 },
  { id: 'chapter_one', category: 'exploration', goal: 1 },
  { id: 'island_explorer', category: 'exploration', goal: 5 },
  { id: 'forest_guardian', category: 'exploration', goal: 1 },
  { id: 'first_answers', category: 'learning', goal: 25 },
  { id: 'bookworm', category: 'learning', goal: 20 },
  { id: 'code_master', category: 'learning', goal: 1 },
  { id: 'math_genius', category: 'learning', goal: 10 },
  { id: 'perfect_scholar', category: 'learning', goal: 10 },
  { id: 'week_streak', category: 'learning', goal: 7 },
  { id: 'monster_hunter', category: 'combat', goal: 10 },
  { id: 'monster_master', category: 'combat', goal: 100 },
  { id: 'boss_slayer', category: 'combat', goal: 1 },
  { id: 'all_bosses', category: 'combat', goal: 5 },
  { id: 'pet_master', category: 'collection', goal: 1 },
  { id: 'collector', category: 'collection', goal: 10 },
  { id: 'island_builder', category: 'collection', goal: 10 },
  { id: 'team_player', category: 'social', goal: 5 },
  { id: 'festival_friend', category: 'events', goal: 1 },
  { id: 'maths_explorer', category: 'learning', goal: 5 },
  { id: 'science_explorer', category: 'learning', goal: 5 },
  { id: 'tech_explorer', category: 'learning', goal: 5 },
  { id: 'language_explorer', category: 'learning', goal: 5 },
  { id: 'treasure_hunter', category: 'exploration', goal: 5 },
]

/** Need lessons, or subjects other than cybersecurity, so they can't be earned in this game (#84). */
export const UNREACHABLE = new Set(['bookworm', 'code_master', 'math_genius', 'maths_explorer', 'science_explorer', 'language_explorer'])

/** What my_achievements returns for each: progress (capped at the goal), when it was earned, and whether just now. */
export type Achievement = { id: string; category: Category; goal: number; progress: number; earned_at: string | null; new: boolean }

export const achievementsKey = (uid: string | undefined) => ['achievements', uid]

/** Loads the player's achievements (the server records any newly earned ones); `onNew` gets those to celebrate. */
export function useAchievements(uid: string | undefined, onNew?: (ids: string[]) => void) {
  return useQuery({
    queryKey: achievementsKey(uid),
    enabled: Boolean(uid),
    queryFn: async () => {
      const { data, error } = await supabase!.rpc('my_achievements')
      if (error) throw error
      const list = (data as Achievement[]).filter((a) => a.earned_at || !UNREACHABLE.has(a.id))
      const fresh = list.filter((a) => a.new).map((a) => a.id)
      if (fresh.length) onNew?.(fresh)
      return list
    },
  })
}
