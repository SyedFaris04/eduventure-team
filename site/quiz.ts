// The website's demo battle: three questions stored here (no server, no account). A right answer hits the monster.
export type Choice = number | 'next'
type Text = { en: string; ms: string }
export type Question = { prompt: Text; options: { en: string[]; ms: string[] }; answer: number; why: Text }

export const QUESTIONS: Question[] = [
  {
    prompt: { en: '“Your parcel is on hold. Pay RM1.50 here today.” What should you do?', ms: '“Bungkusan anda ditahan. Bayar RM1.50 di sini hari ini.” Apakah yang patut anda lakukan?' },
    options: { en: ['Pay, it is only RM1.50', 'Check in the courier’s own app', 'Reply and ask', 'Send it to a friend'], ms: ['Bayar, hanya RM1.50', 'Semak dalam aplikasi kurier itu sendiri', 'Balas dan tanya', 'Hantar kepada rakan'] },
    answer: 1,
    why: {
      en: 'The small fee is bait: the real prize is your card number. Check in the official app, never through the link.',
      ms: 'Bayaran kecil itu ialah umpan: sasaran sebenar ialah nombor kad anda. Semak dalam aplikasi rasmi, bukan melalui pautan.',
    },
  },
  {
    prompt: { en: 'Which password is the hardest to guess?', ms: 'Kata laluan manakah yang paling sukar diteka?' },
    options: { en: ['Aiman2011', 'P@ssw0rd', 'lantern-cactus-orbit-velvet', 'qwerty123'], ms: ['Aiman2011', 'P@ssw0rd', 'lantern-cactus-orbit-velvet', 'qwerty123'] },
    answer: 2,
    why: {
      en: 'Four random words are long, and long beats clever. Names, birth years and common swaps like @ for a are tried first.',
      ms: 'Empat perkataan rawak itu panjang, dan panjang lebih kuat daripada bijak. Nama, tahun lahir dan gantian biasa seperti @ untuk a dicuba dahulu.',
    },
  },
  {
    prompt: { en: 'A computer shows a ransom message. What do you do first?', ms: 'Sebuah komputer memaparkan mesej tebusan. Apakah yang anda lakukan dahulu?' },
    options: { en: ['Disconnect it from the network', 'Pay quickly', 'Keep working', 'Delete some files'], ms: ['Putuskannya daripada rangkaian', 'Bayar dengan segera', 'Teruskan kerja', 'Padam beberapa fail'] },
    answer: 0,
    why: {
      en: 'Disconnecting stops the ransomware from reaching other computers and the backup. Then tell someone who can help.',
      ms: 'Memutuskan sambungan menghalang perisian tebusan daripada sampai ke komputer lain dan sandaran. Kemudian beritahu orang yang boleh membantu.',
    },
  },
]

export type QuizState = { index: number; hp: number; last: 'right' | 'wrong' | null; done: boolean }
export const START: QuizState = { index: 0, hp: QUESTIONS.length, last: null, done: false }

export function answer(s: QuizState, choice: Choice): QuizState {
  if (s.done) return s
  if (choice === 'next') {
    if (s.last !== 'right') return s
    const index = s.index + 1
    return index >= QUESTIONS.length ? { ...s, last: null, done: true } : { ...s, index, last: null }
  }
  if (s.last === 'right') return s
  return choice === QUESTIONS[s.index].answer ? { ...s, hp: s.hp - 1, last: 'right' } : { ...s, last: 'wrong' }
}
