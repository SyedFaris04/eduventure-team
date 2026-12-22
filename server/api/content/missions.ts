import type { ItemKey, ItemKind, ItemPayload } from '../src/game/types'

// The four Cyber Defender missions. Every company, person and address is invented (.example never resolves).
// After an edit: npm run gen:seed, then load seed.sql (README.md). The tests check and solve every item.

type Item = { id: string; kind: ItemKind; payload: ItemPayload; answerKey: ItemKey; explanation: string }
type Mission = { id: string; title: string; summary: string; passPercent: number; items: Item[] }

const parts = (...texts: string[]) => texts.map((text, i) => ({ id: `p${i + 1}`, text }))
const opts = (...texts: string[]) => texts.map((text, i) => ({ id: `o${i + 1}`, text }))

export const MISSIONS: Mission[] = [
  {
    id: 'phishing',
    title: 'Phishing Inbox',
    summary: 'Six emails are waiting. Flag what looks wrong, then decide: report it, or trust it.',
    passPercent: 70,
    items: [
      {
        id: 'phishing-1',
        kind: 'email',
        payload: {
          from: { name: 'Bank Harimau Security', address: 'alert@bankharimau.account-check.example' },
          subject: 'Your account will be closed in 2 hours!',
          parts: parts('Dear customer,', 'We noticed a login to your account. If you do not act within 2 hours your account will be closed for ever.', 'Confirm your card number and PIN here: http://bankharimau.account-check.example/verify', 'Bank Harimau Security Team'),
        },
        answerKey: { phish: true, clues: ['from', 'p2', 'p3'] },
        explanation: 'The sender’s real domain is account-check.example, not the bank’s. It rushes you with a deadline, and no bank ever asks for your PIN. Open the bank’s own app or call the number on your card instead.',
      },
      {
        id: 'phishing-2',
        kind: 'email',
        payload: {
          from: { name: 'School Library', address: 'library@smktamanilmu.example' },
          subject: 'Your book is due on Friday',
          parts: parts('Hi Aina,', '“The Rainforest at Night” is due back this Friday.', 'You can return it at the counter, or renew it the usual way in the library app.', 'Thank you, Puan Salmah, School Library'),
        },
        answerKey: { phish: false, clues: [] },
        explanation: 'This one is fine. The address belongs to the school, it knows your name and your book, nothing is rushed, and it asks for no password, money or click.',
      },
      {
        id: 'phishing-3',
        kind: 'email',
        payload: {
          from: { name: 'PosKilat Delivery', address: 'no-reply@poskilat-parcels.example' },
          subject: 'Parcel on hold: pay RM1.50',
          parts: parts('Hello,', 'Your parcel could not be delivered because of an unpaid customs fee of RM1.50.', 'Pay with your bank card today: http://poskilat-parcels.example/pay', 'Tracking number: not available'),
        },
        answerKey: { phish: true, clues: ['p2', 'p3', 'p4'] },
        explanation: 'A tiny fee is the bait; your card details are the prize. A real courier gives you a tracking number, which you can check in its own app. Were you even expecting a parcel?',
      },
      {
        id: 'phishing-4',
        kind: 'email',
        payload: {
          from: { name: 'Headmaster', address: 'headmaster.office@freemail.example' },
          subject: 'Quick favour',
          parts: parts('Are you free right now? I am in a meeting and cannot talk.', 'Please buy five RM100 game gift cards and send me photos of the codes.', 'Keep this between us, I want it to be a surprise for the teachers.', 'I will pay you back tomorrow.'),
        },
        answerKey: { phish: true, clues: ['from', 'p1', 'p2', 'p3'] },
        explanation: 'This is impersonation: a boss or teacher’s name on a free email address. “I can’t talk”, gift card codes and a request for secrecy are the classic signs. Check by calling the person on a number you already have.',
      },
      {
        id: 'phishing-5',
        kind: 'email',
        payload: {
          from: { name: 'EduCloud', address: 'security@educloud.example' },
          subject: 'New sign-in to your account',
          parts: parts('Hi Wei Jie,', 'Your account was signed in to on a Windows laptop today at 4:12 pm.', 'If this was you, there is nothing to do.', 'If not, open the EduCloud app and go to Settings, then Security. We never ask for your password by email.'),
        },
        answerKey: { phish: false, clues: [] },
        explanation: 'Real security alerts look like this: the company’s own domain, no link to click, no password asked for, and directions to the app you already use.',
      },
      {
        id: 'phishing-6',
        kind: 'email',
        payload: {
          from: { name: 'Free Skins Club', address: 'winner@free-skins-club.example' },
          subject: 'You WON 10,000 gems!!!',
          parts: parts('CONGRATULATION player!!!', 'You are our lucky winner of 10,000 gems.', 'Download the attached file gems_claim.pdf.exe and run it to claim.', 'Turn off your antivirus first, it can block the prize.'),
        },
        answerKey: { phish: true, clues: ['p2', 'p3', 'p4'] },
        explanation: 'You can’t win a contest you never entered. “.pdf.exe” is a program dressed up as a document, and anyone asking you to turn off your antivirus wants something bad to get past it.',
      },
    ],
  },
  {
    id: 'login',
    title: 'Fortress Login',
    summary: 'Forge passwords nobody can guess, then add a second lock to the gate.',
    passPercent: 70,
    items: [
      {
        id: 'login-1',
        kind: 'password',
        payload: {
          prompt: 'Build a passphrase for Aiman. Use at least four blocks, and nothing a stranger could find out about him.',
          persona: { name: 'Aiman', facts: ['Born in 2011', 'Has a cat named Comel', 'Supports the Harimau team', 'Lives in Melaka'] },
          tiles: opts('Aiman', 'Comel', '2011', 'Harimau', 'Melaka', 'Lantern', 'Cactus', 'Orbit', 'Velvet', 'Trumpet', '12345'),
        },
        answerKey: { weak: ['o1', 'o2', 'o3', 'o4', 'o5', 'o11'], min: 4 },
        explanation: 'Four or more random words are long, easy to remember and very slow to guess. Names, pets, birthdays, teams and towns are on social media, and attackers try them first, together with 12345.',
      },
      {
        id: 'login-2',
        kind: 'password',
        payload: {
          prompt: 'Now one for Priya’s email. It is the key to every other account, so use at least five blocks.',
          persona: { name: 'Priya', facts: ['Plays badminton', 'Birthday on 14 March', 'Best friend is called Mei', 'Phone number ends in 7788'] },
          tiles: opts('Priya', 'Badminton', '1403', 'Mei', '7788', 'password', 'Glacier', 'Noodle', 'Quartz', 'Bicycle', 'Thunder', 'Maple'),
        },
        answerKey: { weak: ['o1', 'o2', 'o3', 'o4', 'o5', 'o6'], min: 5 },
        explanation: 'Whoever owns your email can reset the password of everything else. Give it your strongest passphrase and never use that one anywhere else.',
      },
      {
        id: 'login-3',
        kind: 'pick',
        payload: {
          prompt: 'A game site was hacked and its passwords leaked. You used the password there in the places below. Which ones must you change now? Choose all that apply.',
          options: opts('The game site itself', 'Your email, which had the same password', 'Your school account, which had the same password with a 1 on the end', 'Your bank app, which has its own long password'),
          many: true,
        },
        answerKey: { picked: ['o1', 'o2', 'o3'] },
        explanation: 'Attackers try a leaked password on hundreds of other sites, with small changes such as a 1 on the end. This is called credential stuffing. The account with its own password is safe, which is why a password manager helps so much.',
      },
      {
        id: 'login-4',
        kind: 'order',
        payload: { prompt: 'Put these second steps in order, from strongest to weakest.', steps: opts('A code sent by SMS', 'No second step at all', 'A passkey or security key', 'A code from an authenticator app') },
        answerKey: { order: ['o3', 'o4', 'o1', 'o2'] },
        explanation: 'A passkey only works on the real site, so it can’t be phished. App codes are strong, though a fake page can still ask for one. SMS codes can be stolen by taking over your phone number, but they are still far better than nothing.',
      },
      {
        id: 'login-5',
        kind: 'pick',
        payload: {
          prompt: 'It is midnight. Your phone keeps asking “Approve sign-in?” and you are not signing in. What do you do?',
          options: opts('Approve it, so that it stops', 'Deny it, then change your password', 'Ignore it and go to sleep', 'Turn off the second step, because it is annoying'),
          many: false,
        },
        answerKey: { picked: ['o2'] },
        explanation: 'Those requests mean that someone already has your password and hopes you will tap Approve out of tiredness. This is called an MFA fatigue attack. Deny it and change the password.',
      },
    ],
  },
  {
    id: 'rsa',
    title: 'The RSA Vault',
    summary: 'Make your own pair of keys with real RSA maths. Lock a message with one, open it with the other.',
    passPercent: 70,
    items: [
      {
        id: 'rsa-1',
        kind: 'rsa',
        payload: { prompt: 'Your two secret primes are p = 5 and q = 11. Multiply them to make n, the number everybody may see. What is n?', step: 'n', p: 5, q: 11, options: [16, 40, 55, 511] },
        answerKey: {},
        explanation: 'n = p × q = 5 × 11 = 55. Multiplying is easy. Splitting n back into its primes is hard once they have hundreds of digits, and that is what protects RSA.',
      },
      {
        id: 'rsa-2',
        kind: 'rsa',
        payload: { prompt: 'Next comes φ(n), which must stay secret: (p − 1) × (q − 1). What is it?', step: 'phi', p: 5, q: 11, options: [40, 44, 54, 55] },
        answerKey: {},
        explanation: 'φ(n) = 4 × 10 = 40. You can only work it out if you know the primes, so an attacker who sees n is stuck.',
      },
      {
        id: 'rsa-3',
        kind: 'rsa',
        payload: { prompt: 'Choose the public number e. It must share no factor with φ(n) = 40, except 1. Which one works?', step: 'e', p: 5, q: 11, options: [2, 3, 5, 8] },
        answerKey: {},
        explanation: '3 and 40 share no factor. The others all divide into 40, so a locked message could never be unlocked. Your public key is now (n = 55, e = 3): give it to anyone.',
      },
      {
        id: 'rsa-4',
        kind: 'rsa',
        payload: { prompt: 'Find the private number d. It is the one where e × d leaves a remainder of 1 when you divide by 40, with e = 3.', step: 'd', p: 5, q: 11, e: 3, options: [13, 17, 27, 37] },
        answerKey: {},
        explanation: '3 × 27 = 81, and 81 = 2 × 40 + 1. So d = 27 undoes e = 3. This is your private key: never share it.',
      },
      {
        id: 'rsa-5',
        kind: 'rsa',
        payload: { prompt: 'Lock the message 9 with the public key: work out 9 to the power 3, then take the remainder after dividing by 55.', step: 'encrypt', p: 5, q: 11, e: 3, message: 9, options: [9, 14, 27, 39] },
        answerKey: {},
        explanation: '9³ = 729, and 729 leaves 14 after dividing by 55. Anybody with your public key can lock a message, but it takes the private key to open it.',
      },
      {
        id: 'rsa-6',
        kind: 'rsa',
        payload: { prompt: 'The vault shows the locked number 52. Open it with the private key: 52 to the power 27, remainder after dividing by 55. Let the key machine do the work.', step: 'decrypt', p: 5, q: 11, e: 3, cipher: 52, options: [7, 13, 25, 52] },
        answerKey: {},
        explanation: '52²⁷ leaves 13, the 13th letter: M. The real thing works the same way with numbers over 900 digits long. Your certificate from this game is signed by a real 3072-bit RSA key.',
      },
    ],
  },
  {
    id: 'incident',
    title: 'Ransomware Outbreak',
    summary: 'Ransomware is spreading from machine to machine. Unplug the right ones, save the backup, and recover.',
    passPercent: 70,
    items: [
      {
        id: 'incident-1',
        kind: 'network',
        payload: {
          prompt: 'The front desk is infected. Each time you unplug a machine, the ransomware crosses every live cable. Keep the backup server clean.',
          nodes: [
            { id: 'desk', label: 'Front desk', x: 10, y: 50 },
            { id: 'office', label: 'Office PC', x: 34, y: 22 },
            { id: 'lab', label: 'Lab PC', x: 34, y: 78 },
            { id: 'files', label: 'File server', x: 60, y: 50 },
            { id: 'printer', label: 'Printer', x: 60, y: 14 },
            { id: 'backup', label: 'Backup', x: 88, y: 50, critical: true },
          ],
          links: [['desk', 'office'], ['desk', 'lab'], ['office', 'files'], ['lab', 'files'], ['office', 'printer'], ['files', 'backup']],
          infected: ['desk'],
        },
        answerKey: { clean: 5 },
        explanation: 'Unplug the infected machine first: it cuts every path at once. Pulling the network cable stops the spread, while leaving the power on keeps the evidence in memory.',
      },
      {
        id: 'incident-2',
        kind: 'network',
        payload: {
          prompt: 'This time two machines are infected, and you can only unplug one per turn. Keep the records and the backup clean.',
          nodes: [
            { id: 'gate', label: 'Gate PC', x: 8, y: 24 },
            { id: 'canteen', label: 'Canteen PC', x: 8, y: 78 },
            { id: 'staff', label: 'Staff room', x: 32, y: 20 },
            { id: 'library', label: 'Library', x: 32, y: 52 },
            { id: 'store', label: 'Store PC', x: 32, y: 86 },
            { id: 'switch', label: 'Main switch', x: 58, y: 36 },
            { id: 'records', label: 'Records', x: 88, y: 18, critical: true },
            { id: 'backup', label: 'Backup', x: 88, y: 60, critical: true },
          ],
          links: [['gate', 'staff'], ['gate', 'library'], ['canteen', 'store'], ['staff', 'switch'], ['library', 'switch'], ['switch', 'records'], ['switch', 'backup']],
          infected: ['gate', 'canteen'],
        },
        answerKey: { clean: 5 },
        explanation: 'You can’t save everything, so decide what matters most. Cut off the infection that leads to your records and backup first, then deal with the one in the corner.',
      },
      {
        id: 'incident-3',
        kind: 'order',
        payload: { prompt: 'The spread has stopped. Put the recovery steps in the right order.', steps: opts('Restore clean files from the backup', 'Tell your security team what happened', 'Write down lessons and fix the gap', 'Wipe the infected machines and reset passwords') },
        answerKey: { order: ['o2', 'o4', 'o1', 'o3'] },
        explanation: 'Report, clean up, restore, learn. Restoring files onto a machine that still has the ransomware only gives it more to lock.',
      },
      {
        id: 'incident-4',
        kind: 'pick',
        payload: {
          prompt: 'The screen says: “Pay RM5,000 and get your files back.” What is the best answer?',
          options: opts('Pay quickly, before the price goes up', 'Don’t pay. Report it, and restore from the backup', 'Pay half and bargain', 'Delete the message and carry on working'),
          many: false,
        },
        answerKey: { picked: ['o2'] },
        explanation: 'Paying doesn’t guarantee your files, it pays for the next attack and it marks you as someone who pays. In Malaysia you can report to Cyber999, run by CyberSecurity Malaysia.',
      },
      {
        id: 'incident-5',
        kind: 'pick',
        payload: {
          prompt: 'Which backups would survive a ransomware attack? Choose all that apply.',
          options: opts('A USB drive that is always plugged in', 'A drive you unplug after each backup', 'Cloud storage that keeps older versions', 'A second folder on the same computer'),
          many: true,
        },
        answerKey: { picked: ['o2', 'o3'] },
        explanation: 'Ransomware locks everything it can reach, including a plugged-in drive and other folders. Follow the 3-2-1 rule: three copies, on two kinds of storage, with one kept somewhere else.',
      },
    ],
  },
]
