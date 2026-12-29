// Faces painted in code, in the style of the loading picture: tall shiny eyes, soft brows, blush and small mouths.
// A face sheet covers x −0.42…0.42 and y 1.36…2.02 of the head (art/hero.py), and is drawn in those units.

const INK = '#3a2320'
export const SHEET = { x: 0.42, y0: 1.36, y1: 2.02, w: 1024, h: 804 }

type Ctx = CanvasRenderingContext2D
function canvas(w: number, h: number): Ctx | null {
  if (typeof document === 'undefined' || /jsdom/i.test(navigator.userAgent)) return null
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}

/** One open eye centred on 0,0 in a box about 0.17 wide and 0.24 tall (y up). `s`: 1 for the hero's left eye. */
function openEye(g: Ctx, s: number, big: boolean, low: number) {
  const w = big ? 0.088 : 0.08
  const h = big ? 0.128 : 0.116
  const top = h * (1 - low)
  // The white, flatter on top.
  g.beginPath()
  g.moveTo(-w, 0)
  g.bezierCurveTo(-w, top * 1.25, w, top * 1.25, w, 0)
  g.bezierCurveTo(w * 0.95, -h * 1.12, -w * 0.95, -h * 1.12, -w, 0)
  g.closePath()
  g.fillStyle = '#fffdf8'
  g.fill()
  g.save()
  g.clip()
  // The iris: dark at the top, warm and light at the bottom.
  const ix = -s * 0.008
  const iw = w * 0.80
  const ih = h * 0.98
  const grad = g.createLinearGradient(0, ih, 0, -ih)
  grad.addColorStop(0, '#2b1512')
  grad.addColorStop(0.45, '#6b3620')
  grad.addColorStop(0.78, '#b9682f')
  grad.addColorStop(1, '#f0b060')
  g.fillStyle = grad
  g.beginPath()
  g.ellipse(ix, -h * 0.02, iw, ih, 0, 0, Math.PI * 2)
  g.fill()
  g.lineWidth = 0.010
  g.strokeStyle = '#33191a'
  g.stroke()
  // Pupil, then the soft shadow of the lid.
  g.fillStyle = '#1e0d0e'
  g.beginPath()
  g.ellipse(ix, h * 0.10, iw * 0.46, ih * 0.46, 0, 0, Math.PI * 2)
  g.fill()
  const shade = g.createLinearGradient(0, top, 0, top * 0.35)
  shade.addColorStop(0, 'rgba(60,25,45,0.55)')
  shade.addColorStop(1, 'rgba(60,25,45,0)')
  g.fillStyle = shade
  g.fillRect(-w, top * 0.35, w * 2, top)
  // Shine: a big spot, a small one opposite and a soft crescent.
  g.fillStyle = '#ffffff'
  g.beginPath()
  g.ellipse(-0.026, h * 0.42, big ? 0.027 : 0.023, big ? 0.034 : 0.029, 0, 0, Math.PI * 2)
  g.fill()
  g.beginPath()
  g.arc(0.030, -h * 0.40, big ? 0.015 : 0.011, 0, Math.PI * 2)
  g.fill()
  if (big) {
    g.beginPath()
    g.arc(-0.012, -h * 0.62, 0.008, 0, Math.PI * 2)
    g.fill()
  }
  g.restore()
  // Upper lashes: a thick stroke that flicks out at the side; a fine line below.
  g.strokeStyle = INK
  g.fillStyle = INK
  g.beginPath()
  g.moveTo(-s * w * 1.02, 0.004)
  g.bezierCurveTo(-s * w, top * 1.28, s * w * 0.9, top * 1.42, s * w * 1.22, top * 0.18)
  g.lineTo(s * w * 1.44, top * 0.40)
  g.bezierCurveTo(s * w * 1.1, top * 1.55, -s * w * 0.95, top * 1.52, -s * w * 1.02, 0.004)
  g.closePath()
  g.fill()
  if (big) {
    g.lineWidth = 0.011
    for (const [a, b] of [[1.12, 0.62], [0.92, 0.98]]) {
      g.beginPath()
      g.moveTo(s * w * a, top * b)
      g.lineTo(s * w * (a + 0.38), top * (b + 0.34))
      g.stroke()
    }
  }
  g.lineWidth = 0.008
  g.beginPath()
  g.moveTo(s * w * 0.9, -h * 0.42)
  g.quadraticCurveTo(s * w * 0.45, -h * 0.90, -s * w * 0.35, -h * 0.86)
  g.stroke()
}

/** Closed eyes: happy (arched up) or resting (curved down). */
function closedEye(g: Ctx, s: number, up: boolean) {
  g.strokeStyle = INK
  g.lineWidth = 0.021
  g.beginPath()
  g.moveTo(-0.082, up ? -0.032 : 0.012)
  g.quadraticCurveTo(0, up ? 0.082 : -0.074, 0.082, up ? -0.032 : 0.012)
  g.stroke()
  g.lineWidth = 0.013
  g.beginPath()
  g.moveTo(s * 0.078, up ? -0.026 : 0.004)
  g.lineTo(s * 0.112, up ? -0.006 : -0.018)
  g.stroke()
}

function brow(g: Ctx, s: number, y: number, tilt: number) {
  g.strokeStyle = '#4a2f28'
  g.lineWidth = 0.018
  g.beginPath()
  g.moveTo(-s * 0.075, y - tilt)
  g.quadraticCurveTo(s * 0.02, y + 0.026, s * 0.088, y + tilt * 0.6 - 0.012)
  g.stroke()
}

/** Both eyes and brows, centred on the canvas middle with y up; `gap` is half the distance between the eyes. */
function eyes(g: Ctx, style: string, gap: number, brows: boolean) {
  g.lineCap = g.lineJoin = 'round'
  for (const s of [1, -1]) {
    g.save()
    g.translate(s * gap, 0)
    if (style === 'happy') closedEye(g, s, true)
    else if (style === 'sleepy' || style === 'blink') closedEye(g, s, false)
    else openEye(g, s, style === 'sparkle', style === 'determined' ? 0.24 : 0)
    if (brows) brow(g, s, style === 'happy' ? 0.125 : 0.185, style === 'determined' ? 0.045 : style === 'sleepy' ? -0.012 : 0.004)
    g.restore()
  }
}

function mouth(g: Ctx, style: string) {
  g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = '#6b2f2a'
  g.lineWidth = 0.013
  /** An open, laughing mouth `w` wide and `h` deep, with a tongue (and a row of teeth). */
  const open = (w: number, h: number, teeth: boolean) => {
    const lips = () => {
      g.beginPath()
      g.moveTo(-w, 0.018)
      g.quadraticCurveTo(0, -0.006, w, 0.018)
      g.bezierCurveTo(w * 0.9, -h * 1.05, -w * 0.9, -h * 1.05, -w, 0.018)
      g.closePath()
    }
    lips()
    g.fillStyle = '#8e2f35'
    g.fill()
    g.save()
    g.clip()
    g.fillStyle = '#f28a8a'
    g.beginPath()
    g.ellipse(0, -h * 0.80, w * 0.62, h * 0.36, 0, 0, Math.PI * 2)
    g.fill()
    if (teeth) {
      g.fillStyle = '#fffdf8'
      g.fillRect(-w, -0.012, w * 2, 0.045)
    }
    g.restore()
    lips()
    g.stroke()
  }
  g.beginPath()
  switch (style) {
    case 'grin':
      open(0.078, 0.082, true)
      break
    case 'calm':
      g.moveTo(-0.032, 0)
      g.quadraticCurveTo(0, -0.012, 0.032, 0)
      g.stroke()
      break
    case 'surprised':
      g.ellipse(0, -0.012, 0.024, 0.034, 0, 0, Math.PI * 2)
      g.fillStyle = '#8e2f35'
      g.fill()
      g.stroke()
      break
    case 'cheeky':
      g.moveTo(-0.050, 0.004)
      g.quadraticCurveTo(0.010, -0.044, 0.064, 0.020)
      g.stroke()
      g.beginPath()
      g.ellipse(0.030, -0.030, 0.020, 0.024, 0.2, 0, Math.PI * 2)
      g.fillStyle = '#f28a8a'
      g.fill()
      g.lineWidth = 0.009
      g.stroke()
      break
    default:
      open(0.060, 0.062, false)
  }
}

function blush(g: Ctx, x: number, y: number, r: number) {
  for (const s of [1, -1]) {
    const c = g.createRadialGradient(s * x, y, 0, s * x, y, r)
    c.addColorStop(0, 'rgba(244,112,112,0.55)')
    c.addColorStop(1, 'rgba(244,112,112,0)')
    g.fillStyle = c
    g.beginPath()
    g.ellipse(s * x, y, r, r * 0.72, 0, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = 'rgba(214,84,84,0.55)'
    g.lineWidth = r * 0.09
    g.lineCap = 'round'
    for (const k of [-0.32, 0, 0.32]) {
      g.beginPath()
      g.moveTo(s * x + (k + 0.10) * r, y + r * 0.16)
      g.lineTo(s * x + (k - 0.10) * r, y - r * 0.16)
      g.stroke()
    }
  }
}

/** The hero's face sheet: `eyes:style` or `mouth:style`. */
export function drawHeroFace(kind: 'eyes' | 'mouth', style: string): HTMLCanvasElement | null {
  const g = canvas(SHEET.w, SHEET.h)
  if (!g) return null
  const k = SHEET.w / (SHEET.x * 2)
  const at = (y: number) => g.setTransform(k, 0, 0, -k, SHEET.w / 2, (SHEET.y1 - y) * k)
  if (kind === 'eyes') {
    at(1.662)
    eyes(g, style, 0.198, true)
  } else {
    at(1.555)
    blush(g, 0.285, 0, 0.078)
    at(1.495)
    mouth(g, style)
  }
  return g.canvas
}

/** Creature faces: eyes on a 256 × 108 strip, the mouth and blush on a 256 × 128 one. */
export function drawEyes(style: string): HTMLCanvasElement | null {
  const g = canvas(512, 216)
  if (!g) return null
  g.setTransform(760, 0, 0, -760, 256, 112)
  if (style === 'screen') {
    g.fillStyle = '#6ff5ff'
    for (const s of [1, -1]) {
      g.beginPath()
      g.roundRect(s * 0.17 - 0.05, -0.085, 0.10, 0.17, 0.05)
      g.fill()
    }
    return g.canvas
  }
  eyes(g, style, 0.212, false)
  return g.canvas
}
export function drawMouth(style: string): HTMLCanvasElement | null {
  const g = canvas(512, 256)
  if (!g) return null
  g.setTransform(1150, 0, 0, -1150, 256, 84)
  if (style === 'screen') {
    g.strokeStyle = '#6ff5ff'
    g.lineWidth = 0.022
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(-0.06, 0.012)
    g.quadraticCurveTo(0, -0.052, 0.06, 0.012)
    g.stroke()
    return g.canvas
  }
  blush(g, 0.17, 0.0, 0.048)
  mouth(g, style)
  return g.canvas
}
