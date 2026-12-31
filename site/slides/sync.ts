/** Keeps the slides and the presenter's window on the same slide (two windows of one browser). */
export function linkWindows(onSlide: (n: number) => void) {
  if (typeof BroadcastChannel === 'undefined') return { tell: () => undefined, close: () => undefined }
  const line = new BroadcastChannel('eduventure-slides')
  line.onmessage = (e) => typeof e.data === 'number' && onSlide(e.data)
  return { tell: (n: number) => line.postMessage(n), close: () => line.close() }
}

/** Where a key leads, or null when it isn't one of ours. Clickers send Page Down and Page Up. */
export function keyTarget(key: string, at: number, count: number): number | null {
  const to = ['ArrowRight', 'PageDown', ' '].includes(key) ? at + 1 : ['ArrowLeft', 'PageUp'].includes(key) ? at - 1 : key === 'Home' ? 0 : key === 'End' ? count - 1 : /^[1-8]$/.test(key) ? Number(key) : null
  return to === null ? null : Math.max(0, Math.min(count - 1, to))
}
/** Typing a name or a password must never turn the page; Space on a button presses the button. */
export const isTyping = (key: string, el: Element | null) => Boolean(el?.matches('input, textarea') || (key === ' ' && el?.matches('button, a')))
