// Writes the QR codes: site/public/apk-qr.svg (the newest Android app) and site/public/slides/play-qr.svg (the game, for
// the last slide of the presentation). The addresses never change, so run it once.
import { writeFileSync } from 'node:fs'
import QRCode from 'qrcode'

const CODES = {
  'site/public/apk-qr.svg': 'https://github.com/SyedFaris04/eduventure-team/releases/latest/download/eduventure.apk',
  'site/public/slides/play-qr.svg': 'https://syedfaris04.github.io/eduventure-team/play/',
}
for (const [file, url] of Object.entries(CODES)) {
  writeFileSync(file, await QRCode.toString(url, { type: 'svg', margin: 1, color: { dark: '#3b2a1e', light: '#ffffff' } }))
  console.log(`${file} written`)
}
