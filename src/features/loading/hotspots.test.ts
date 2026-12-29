import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { ART, WIDE } from './hotspots'

it.each([
  ['a tablet', 4 / 3],
  ['a 16:10 laptop', 16 / 10],
  ['a full-screen laptop', 16 / 9],
  ['a laptop browser window', 1917 / 910],
  ['a phone', 20 / 9],
  ['a phone with the browser bar showing', 800 / 290],
])('the loading picture fills %s', (_, aspect) => {
  // The original picture is fitted whole and centred, so the wider one must reach past every edge of the screen.
  const screen = { w: Math.max(ART.w, ART.h * aspect), h: Math.max(ART.h, ART.w / aspect) }
  expect(-WIDE.x).toBeGreaterThanOrEqual((screen.w - ART.w) / 2)
  expect(WIDE.x + WIDE.w - ART.w).toBeGreaterThanOrEqual((screen.w - ART.w) / 2)
  expect(-WIDE.y).toBeGreaterThanOrEqual((screen.h - ART.h) / 2)
  expect(WIDE.y + WIDE.h - ART.h).toBeGreaterThanOrEqual((screen.h - ART.h) / 2)
})

it('knows the real size of the picture file', () => {
  const file = readFileSync('public/assets/loading/eduventure-loading-wide.webp') // plain (lossy) WebP: the size is at byte 26
  expect([file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff]).toEqual([WIDE.w, WIDE.h])
})
