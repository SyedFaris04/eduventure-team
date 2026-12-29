import { useMemo } from 'react'
import { Sparkles } from '@react-three/drei'
import { Color, Vector2, type IUniform } from 'three'
import type { GameMap } from '../game/map'
import { patchShader, toon } from './art/toon'
import { TILE_GLSL, tileUniforms } from './groundPaint'
import { THEMES } from './themes'
import { windTime } from './wind'

export const SEA_Y = -0.5
export const POND_Y = -0.15

/**
 * Cartoon water: light near the shore and deep blue further out, a net of bright lines that drifts with the waves, and
 * foam breathing along every bank. `map` tells it where the land is; without one (the boat ride) it is open sea.
 */
export function waterMaterial({ deep, shallow, amp, map }: { deep: string; shallow: string; amp: number; map?: GameMap }) {
  const uniforms: Record<string, IUniform> = { uWindTime: windTime, uDeep: { value: new Color(deep) }, uShallow: { value: new Color(shallow) }, ...(map ? tileUniforms(map) : { uTiles: { value: null }, uSize: { value: new Vector2(1, 1) } }) }
  return patchShader(toon({ rim: 0 }), `water-${amp}-${Boolean(map)}`, (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;\nvarying vec2 vAt;\nvarying float vWave;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  vWave = sin(position.x * 0.9 + uWindTime * 1.4) * 0.5 + sin(position.y * 1.3 - uWindTime * 1.1) * 0.5;
  transformed.z += vWave * ${amp.toFixed(3)};
  vAt = (modelMatrix * vec4(position, 1.0)).xz;`,
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uWindTime;\nuniform vec3 uDeep;\nuniform vec3 uShallow;\nvarying vec2 vAt;\nvarying float vWave;\n${TILE_GLSL}`)
      .replace(
        '#include <map_fragment>',
        `float shore = 9.0;
  ${map ? `vec2 off = max(max(-vAt, vAt - uSize), 0.0);
  if (off.x + off.y < 0.001) { float clear, other; vec4 t = tileHere(vAt, clear, other); shore = t.a > 0.0 ? 0.0 : other > 0.0 ? clear * 0.9 : 1.0; }
  else if (tileAt(ivec2(floor(vAt))).a > 0.0) shore = max(length(off) - 0.10, 0.0);
  else shore = 1.0 + length(off);` : ''}
  float n = vnoise(vAt * 0.8 + uWindTime * 0.12);
  vec3 water = mix(uShallow, uDeep, smoothstep(0.0, 1.0, (shore + (n - 0.5) * 0.7) / ${map ? '2.4' : '1.0'}));
  water *= 1.0 + (vnoise(vAt * 0.16 + 3.0) - 0.5) * 0.16 + vWave * 0.04;
  // The net of light, bent by slow noise.
  vec2 q = vAt * 0.62 + vec2(vnoise(vAt * 0.5 + uWindTime * 0.18), vnoise(vAt * 0.5 + 9.0 - uWindTime * 0.15)) * 1.3;
  float net = 1.0 - smoothstep(0.0, 0.09, stones(q).x);
  water = mix(water, vec3(1.0), net * (0.10 + 0.22 * smoothstep(2.6, 0.2, shore)));
  // Foam: a wavering edge, and a thin line that rolls in after it.
  float beat = sin(uWindTime * 1.1 + n * 6.0);
  float edge = shore + (vnoise(vAt * 3.2 + uWindTime * 0.25) - 0.5) * 0.16;
  float foam = 1.0 - smoothstep(0.10, 0.15, edge - 0.03 * beat);
  float roll = 0.42 + 0.10 * beat;
  foam = max(foam, (1.0 - smoothstep(0.018, 0.045, abs(edge - roll))) * 0.65);
  diffuseColor.rgb = mix(water, vec3(1.0), foam * 0.92);`,
      )
  })
}

/** Connected patches of water tiles (bridges count as water underneath). Patches touching the map edge are part of the sea (a cove); others are ponds. */
export function waterRegions(map: GameMap) {
  const seen = new Set<string>()
  const out: { x: number; z: number; w: number; d: number; sea: boolean; tiles: number }[] = []
  map.cells.forEach((row, y0) =>
    row.forEach((c, x0) => {
      if (c.tile !== 'water' || seen.has(`${x0},${y0}`)) return
      let x1 = x0, y1 = y0, xa = x0, ya = y0, tiles = 0, sea = false
      const stack = [[x0, y0]]
      seen.add(`${x0},${y0}`)
      while (stack.length) {
        const [x, y] = stack.pop()!
        tiles++
        xa = Math.min(xa, x); ya = Math.min(ya, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y)
        if (x === 0 || y === 0 || x === map.width - 1 || y === map.height - 1) sea = true
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = `${x + dx},${y + dy}`
          // Water runs on under bridges, so a bridge never splits a pond in two.
          if (['water', 'bridge'].includes(map.cells[y + dy]?.[x + dx]?.tile ?? '') && !seen.has(k)) {
            seen.add(k)
            stack.push([x + dx, y + dy])
          }
        }
      }
      out.push({ x: (xa + x1 + 1) / 2, z: (ya + y1 + 1) / 2, w: x1 - xa + 1, d: y1 - ya + 1, sea, tiles })
    }),
  )
  return out
}

export function Water({ map, sparkles }: { map: GameMap; sparkles: boolean }) {
  const look = THEMES[map.theme]
  const sea = useMemo(() => waterMaterial({ deep: look.water, shallow: look.shallow, amp: 0.06, map }), [look, map])
  const pond = useMemo(() => waterMaterial({ deep: look.pond, shallow: look.shallow, amp: 0.02, map }), [look, map])
  const regions = useMemo(() => waterRegions(map), [map])
  const biggestPond = useMemo(() => regions.filter((r) => !r.sea).sort((a, b) => b.tiles - a.tiles)[0], [regions])
  const cx = map.width / 2
  const cz = map.height / 2
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, SEA_Y, cz]} material={sea} receiveShadow>
        <planeGeometry args={[220, 220, 90, 90]} />
      </mesh>
      {regions
        .filter((r) => !r.sea)
        .map((r) => (
          <mesh key={`${r.x},${r.z}`} rotation={[-Math.PI / 2, 0, 0]} position={[r.x, POND_Y, r.z]} material={pond} receiveShadow>
            <planeGeometry args={[r.w + 0.6, r.d + 0.6, 16, 16]} />
          </mesh>
        ))}
      {sparkles && biggestPond && <Sparkles count={24} scale={[biggestPond.w, 0.4, biggestPond.d]} position={[biggestPond.x, POND_Y + 0.25, biggestPond.z]} size={4} speed={0.4} color="#ffffff" />}
      {sparkles && <Sparkles count={60} scale={[map.width + 16, 0.5, map.height + 16]} position={[cx, SEA_Y + 0.3, cz]} size={5} speed={0.3} color="#ffffff" />}
    </group>
  )
}
