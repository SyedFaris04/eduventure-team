/** Words that open most lists of leaked passwords, and this game's own name. */
const COMMON = ['password', 'passw0rd', 'katalaluan', 'qwertyuiop', 'qwerty', 'asdfghjkl', 'iloveyou', 'welcome', 'admin', 'administrator', 'letmein', 'football', 'malaysia', 'eduventure', 'fastapper']
const RUNS = ['01234567890123456789', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiopasdfghjklzxcvbnm']

/** True when a guessing program would find it in seconds, however long it is: "Password123!", "1234567890", "aaaaaaaaaaaa". */
export function easyToGuess(password: string): boolean {
  const p = password.toLowerCase()
  const word = p.replace(/^[\d\W_]+|[\d\W_]+$/g, '')
  return new Set(p).size < 5 || COMMON.includes(word) || [p, [...p].reverse().join('')].some((s) => RUNS.some((r) => r.includes(s)))
}

/** 1 = refused, 2 = fine, 3 = strong. Length counts most: a long passphrase beats a short jumble of signs. */
export function passwordStrength(password: string): 1 | 2 | 3 {
  if (password.length < 10 || easyToGuess(password)) return 1
  const kinds = [/\p{Ll}/u, /\p{Lu}/u, /\d/, /[^\p{L}\d]/u].filter((k) => k.test(password)).length
  return password.length >= 16 || (password.length >= 12 && kinds >= 3) ? 3 : 2
}
