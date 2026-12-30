import { Color, type Material } from 'three'
import { patchShader, toon } from '../art/toon'

/**
 * Pet skins (decision #89): a painted, moving coat, armour from the kit (art/skins.py) and the pet's own strike in the
 * arena. A skin changes how a pet looks, never how strong it is. Ids are shop items (slot pet_skin).
 */
export type PetSkin = { kit: string; /** Its light, in the arena and on the skins page. */ colour: string; /** What the painted patches (belly, stripes) turn into. */ second: string; /** The strike comes up out of the floor, or down from the sky. */ strike: 'rise' | 'fall' }
export const PET_SKINS: Record<string, PetSkin> = {
  pet_skin_frost: { kit: 'frost', colour: '#7fdcff', second: '#f2fbff', strike: 'rise' },
  pet_skin_inferno: { kit: 'inferno', colour: '#ff7a2a', second: '#ff9a4a', strike: 'rise' },
  pet_skin_cyber: { kit: 'cyber', colour: '#3df0ff', second: '#5a6aa8', strike: 'fall' },
  pet_skin_galaxy: { kit: 'galaxy', colour: '#c08bff', second: '#ff9ed8', strike: 'fall' },
  pet_skin_royal: { kit: 'royal', colour: '#ffcf4a', second: '#fff1cf', strike: 'fall' },
}
export const skinOf = (look: { skin?: string }): PetSkin | undefined => (look.skin ? PET_SKINS[look.skin] : undefined)

const still = () => typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
/** Seconds, for everything that shimmers. Stands still for players who asked for less motion. */
export const skinTime = () => (still() ? 0 : performance.now() / 1000)

const HELPERS = /* glsl */ `
uniform float uSkinT;
uniform vec3 uSkinLight, uSkinSecond;
varying vec3 vCoatP;
varying float vCoat;
vec3 sk3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float skNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sk3(i).x, sk3(i + vec3(1, 0, 0)).x, f.x), mix(sk3(i + vec3(0, 1, 0)).x, sk3(i + vec3(1, 1, 0)).x, f.x), f.y),
             mix(mix(sk3(i + vec3(0, 0, 1)).x, sk3(i + vec3(1, 0, 1)).x, f.x), mix(sk3(i + vec3(0, 1, 1)).x, sk3(i + vec3(1, 1, 1)).x, f.x), f.y), f.z);
}
// Broken into cells: x how far to the nearest edge, yzw that cell's own random numbers.
vec4 skCells(vec3 p) {
  vec3 i = floor(p), f = fract(p), id = vec3(0.0);
  float a = 9.0, b = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(x, y, z), h = sk3(i + g);
    float d = length(g + h - f);
    if (d < a) { b = a; a = d; id = h; } else if (d < b) b = d;
  }
  return vec4(b - a, id);
}`
/** Each paints `c` (the coat) and adds `lit` (what shines) at the point `p` of the pet; `s` is the soft painted shade. */
const PAINT: Record<string, string> = {
  frost: /* glsl */ `
    vec4 k = skCells(p * 8.5);
    c = mix(vec3(0.10, 0.42, 0.86), vec3(0.62, 0.88, 1.0), clamp(p.y * 0.75 + k.y * 0.55 - 0.1, 0.0, 1.0));
    float seam = 1.0 - smoothstep(0.015, 0.09, k.x);
    c = mix(c, vec3(0.95, 0.99, 1.0), seam * 0.75);
    lit = vec3(0.5, 0.85, 1.0) * (0.10 + 0.9 * pow(0.5 + 0.5 * sin(uSkinT * 1.7 + k.z * 40.0), 14.0) * step(0.55, k.w));`,
  inferno: /* glsl */ `
    vec4 k = skCells(p * 6.2 + skNoise(p * 9.0) * 0.35);
    float crack = 1.0 - smoothstep(0.03, 0.17, k.x);
    float heat = 0.62 + 0.38 * sin(uSkinT * 2.2 + p.y * 9.0 + k.y * 6.0);
    vec3 lava = mix(vec3(1.0, 0.10, 0.01), vec3(1.0, 0.62, 0.12), crack * heat);
    c = mix(mix(vec3(0.030, 0.014, 0.022), vec3(0.105, 0.040, 0.045), k.z), lava, crack);
    lit = lava * crack * heat * 0.95;`,
  cyber: /* glsl */ `
    c = vec3(0.022, 0.030, 0.085) * (1.0 + 1.6 * p.y);
    float r = max(length(p.xz), 0.05), a = atan(p.x, p.z), row = floor(p.y / 0.092), col = floor(a / 0.42);
    float ry = abs(fract(p.y / 0.092) - 0.5) * 0.092, ra = abs(fract(a / 0.42) - 0.5) * 0.42 * r;
    float along = step(0.38, sk3(vec3(col, row, 3.0)).x), up = step(0.52, sk3(vec3(col, row, 8.0)).y);
    float wire = max(along * (1.0 - smoothstep(0.004, 0.010, ry)), up * (1.0 - smoothstep(0.004, 0.010, ra)));
    float node = (1.0 - smoothstep(0.012, 0.020, length(vec2(ry, ra)))) * max(along, up);
    float beat = 0.45 + 0.55 * smoothstep(0.55, 1.0, fract(p.y * 0.9 - uSkinT * 0.45 + sk3(vec3(col, 1.0, 1.0)).z));
    vec3 neon = mix(uSkinLight, vec3(1.0, 0.10, 0.65), step(0.72, sk3(vec3(col, row, 5.0)).z));
    c = mix(c, neon, max(wire, node) * 0.9);
    lit = neon * (wire * beat + node) * 1.1;`,
  galaxy: /* glsl */ `
    float n = skNoise(p * 4.0 + vec3(uSkinT * 0.10, 0.0, uSkinT * 0.06)) * 0.62 + skNoise(p * 9.0 - uSkinT * 0.08) * 0.38;
    c = mix(vec3(0.022, 0.012, 0.105), vec3(0.20, 0.055, 0.58), smoothstep(0.25, 0.62, n));
    vec3 cloud = vec3(1.0, 0.20, 0.62) * smoothstep(0.52, 0.80, n) + vec3(0.06, 0.40, 1.0) * smoothstep(0.48, 0.18, n) * 0.35;
    c += cloud * 0.55;
    vec3 q = p * 19.0, h = sk3(floor(q));
    float dot_ = 1.0 - smoothstep(0.05, 0.30, length(fract(q) - 0.25 - 0.5 * h));
    float star = dot_ * step(0.62, h.x) * (0.45 + 0.55 * sin(uSkinT * (1.0 + 3.0 * h.y) + h.z * 40.0));
    c = mix(c, vec3(1.0), max(star, 0.0));
    lit = cloud * 0.35 + vec3(1.0, 0.95, 0.85) * max(star, 0.0);`,
  royal: /* glsl */ `
    float face = normalize(vNormal).y * 0.5 + 0.5;
    c = mix(vec3(0.34, 0.10, 0.004), vec3(0.95, 0.42, 0.012), smoothstep(0.12, 0.44, face));
    c = mix(c, vec3(1.0, 0.74, 0.16), smoothstep(0.56, 0.68, face));
    c = mix(c, vec3(1.0, 0.95, 0.66), smoothstep(0.88, 0.93, face));
    vec2 quilt = abs(fract(vec2(p.y + (p.x + p.z) * 0.75, p.y - (p.x + p.z) * 0.75) * 7.5) - 0.5);
    float seam = smoothstep(0.455, 0.480, max(quilt.x, quilt.y)), stud = 1.0 - smoothstep(0.10, 0.15, length(0.5 - quilt));
    c = mix(c, c * vec3(0.55, 0.42, 0.30), seam);
    c = mix(c, vec3(1.0, 0.97, 0.86), stud);
    float sweep = fract((p.y + p.x * 0.6) * 0.55 - uSkinT * 0.20);
    lit = vec3(1.0, 0.82, 0.42) * (0.10 + 0.95 * smoothstep(0.0, 0.05, sweep) * (1.0 - smoothstep(0.05, 0.14, sweep)));`,
}

const clock = { value: 0 }
const coats = new Map<string, Material>()
/** The coat of a skin. Its geometry needs `coat`: 1 where the pet's own colour goes, 0 on painted patches (creature.ts). */
export function skinCoat(skin: PetSkin): Material {
  let m = coats.get(skin.kit)
  if (!m) {
    m = patchShader(toon({ vertexColors: true, glow: true }), `skin-${skin.kit}`, (s) => {
      Object.assign(s.uniforms, { uSkinT: clock, uSkinLight: { value: new Color(skin.colour) }, uSkinSecond: { value: new Color(skin.second) } })
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float coat;\nvarying vec3 vCoatP;\nvarying float vCoat;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vCoatP = position;\n  vCoat = coat;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\n${HELPERS}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 lit = vec3(0.0);
  {
    float s = dot(diffuseColor.rgb, vec3(0.30, 0.59, 0.11));
    vec3 p = vCoatP, c = mix(diffuseColor.rgb, mix(uSkinLight * 0.14, uSkinSecond, smoothstep(0.0, 0.75, s)), 0.9);
    if (vCoat > 0.5) {
      ${PAINT[skin.kit]}
      c *= 0.55 + 0.45 * min(s, 1.4);
    }
    diffuseColor.rgb = c;
    lit += uSkinLight * pow(1.0 - clamp(dot(normalize(vViewPosition), normalize(vNormal)), 0.0, 1.0), 3.0) * 0.55;
  }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += lit;')
    })
    m.onBeforeRender = () => void (clock.value = skinTime())
    coats.set(skin.kit, m)
  }
  return m
}
