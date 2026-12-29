/** True when the browser can draw WebGL (checked once; old phones and blocked GPUs return false). */
let cached: boolean | undefined
export function hasWebGL(): boolean {
  if (cached !== undefined) return cached
  try {
    const c = document.createElement('canvas')
    cached = Boolean(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    cached = false
  }
  return cached
}

/** True when a real graphics chip draws it. For scenes that are only decoration: drawn in software they would freeze the page. */
export function hasFastWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    const chip = gl?.getExtension('WEBGL_debug_renderer_info')
    return Boolean(gl) && !/swiftshader|llvmpipe|software|basic render/i.test(chip ? String(gl!.getParameter(chip.UNMASKED_RENDERER_WEBGL)) : '')
  } catch {
    return false
  }
}
