import { DataTexture, NearestFilter, RGBAFormat, SRGBColorSpace, UnsignedByteType, Vector2, Color } from 'three'
import type { GameMap, TileKind } from '../game/map'
import { patchShader, toon } from './art/toon'
import { tileColour } from './themes'

// The island's floor is one sheet, painted in the shader: every tile's colour and kind sit in a small picture (one dot
// per tile), and the borders between them are bent and rounded with noise, so paths wind and shores wave.

/** What a tile is painted as. 0 is open water (also under bridges and the jetty). */
const PAINT: Record<TileKind, number> = { water: 0, bridge: 0, jetty: 0, grass: 1, flowers: 1, path: 2, sand: 3, snow: 4, stone: 5, mud: 6, circuit: 7, metal: 8, cobble: 9 }

const pictures = new WeakMap<GameMap, DataTexture>()
export function tilePicture(map: GameMap): DataTexture {
  const hit = pictures.get(map)
  if (hit) return hit
  const d = new Uint8Array(map.width * map.height * 4)
  const c = new Color()
  map.cells.forEach((row, y) =>
    row.forEach((cell, x) => {
      const i = (y * map.width + x) * 4
      const n = c.set(tileColour(map.theme, cell.tile)).getHex(SRGBColorSpace)
      d[i] = n >> 16
      d[i + 1] = (n >> 8) & 255
      d[i + 2] = n & 255
      d[i + 3] = PAINT[cell.tile] * 20
    }),
  )
  const t = new DataTexture(d, map.width, map.height, RGBAFormat, UnsignedByteType)
  t.colorSpace = SRGBColorSpace
  t.minFilter = t.magFilter = NearestFilter
  t.needsUpdate = true
  pictures.set(map, t)
  return t
}

/** Shared by the ground and the water: noise, and which tile a spot belongs to once the borders are bent. */
export const TILE_GLSL = `
uniform sampler2D uTiles;
uniform vec2 uSize;
float h21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
vec2 h22(vec2 p) { float n = h21(p); return vec2(n, h21(p + n + 7.1)); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
vec4 tileAt(ivec2 c) { vec4 t = texelFetch(uTiles, clamp(c, ivec2(0), ivec2(uSize) - 1), 0); return vec4(t.rgb, floor(t.a * 12.75 + 0.5)); }
vec2 bent(vec2 p) {
  return p + (vec2(vnoise(p * 1.25), vnoise(p * 1.25 + 17.3)) - 0.5) * 0.62 + (vec2(vnoise(p * 4.3 + 5.1), vnoise(p * 4.3 + 31.7)) - 0.5) * 0.15;
}
/** Rounded stones: x is the distance to the joint, y a number per stone. */
vec2 stones(vec2 p) {
  vec2 n = floor(p), f = fract(p);
  float a = 8.0, b = 8.0, id = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(i, j);
    vec2 r = g + 0.5 + (h22(n + g) - 0.5) * 0.62 - f;
    float d = dot(r, r);
    if (d < a) { b = a; a = d; id = h21(n + g + 3.7); } else if (d < b) b = d;
  }
  return vec2(sqrt(b) - sqrt(a), id);
}
/** The tile here, how clearly it wins over its neighbour (0 on the border), and that neighbour's kind. */
vec4 tileHere(vec2 p, out float clear, out float other) {
  vec2 q = bent(p) - 0.5;
  ivec2 b = ivec2(floor(q));
  vec2 f = fract(q);
  vec4 t0 = tileAt(b), t1 = tileAt(b + ivec2(1, 0)), t2 = tileAt(b + ivec2(0, 1)), t3 = tileAt(b + ivec2(1, 1));
  vec4 w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
  vec4 k = vec4(t0.a, t1.a, t2.a, t3.a);
  vec4 s = vec4(dot(w, vec4(equal(k, vec4(k.x)))), dot(w, vec4(equal(k, vec4(k.y)))), dot(w, vec4(equal(k, vec4(k.z)))), dot(w, vec4(equal(k, vec4(k.w)))));
  vec4 best = t0; float top = s.x;
  if (s.y > top) { best = t1; top = s.y; }
  if (s.z > top) { best = t2; top = s.z; }
  if (s.w > top) { best = t3; top = s.w; }
  other = best.a; float next = 0.0;
  for (int i = 0; i < 4; i++) if (k[i] != best.a && s[i] > next) { next = s[i]; other = k[i]; }
  clear = top - next;
  return best;
}`

const PAINT_GLSL = `
/** Short brush dabs, one per cell, each at its own angle. */
float dabs(vec2 p, float thin) {
  vec2 i = floor(p), f = fract(p) - 0.5;
  float n = h21(i);
  float a = n * 6.28;
  vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * (f - (h22(i + 9.0) - 0.5) * 0.5);
  return (1.0 - smoothstep(0.10, 0.17, length(q * vec2(1.0, thin)))) * step(0.35, n);
}
vec3 paintTile(vec4 t, vec2 p, float clear, float other) {
  vec3 c = t.rgb;
  float k = t.a;
  float wide = vnoise(p * 0.33) - 0.5, mid = vnoise(p * 1.1 + 40.0) - 0.5;
  if (k == 1.0) { // grass: broad sunny and shady patches, then little strokes
    c *= 1.0 + wide * 0.34 + mid * 0.16;
    c = mix(c, c * vec3(1.30, 1.12, 0.72), smoothstep(0.08, 0.42, wide + mid * 0.5) * 0.5);
    c *= 1.0 + dabs(p * 3.1, 3.2) * 0.13 - dabs(p * 2.7 + 13.0, 3.4) * 0.10;
    if (other != 1.0) c = mix(c * 1.16, c, smoothstep(0.0, 0.22, clear)); // the bright rim where grass meets a path
  } else if (k == 2.0 || k == 6.0 || k == 3.0) { // earth, mud and sand
    c *= 1.0 + wide * 0.14 + mid * 0.12;
    c *= 1.0 + dabs(p * 2.3, 2.4) * 0.09 - dabs(p * 2.9 + 7.0, 2.6) * 0.07;
    if (k == 3.0) c *= 1.0 + sin((p.x + p.y * 0.4 + mid * 2.0) * 9.0) * 0.025;
    vec2 pb = floor(p * 3.4); float np = h21(pb + 2.0); // a few pebbles
    if (np > 0.90 && k != 3.0) { float d = length(fract(p * 3.4) - 0.5 - (h22(pb) - 0.5) * 0.4); c = mix(c, vec3(0.62, 0.55, 0.62) * (1.1 - d), 1.0 - smoothstep(0.11, 0.15, d)); }
  } else if (k == 4.0) {
    c *= 1.0 + wide * 0.08;
    c = mix(c, c * vec3(0.86, 0.92, 1.04), smoothstep(-0.1, 0.35, mid + wide));
    c += step(0.985, h21(floor(p * 9.0))) * 0.12;
  } else { // paving: cobbles, flagstones and Technology City's plates
    float size = k == 9.0 ? 2.5 : k == 5.0 ? 1.7 : 1.25;
    vec2 s = stones(p * size);
    float joint = smoothstep(0.03, 0.13, s.x);
    c *= (0.86 + 0.26 * s.y) * (1.0 + mid * 0.08);
    c = mix(c * vec3(0.60, 0.56, 0.70), c, joint);
    c *= 1.0 + smoothstep(0.13, 0.30, s.x) * 0.06;
    if (k == 7.0) c = mix(c, vec3(0.20, 0.95, 1.0), (1.0 - joint) * 0.65); // light runs in the joints
  }
  // Grass hangs over whatever it borders, and throws a soft shadow on it.
  if (k != 1.0 && other == 1.0) c *= mix(0.70, 1.0, smoothstep(0.02, 0.26, clear));
  return c;
}`

type Uniforms = { uTiles: { value: DataTexture }; uSize: { value: Vector2 } }
export const tileUniforms = (map: GameMap): Uniforms => ({ uTiles: { value: tilePicture(map) }, uSize: { value: new Vector2(map.width, map.height) } })

/** `bank`: the earth under the turf at a shore, a little wider than the turf itself; undefined for the painted top. */
export function groundMaterial(map: GameMap, bank?: string) {
  const u = tileUniforms(map)
  const c = new Color(bank ?? '#ffffff')
  return patchShader(toon({ rim: 0 }), `ground-${bank ? 'bank' : 'top'}`, (s) => {
    Object.assign(s.uniforms, u, { uBank: { value: c } })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vTile;\nuniform vec2 uSize;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vTile = (uv * vec2(1.0, -1.0) + vec2(0.0, 1.0)) * uSize;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vTile;\nuniform vec3 uBank;\n${TILE_GLSL}\n${bank ? '' : PAINT_GLSL}`)
      .replace(
        '#include <map_fragment>',
        `float clear, other;
  vec4 tile = tileHere(vTile, clear, other);
  ${bank
    ? 'if (tile.a == 0.0 && (other == 0.0 || clear > 0.16)) discard;\n  diffuseColor.rgb = uBank * (0.9 + 0.2 * vnoise(vTile * 3.0));'
    : 'if (tile.a == 0.0) discard;\n  diffuseColor.rgb = paintTile(tile, vTile, clear, other);'}`,
      )
  })
}
