"""The colosseum where duels are fought: arcade, stands, gates, trophy, banners, fire and a cheering crowd.

One unit is one tile and a hero stands about 2.2 tall; every piece stands on y = 0 with its front to +z.
Run: PYTHONPATH=art python art/arena.py -> src/world3d/art/arena-kit.json (only the arena page loads it).
"""
from creatures import P, coat, gem_at
from hero import B as JOINT, GOLD, INK, SIDES, TURN, WHITE, rest_pose, star, weights
from sculpt import *
from sculpt import _turned_mesh
from world import STONE, STONE2, WOOD, WOOD2, cloud, cone_roof, tower, wall

SAND, SAND2, SAND3 = '#f3dcb4', '#e0c08e', '#fbeccf'
BLUE, CORAL = '#4a8fe0', '#e2596a'
FLOOR_R, STAND_R, WALL_R, STAND_Y = 9.0, 14.6, 15.0, 4.6  # keep in step with src/world3d/arena/layout.ts
BAYS = 24


def arch(w, spring, depth, x=0.0, z=0.0):
    """The hole of a round-topped arch, `spring` high to where the curve starts."""
    return [box((x, spring / 2 - 0.2, z), (w, spring / 2 + 0.2, depth), 0.005), cyl((x, spring, z), w, depth, 0.005, (PI / 2, 0, 0))]


def voussoirs(w, spring, z, c=SAND3, n=9, size=0.13, x=0.0):
    """The wedge stones round an arch, the keystone a little larger."""
    out = []
    for i in range(n):
        a = PI * (i + 0.5) / n
        key = i == n // 2
        out.append(P(c if i % 2 == 0 else SAND2, 26, shade=(0.92, 1.05)).add(box((x + math.cos(a) * (w + size), spring + math.sin(a) * (w + size), z), (size * (1.35 if key else 1.0), PI * (w + size) / n / 2 * 0.94, 0.07 + 0.05 * key), 0.02, (0, 0, a))))
    return out


def bay():
    """One arch of the ring wall; twenty-four of them stand in a circle, so the evening sky shows through."""
    half_w = math.pi * WALL_R / BAYS + 0.02
    out = [P(SAND, 320, shade=(0.84, 1.06)).add(box((0, 1.80, 0), (half_w, 1.80, 0.28), 0.02)).cut(*arch(1.02, 1.62, 1.0), k=0.0)]
    out += voussoirs(1.02, 1.62, 0.29)
    out += [P(SAND3, 30).add(box((0, 3.62, 0.06), (half_w, 0.11, 0.42), 0.03)), P(SAND2, 26).add(box((0, 3.44, 0.04), (half_w, 0.06, 0.34), 0.02)), P(SAND2, 26).add(box((0, 0.10, 0.05), (half_w, 0.12, 0.36), 0.03))]
    out += [P(SAND3, 26).add(box((x, 3.90, 0.02), (0.30, 0.20, 0.24), 0.04)) for x in (-1.32, 0.0, 1.32)]
    # The pillar shared with the next bay.
    out += [P(SAND3, 120, shade=(0.82, 1.08)).add(cyl((-half_w, 1.72, 0.30), 0.20, 1.50, 0.02, top=0.17)), P(SAND2, 50).add(cyl((-half_w, 0.26, 0.30), 0.27, 0.10, 0.04)), P(SAND2, 50).add(cyl((-half_w, 3.26, 0.30), 0.27, 0.09, 0.03))]
    out += [P('#d9b684', 20, shade=None).add(box((x, y, 0.285), (0.17, 0.07, 0.012), 0.01)) for x, y in ((1.55, 0.62), (1.32, 2.86), (-1.40, 2.98), (-1.52, 1.10), (0.42, 3.10), (1.60, 2.10))]
    return out


def stands():
    """The rows of seats all the way round, cut from one turned shape with crisp steps."""
    rows = 7
    dr, dy = (STAND_R - FLOOR_R - 0.5) / rows, (STAND_Y - 1.25) / rows
    prof = [(FLOOR_R, 0.0, -1, 0), (FLOOR_R, 1.25, -1, 0), (FLOOR_R, 1.25, 0, 1), (FLOOR_R + 0.5, 1.25, 0, 1)]
    cols = [0, 0, 1, 1]
    r, y = FLOOR_R + 0.5, 1.25
    for i in range(rows):
        prof += [(r, y, -1, 0), (r, y + dy, -1, 0), (r, y + dy, 0, 1), (r + dr, y + dy, 0, 1)]
        cols += [2, 2, 3 + i % 2, 3 + i % 2]
        r, y = r + dr, y + dy
    v, n, f = _turned_mesh(prof, 72)
    paint = [rgb(c) for c in ('#d8ad78', SAND3, '#c99a66', '#ecd0a2', '#e3c392')]
    c = np.concatenate([np.repeat(paint[k][None], 72, 0) for k in cols])
    c = c * (0.94 + 0.06 * np.sin(np.arctan2(v[:, 0], v[:, 2]) * 36))[:, None]
    # The faces look inwards, towards the arena, so the ring is turned inside out.
    return [Flat(v, n, f[:, ::-1], c)]


def rail():
    """The painted band and gold studs along the low wall at the front, one piece per bay."""
    w = math.pi * FLOOR_R / BAYS + 0.01
    return [P('#8f4a5e', 26, shade=(0.86, 1.06)).add(box((0, 0.98, 0.03), (w, 0.13, 0.05), 0.015)), P(SAND3, 26).add(box((0, 1.27, 0.05), (w, 0.07, 0.13), 0.03)),
            P(GOLD, 40).add(cyl((0, 0.98, 0.09), 0.075, 0.02, 0.012, (PI / 2, 0, 0))), P(SAND2, 26).add(box((-w, 0.62, 0.05), (0.13, 0.62, 0.09), 0.03))]


def swords(at, s, z):
    """Two crossed swords, the arena's sign."""
    x, y = at
    out = []
    for k in SIDES:
        d = v3(math.sin(0.72) * k, math.cos(0.72), 0)
        p = lambda t, o=0.0: tuple(v3(x, y, z + 0.012 * k) + d * t * s + v3(d[1], -d[0], 0) * o * s)
        out += [P('#eef4ff', 50, shade=None).add(path([p(-0.35), p(0.85), p(1.05)], [0.075 * s, 0.070 * s, 0.008], flat=((0, 0, 1), 0.35))), P(GOLD, 40).add(cap(p(-0.38, -0.24), p(-0.38, 0.24), 0.045 * s)), P(WOOD2, 30).add(cap(p(-0.42), p(-0.72), 0.045 * s)), P(GOLD, 24).add(ell(p(-0.78), 0.065 * s))]
    return out


def gate(c):
    """A fighter's entrance: two towers, a raised grille and a warm light inside. Blue on the left, coral on the right."""
    out = [P(SAND, 280, shade=(0.84, 1.06)).add(box((0, 1.65, 0), (1.75, 1.65, 0.42), 0.03)).cut(*arch(1.02, 1.55, 2.0), k=0.0), *voussoirs(1.02, 1.55, 0.44)]
    out += [P('#ffcf86', 60, glow=1, shade=(0.75, 1.0)).add(*arch(1.02, 1.55, 0.02, z=-0.36), k=0.0)]
    out += [P('#5f5872', 24, shade=None).add(box((x, 2.12, 0.02), (0.035, 0.44, 0.035), 0.01)) for x in (-0.70, -0.35, 0.0, 0.35, 0.70)] + [P('#5f5872', 24, shade=None).add(box((0, y, 0.02), (0.98, 0.032, 0.03), 0.01)) for y in (1.92, 2.22)]
    out += [P(SAND3, 30).add(box((0, 3.36, 0.03), (1.80, 0.10, 0.52), 0.03)), *[P(SAND3, 26).add(box((x, 3.58, 0.03), (0.20, 0.15, 0.30), 0.03)) for x in (-1.0, -0.33, 0.33, 1.0)]]
    out += [q for s in SIDES for q in tower((s * 1.95, 0, 0.10), 0.52, 3.55, c, 1.45, c=SAND3, windows=2)]
    # The shield over the arch.
    out += [P(GOLD, 120).add(path([(0, 3.22, 0.50), (0, 2.96, 0.50), (0, 2.66, 0.50)], [0.40, 0.36, 0.05], flat=((0, 0, 1), 0.24))), P(c, 120).add(path([(0, 3.20, 0.57), (0, 2.97, 0.57), (0, 2.73, 0.57)], [0.32, 0.29, 0.03], flat=((0, 0, 1), 0.24))), *swords((0, 3.03), 0.24, 0.67)]
    # Long drapes beside the arch.
    out += [P(c, 70, shade=(0.80, 1.08)).add(path([(s * 1.36, 2.95, 0.46), (s * 1.36, 1.50, 0.48), (s * 1.36, 1.05, 0.48)], [0.20, 0.20, 0.03], flat=((0, 0, 1), 0.16))) for s in SIDES] + [star(GOLD, (s * 1.36, 2.15, 0.52), 0.13, 0.02, 60) for s in SIDES]
    return out


def trophy(at=(0, 0, 0), s=1.0):
    x, y, z = at
    q = lambda *p: (x + p[0] * s, y + p[1] * s, z + p[2] * s)
    cup = P('#f7c548', 700, shade=(0.74, 1.14)).add(cyl(q(0, 0.12, 0), 0.34 * s, 0.10 * s, 0.03, top=0.26 * s), cyl(q(0, 0.38, 0), 0.085 * s, 0.24 * s, 0.02), ell(q(0, 0.46, 0), 0.13 * s), ell(q(0, 0.98, 0), (0.42 * s, 0.46 * s, 0.42 * s)), cyl(q(0, 1.24, 0), 0.42 * s, 0.14 * s, 0.03, top=0.50 * s), k=0.05).cut(cyl(q(0, 1.42, 0), 0.40 * s, 0.20 * s, 0.03), k=0.01)
    handles = [P('#eab23a', 130).add(path(bend(q(sd * 0.42, 1.22, 0), q(sd * 0.95, 1.10, 0), q(sd * 0.30, 0.70, 0), 8), [0.055 * s] * 8)) for sd in SIDES]
    return [cup, *handles, star('#fff4c4', q(0, 0.98, 0.43), 0.20 * s, 0.03 * s, 90), P('#7a4a2d', 60).add(box(q(0, -0.02, 0), (0.46 * s, 0.10 * s, 0.46 * s), 0.03))]


def royal():
    """The balcony at the far side, with the champion's trophy under a canopy."""
    out = [P(SAND, 60, shade=(0.84, 1.06)).add(box((0, 0.80, 0), (2.35, 0.80, 0.80), 0.04)), P(SAND3, 30).add(box((0, 1.62, 0), (2.48, 0.08, 0.92), 0.03)), P('#b13f55', 30, shade=(0.8, 1.08)).add(box((0, 0.90, 0.83), (1.55, 0.52, 0.03), 0.02)), P(GOLD, 26).add(box((0, 0.36, 0.86), (1.57, 0.035, 0.02), 0.01)), *swords((0, 0.94), 0.36, 0.89)]
    out += [q for x in (-2.0, 2.0) for z in (0.55, -0.55) for q in (P(SAND3, 90, shade=(0.8, 1.08)).add(cyl((x, 2.75, z), 0.13, 1.10, 0.02, top=0.11)), P(GOLD, 40).add(cyl((x, 3.82, z), 0.19, 0.06, 0.02)), P(GOLD, 40).add(cyl((x, 1.76, z), 0.19, 0.06, 0.02)))]
    out += [P('#c8485d', 220, shade=(0.82, 1.10)).add(box((0, 3.98, 0), (2.35, 0.09, 0.90), 0.05), box((0, 4.20, 0), (1.55, 0.16, 0.58), 0.10), ell((0, 4.40, 0), (0.85, 0.24, 0.40)), k=0.16), P(GOLD, 60).add(ell((0, 4.70, 0), (0.13, 0.17, 0.13)))]
    out += [P(GOLD if i % 2 else '#c8485d', 24, shade=(0.86, 1.06)).add(path([(x, 3.92, 0.90), (x, 3.70, 0.91), (x, 3.58, 0.91)], [0.165, 0.150, 0.02], flat=((0, 0, 1), 0.18))) for i, x in enumerate(np.linspace(-2.15, 2.15, 14))]
    return out + trophy((0, 1.82, 0.05), 1.12)


def banner():
    """A long flag on a pole; the cloth takes the side's colour."""
    cloth = Piece(lambda v, n: np.repeat(np.array([[0.66, 0.66, 0.66]], F), len(v), 0) * (0.86 + 0.20 * smooth(0.3, 2.5, v[:, 1]))[:, None], tint=True, tris=170, shade=None)
    cloth.add(box((0, 1.62, 0.05), (0.42, 0.98, 0.022), 0.015)).cut(cyl((0, 0.55, 0.05), 0.40, 0.2, 0.01, (PI / 2, PI / 4, 0)), k=0.01)
    return [cloth, P(GOLD, 26).add(box((0, 2.64, 0.05), (0.52, 0.040, 0.040), 0.02)), *[P(GOLD, 24).add(ell((s * 0.54, 2.64, 0.05), 0.065)) for s in SIDES], star('#fff0b8', (0, 1.85, 0.085), 0.22, 0.02, 80), P('#fff0b8', 24, shade=None).add(box((0, 1.30, 0.078), (0.30, 0.018, 0.008), 0.004)), P('#fff0b8', 24, shade=None).add(box((0, 1.20, 0.078), (0.30, 0.018, 0.008), 0.004))]


def brazier():
    """A stone bowl of storybook fire."""
    fire = lambda c, r, h, lean: P(c, 70, glow=1, shade=(1.0, 1.0)).add(path(bend((lean * 0.3, 1.42, 0), (lean, 1.42 + h * 0.6, 0.02), (lean * 0.2, 1.42 + h, 0), 6), [r, r * 1.05, r * 0.85, r * 0.55, r * 0.25, 0.008]))
    return [P(SAND3, 110, shade=(0.8, 1.06)).add(cyl((0, 0.56, 0), 0.17, 0.52, 0.02, top=0.13)), P(SAND2, 50).add(cyl((0, 0.08, 0), 0.27, 0.09, 0.03)), P('#7c6f93', 160, shade=(0.8, 1.12)).add(cyl((0, 1.24, 0), 0.17, 0.16, 0.03, top=0.36)), P(GOLD, 70).add(torus((0, 1.39, 0), 0.35, 0.035)),
            fire('#ff8a3c', 0.24, 0.80, 0.06), fire('#ffb648', 0.17, 0.62, -0.08), fire('#fff0a0', 0.10, 0.42, 0.03)]


def fan(kind):
    """A little spectator with both arms up. The shirt takes a colour; three heads make a mixed crowd."""
    skin, hair = (('#f0c49c', '#4a2f1d'), ('#b87f52', '#2b1d14'), ('#ffe0c4', '#d9a35b'))[kind]
    body = coat(90)
    body.add(cyl((0, 0.24, 0), 0.19, 0.22, 0.10, top=0.12), *[cap((s * 0.13, 0.36, 0), (s * 0.27, 0.56, 0.02), 0.052) for s in SIDES], k=0.03)
    head = P(skin, 80).add(ell((0, 0.62, 0), (0.185, 0.175, 0.175)))
    cut = [ell((0, 0.68, -0.045), (0.200, 0.165, 0.180))] if kind != 2 else [ell((0, 0.67, -0.055), (0.205, 0.175, 0.185)), ell((0.17, 0.52, -0.06), (0.06, 0.12, 0.07)), ell((-0.17, 0.52, -0.06), (0.06, 0.12, 0.07))]
    return [body, head, P(hair, 80).add(*cut), P(skin, 40).add(*[ell((s * 0.285, 0.59, 0.02), 0.055) for s in SIDES]), P(INK, 24, shade=None).add(*[ell((s * 0.065, 0.615, 0.168), (0.018, 0.026, 0.014)) for s in SIDES], k=0.0)]


def turret():
    """A corner tower that breaks up the skyline."""
    return tower((0, 0, 0), 0.92, 4.9, '#7a62c8', 2.3, c=SAND3, windows=2)


def chunk():
    """A piece of broken floor, thrown up by a heavy blow."""
    return [P(SAND2, 60, shade=(0.78, 1.1)).add(box((0, 0, 0), (0.16, 0.11, 0.13), 0.03, (0.3, 0.2, 0.1))).lumps(noise(0.03, 9, 3))]



def robot():
    """The training robot, built on the heroes' own skeleton, so it can do all their moves. A practice target on its
    chest and a wind-up key on its back: nobody could take it for a real player."""
    SHELL, SHELL2, DARK, LIT = '#eef3fb', '#5bb8d6', '#3d4763', '#8ff4ff'
    B = lambda c, bone, tris=120, **kw: Piece(c, tris=tris, bones=bone, **kw)
    out = [B(SHELL, 'head', 420, shade=(0.86, 1.06)).add(box((0, 1.74, 0), (0.50, 0.40, 0.42), 0.20)), B(DARK, 'head', 200, shade=(0.8, 1.1)).add(box((0, 1.74, 0.30), (0.40, 0.27, 0.15), 0.12)),
           *[B(LIT, 'head', 60, glow=1, shade=None).add(ell((s * 0.17, 1.78, 0.445), (0.070, 0.095, 0.022))) for s in SIDES], B(LIT, 'head', 50, glow=1, shade=None).add(path(bend((-0.10, 1.60, 0.45), (0, 1.55, 0.46), (0.10, 1.60, 0.45), 5), [0.016] * 5)),
           *[B(SHELL2, 'head', 90).add(cyl((s * 0.52, 1.74, 0), 0.15, 0.07, 0.03, (0, 0, PI / 2))) for s in SIDES], B(SHELL2, 'head', 60).add(box((0, 2.13, 0), (0.20, 0.05, 0.26), 0.04)), B(DARK, 'head', 40).add(cap((0, 2.15, 0), (0, 2.40, 0), 0.025)), B('#ffb648', 'head', 60, glow=1).add(ell((0, 2.45, 0), 0.075))]
    out += [B(DARK, 'chest', 60).add(cyl((0, 1.28, 0), 0.10, 0.10, 0.02)), B(SHELL, 'chest', 260, shade=(0.84, 1.06)).add(box((0, 0.98, 0), (0.27, 0.22, 0.20), 0.10)), B(SHELL2, 'hips', 160).add(box((0, 0.63, 0), (0.22, 0.12, 0.17), 0.07)), B(DARK, 'spine', 60).add(cyl((0, 0.77, 0), 0.15, 0.06, 0.02))]
    out += [B(c, 'chest', 70, shade=None).add(cyl((0, 0.99, 0.196 + 0.010 * i), r, 0.012, 0.006, (PI / 2, 0, 0))) for i, (c, r) in enumerate((('#e2596a', 0.155), (WHITE, 0.110), ('#e2596a', 0.062)))]
    out += [B(GOLD, 'chest', 60).add(cap((0, 1.0, -0.20), (0, 1.0, -0.33), 0.030)), B(GOLD, 'chest', 130).add(*[torus((s * 0.085, 1.0, -0.37), 0.070, 0.026, (PI / 2, 0, 0)) for s in SIDES], k=0.01)]
    for s, d in ((1, 'l'), (-1, 'r')):
        out += [B(SHELL2, f'upperarm.{d}', 110).add(ell((s * 0.255, 1.107, 0), 0.115)), B(DARK, f'upperarm.{d}', 50).add(cap((s * 0.26, 1.107, 0), (s * 0.47, 1.107, 0), 0.055)), B(SHELL, f'lowerarm.{d}', 130).add(cyl((s * 0.60, 1.107, 0), 0.105, 0.125, 0.04, (0, 0, PI / 2), top=0.090)), B(SHELL2, f'hand.{d}', 130).add(ell((s * 0.80, 1.105, 0), (0.105, 0.095, 0.105)), cap((s * 0.79, 1.10, 0.07), (s * 0.83, 1.09, 0.125), 0.04), k=0.02)]
        out += [B(DARK, f'upperleg.{d}', 50).add(cap((s * 0.150, 0.52, 0), (s * 0.170, 0.30, 0), 0.062)), B(SHELL, f'lowerleg.{d}', 120).add(cyl((s * 0.171, 0.225, 0), 0.090, 0.085, 0.03, top=0.080)), B(SHELL2, f'foot.{d}', 120).add(box((s * 0.171, 0.075, 0.04), (0.105, 0.070, 0.155), 0.05))]
    return out


def foam_sword():
    """The robot's soft practice sword (upright at the origin, like the heroes' weapons)."""
    return [P('#ff9a4a', 150).add(cap((0, 0.18, 0), (0, 0.86, 0), 0.075)), P('#fff3d8', 60, shade=None).add(*[torus((0, y, 0), 0.072, 0.014) for y in (0.36, 0.56, 0.76)], k=0.0), P('#3d4763', 90).add(cap((-0.15, 0.10, 0), (0.15, 0.10, 0), 0.040), cap((0, -0.12, 0), (0, 0.10, 0), 0.034), k=0.01)]


MODELS = {'bay': bay, 'stands': stands, 'rail': rail, 'gate_blue': lambda: gate(BLUE), 'gate_coral': lambda: gate(CORAL), 'royal': royal, 'banner': banner, 'brazier': brazier,
          'fan_a': lambda: fan(0), 'fan_b': lambda: fan(1), 'fan_c': lambda: fan(2), 'turret': turret, 'chunk': chunk, 'cloud': cloud}


def main():
    kit = Kit()
    for name, make in MODELS.items():
        kit.add(name, build(make()))
    # The robot bends with the heroes' joints, and holds its sword the way they do.
    kit.add('robot', build(robot(), weights))
    slot = rest_pose()['handslot.r']
    m = build(foam_sword(), lambda v, p: (np.full(len(v), JOINT['handslot.r']), np.full(len(v), JOINT['handslot.r']), np.ones(len(v))))
    r = slot[:3, :3] @ euler(TURN)
    m['v'], m['n'] = (m['v'] @ r.T + slot[:3, 3]).astype(F), (m['n'] @ r.T).astype(F)
    kit.add('foam_sword', m)
    kit.save('src/world3d/art/arena-kit.json')
    for k, e in kit.index.items():
        print('  ', k, e['i'] // 3)


if __name__ == '__main__':
    main()
