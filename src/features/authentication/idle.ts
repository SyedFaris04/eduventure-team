import { supabase } from '../../services/supabase'
import { queryClient } from '../../app/providers'
import { appUrl } from '../../app/base'
import { useSessionStore } from './useSession'

// Session timeout: an account left alone for 30 minutes is signed out, so nobody finds it open on a shared computer.
// The Cyber API enforces the same limit on the server (server/api/src/http/auth.ts). Guests are exempt: a guest who is
// signed out can never get their hero back.

export const IDLE_MS = 30 * 60_000
export const WARN_MS = 60_000
/** Shared by every tab, so playing in one keeps the others signed in. */
const KEY = 'eduventure-team.active'

const read = () => {
  try {
    return Number(localStorage.getItem(KEY)) || 0
  } catch {
    return 0
  }
}
let memory = 0 // for private windows without storage
export function stamp(now = Date.now()) {
  memory = now
  try {
    localStorage.setItem(KEY, String(now))
  } catch {
    // Kept in memory for this tab.
  }
}

/** Milliseconds left before the sign-out. A sign-in counts as activity, so an old stamp can't end a new session. */
export const idleLeft = (now = Date.now(), signedInAt = 0) => Math.max(read(), memory, signedInAt) + IDLE_MS - now

export const isAccount = () => {
  const s = useSessionStore.getState().session
  return Boolean(s && !s.user.is_anonymous)
}

let ending = false
/** Signs this device out and explains why on the login page. Does nothing for guests. */
export async function endExpiredSession(why: 'idle' | 'ended') {
  if (ending || !isAccount()) return
  ending = true
  await supabase?.auth.signOut({ scope: 'local' }).catch(() => undefined)
  queryClient.clear()
  // A full page load, so nothing of the last player is left in memory.
  location.assign(appUrl(`/login?ended=${why}`))
}
