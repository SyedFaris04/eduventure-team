import { BackSide, DataTexture, LinearFilter, MeshBasicMaterial, MeshToonMaterial, RedFormat, type Material, type MeshToonMaterialParameters } from 'three'

// The storybook look: two soft steps of light, a thin glow round the edge that faces the sky, and a warm ink line round
// every character. The same materials draw heroes, pets, monsters, houses and trees, so the whole world matches.

const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
let ramp: DataTexture | null = null
/** How bright a surface is, from facing away from the sun (0) to facing it (1): shade, a soft edge, light, bright. */
function lightRamp(): DataTexture {
  if (ramp) return ramp
  const n = 128
  const d = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1)
    d[i] = Math.round(255 * (0.5 + 0.34 * ease(0.47, 0.57, x) + 0.16 * ease(0.74, 0.92, x)))
  }
  ramp = new DataTexture(d, n, 1, RedFormat)
  ramp.minFilter = ramp.magFilter = LinearFilter
  ramp.needsUpdate = true
  return ramp
}

type Shader = Parameters<Material['onBeforeCompile']>[0]
/** Adds a change to a material's shader after any it already has (wind, see-through circle…). */
export function patchShader<T extends Material>(m: T, key: string, change: (s: Shader) => void): T {
  const before = m.onBeforeCompile
  const keyBefore = m.customProgramCacheKey.bind(m)
  m.onBeforeCompile = (shader, renderer) => {
    before.call(m, shader, renderer)
    change(shader)
  }
  m.customProgramCacheKey = () => `${keyBefore()}|${key}`
  return m
}

/** `glow`: the geometry has a `glow` value per point (1 shines by itself). `rim`: strength of the edge light. */
export function toon({ glow = false, rim = 0.28, ...params }: MeshToonMaterialParameters & { glow?: boolean; rim?: number } = {}): MeshToonMaterial {
  const m = new MeshToonMaterial({ gradientMap: lightRamp(), ...params })
  return patchShader(m, `toon-${glow}-${rim}`, (s) => {
    if (glow) {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vGlow = glow;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vGlow * 0.55;')
    }
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float rimEdge = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
  float rimUp = clamp((vec4(normal, 0.0) * viewMatrix).y * 0.6 + 0.4, 0.0, 1.0);
  outgoingLight += (diffuseColor.rgb * 0.75 + 0.25) * smoothstep(0.62, 0.92, rimEdge) * rimUp * ${rim.toFixed(3)};
#include <opaque_fragment>`,
    )
  })
}

let ink: MeshBasicMaterial | null = null
/**
 * The ink line: the same shape drawn again, pushed out a little and seen from inside, in a dark, warm version of its own
 * colour. Its width follows the distance, so a hero has a fine line up close and still a line from far away.
 */
export function outline(): MeshBasicMaterial {
  if (ink) return ink
  ink = patchShader(new MeshBasicMaterial({ side: BackSide, vertexColors: true }), 'ink', (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
  vec3 inkN = normal;
#ifdef USE_SKINNING
  inkN = objectNormal;
#endif
#ifdef USE_INSTANCING
  inkN = mat3(instanceMatrix) * inkN;
#endif
  inkN = normalize(normalMatrix * inkN);
  float inkW = clamp(-mvPosition.z * 0.00125, 0.0045, 0.03);
  mvPosition.xyz += inkN * inkW;
  mvPosition.z -= inkW * 0.5;
  gl_Position = projectionMatrix * mvPosition;`,
    )
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight * 0.22, vec3(0.045, 0.018, 0.022), 0.45);\n#include <opaque_fragment>')
  })
  return ink
}
