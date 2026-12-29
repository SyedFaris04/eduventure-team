"""The world around the heroes: trees made of painted leaves, mossy rocks, storybook houses, the magic portal, the castle.

One unit is one tile; everything stands on y = 0 with its front to +z. Run: python art/world.py -> src/world3d/art/world-kit.json
"""
from creatures import P, book, flowers_at, gem_at, leaf, letters, on
from hero import GOLD, INK, LEATHER, RED, SIDES, WHITE, star
from sculpt import *

WOOD, WOOD2, WOOD3 = '#9a6842', '#7c4f31', '#c18f5e'
PLASTER, STONE, STONE2 = '#fbeed8', '#b9b4c8', '#97919f'
LEAVES = ('#2f8a57', '#5fb34a', '#b7e25c')  # shade, leaf, sunlight: the greens of the loading picture


# ---- Leaves ----------------------------------------------------------------------------------------------------------
def foliage(balls, n, size, seed=1, colours=LEAVES, sun=(-0.45, 0.8, 0.4), blossoms=None):
    """A crown of leaves: every leaf a small folded blade standing out from the nearest ball, brighter towards the sun.
    balls: [(centre, radii)]. n: leaves in all. blossoms: (colour, how many) sprinkles flowers over it."""
    rng = np.random.default_rng(seed)
    cs = [rgb(c) for c in colours]
    lo = min(c[1] - r[1] for c, r in balls)
    hi = max(c[1] + r[1] for c, r in balls)
    area = np.array([(r[0] * r[1] + r[1] * r[2] + r[0] * r[2]) for _, r in balls])
    sun = v3(sun) / np.linalg.norm(sun)
    V, N, T, C = [], [], [], []

    def inside(p, skip):
        return any(i != skip and (((p - v3(c)) / (v3(r) * 0.90)) ** 2).sum() < 1 for i, (c, r) in enumerate(balls))
    total = [int(n * a / area.sum()) for a in area]
    for b, (c, r) in enumerate(balls):
        c, r = v3(c), v3(r)
        for i in range(total[b]):
            y = 1 - 2 * (i + 0.5) / total[b]
            a = i * 2.39996 + rng.uniform(-0.35, 0.35)
            d = v3(math.cos(a) * math.sqrt(1 - y * y), y, math.sin(a) * math.sqrt(1 - y * y))
            p = c + d * r * rng.uniform(0.93, 1.05)
            if inside(p, b):
                continue
            up = v3(rng.normal(size=3))
            t = np.cross(d, up)
            t = t / max(np.linalg.norm(t), 1e-6)
            s = np.cross(t, d)
            lean = rng.uniform(0.25, 0.95)  # from lying flat to standing out
            tip = t * math.cos(lean) + d * math.sin(lean)
            L = size * rng.uniform(0.8, 1.25)
            wide = L * 0.33
            h = (p[1] - lo) / (hi - lo)
            light = np.clip(0.42 * h + 0.40 * (d @ sun * 0.5 + 0.5) + rng.uniform(-0.10, 0.20), 0, 1)
            col = cs[0] + (cs[1] - cs[0]) * min(1, light * 2) if light < 0.5 else cs[1] + (cs[2] - cs[1]) * (light - 0.5) * 2
            nrm = d * 0.85 + v3(0, 0.35, 0)
            nrm = nrm / np.linalg.norm(nrm)
            k = len(V)
            V += [p, p + tip * L * 0.40 + s * wide - d * L * 0.06, p + tip * L, p + tip * L * 0.40 - s * wide - d * L * 0.06]
            N += [nrm] * 4
            C += [col * 0.90, col, col * 1.08, col]
            T += [(k, k + 1, k + 2), (k, k + 2, k + 3), (k, k + 2, k + 1), (k, k + 3, k + 2)]
    base = cs[0] * 0.45 + cs[1] * 0.55
    core = P(lambda v, n: base[None] * (0.74 + 0.34 * np.clip(0.55 * (v[:, 1:2] - lo) / (hi - lo) + 0.45 * (n @ sun * 0.5 + 0.5)[:, None], 0, 1)), 90 * len(balls), shade=None).add(*[ell(c, v3(r) * 0.93) for c, r in balls], k=0.06)
    out = [core, Flat(V, N, T, C)]
    if blossoms:
        colour, count = blossoms
        pts = []
        for _ in range(count * 6):
            b = rng.integers(len(balls))
            c, r = v3(balls[b][0]), v3(balls[b][1])
            d = rng.normal(size=3).astype(F)
            d = d / np.linalg.norm(d)
            p = c + d * r * 1.06
            if d[1] > -0.2 and not inside(p, b) and len(pts) < count:
                pts.append((p, d))
        out += [petals(p, d, 0.055, colour) for p, d in pts]
    return out


def petals(p, d, r, colour, heart=GOLD, n=5):
    """A flat flower facing along d, as a light mesh."""
    p, d = v3(p), v3(d) / np.linalg.norm(d)
    a = np.cross(d, v3(0.31, 0.2, 0.93))
    a = a / np.linalg.norm(a)
    b = np.cross(d, a)
    V, C, T = [p + d * r * 0.10], [rgb(heart)], []
    for i in range(n):
        for j, (off, rad) in enumerate(((-0.42, 0.72), (0.0, 1.05), (0.42, 0.72))):
            t = (i + off) * 2 * PI / n
            V.append(p + (a * math.cos(t) + b * math.sin(t)) * r * rad + d * r * 0.18)
            C.append(rgb(colour) * (1.0 if j != 1 else 1.05))
        k = 1 + i * 3
        T += [(0, k, k + 1), (0, k + 1, k + 2), (0, k + 1, k), (0, k + 2, k + 1)]
    # The golden heart sits on top.
    h = len(V)
    V += [p + d * r * 0.24 + (a * math.cos(t) + b * math.sin(t)) * r * 0.30 for t in np.arange(6) * PI / 3]
    C += [rgb(heart)] * 6
    T += [t for i in range(1, 5) for t in ((h, h + i, h + i + 1), (h, h + i + 1, h + i))]
    return Flat(V, [d * 0.6 + v3(0, 0.4, 0)] * len(V), T, C)


def trunk(points, radii, c=WOOD, tris=260, roots=0.0):
    t = P(c, tris, shade=(0.72, 1.06)).add(path(points, radii), k=0.05)
    if roots:
        t.add(*[path([(math.cos(a) * 0.03, 0.18, math.sin(a) * 0.03), (math.cos(a) * roots, 0.02, math.sin(a) * roots)], [radii[0] * 0.75, 0.025]) for a in (0.4, 1.7, 2.9, 4.1, 5.4)], k=0.06)
    return t.cut(half((0, -1, 0), (0, 0, 0)), k=0.01)


def tree_a():
    return [trunk([(0, 0, 0), (0.03, 0.35, 0), (0.0, 0.75, 0.02), (0.02, 1.05, 0)], [0.135, 0.105, 0.09, 0.07], roots=0.24), P(WOOD, 60).add(path([(0.01, 0.65, 0.01), (0.22, 0.95, 0.06)], [0.055, 0.035])),
            *foliage([((0, 1.42, 0), (0.50, 0.44, 0.48)), ((0.36, 1.18, 0.10), (0.32, 0.27, 0.31)), ((-0.36, 1.20, 0.02), (0.33, 0.28, 0.32)), ((0.03, 1.16, 0.32), (0.33, 0.26, 0.28)), ((0.0, 1.20, -0.32), (0.34, 0.28, 0.28))], 470, 0.215, 1)]


def tree_b():
    return [trunk([(0, 0, 0), (-0.04, 0.45, 0), (0.02, 0.95, 0), (0.0, 1.4, 0)], [0.125, 0.095, 0.08, 0.05], roots=0.22),
            *foliage([((0, 2.02, 0), (0.33, 0.33, 0.32)), ((0.02, 1.62, 0), (0.44, 0.33, 0.43)), ((0.24, 1.24, 0.10), (0.33, 0.25, 0.32)), ((-0.26, 1.26, -0.04), (0.34, 0.26, 0.34)), ((0.0, 1.20, -0.22), (0.30, 0.24, 0.28))], 450, 0.21, 2, ('#287f55', '#4fa84c', '#a5d957'))]


def tree_c():
    """A blossom tree for the kingdom."""
    return [trunk([(0, 0, 0), (0.05, 0.4, 0), (-0.02, 0.8, 0.02), (0.02, 1.1, 0)], [0.125, 0.10, 0.085, 0.06], '#8a5f56', roots=0.22), P('#8a5f56', 60).add(path([(-0.01, 0.7, 0.01), (-0.24, 1.0, 0.05)], [0.055, 0.035])),
            *foliage([((0, 1.42, 0), (0.48, 0.40, 0.46)), ((0.36, 1.22, 0.08), (0.32, 0.26, 0.31)), ((-0.36, 1.24, 0.02), (0.33, 0.27, 0.32)), ((0.03, 1.18, 0.30), (0.33, 0.25, 0.28)), ((0.0, 1.22, -0.30), (0.33, 0.27, 0.28))], 480, 0.20, 3, ('#d9759f', '#f7a8c4', '#ffe3ec'))]


def bush():
    return foliage([((0, 0.22, 0), (0.36, 0.25, 0.34)), ((0.24, 0.17, 0.12), (0.22, 0.18, 0.21)), ((-0.24, 0.16, 0.08), (0.21, 0.17, 0.20))], 190, 0.17, 4)


def bush_flowers():
    return foliage([((0, 0.20, 0), (0.34, 0.23, 0.32)), ((0.22, 0.15, 0.14), (0.20, 0.16, 0.19)), ((-0.23, 0.14, 0.06), (0.20, 0.15, 0.19))], 180, 0.165, 5, blossoms=('#ff9fbd', 11))


def puff():
    """One ball of leaves, a unit wide, for anything that needs a leafy lump. The game gives it its green."""
    core, leaves = foliage([((0, 0, 0), (0.44, 0.44, 0.44))], 96, 0.29, 6, ('#9c9c9c', '#d8d8d8', '#ffffff'))
    paint = core.colour
    core.colour, core.tint = lambda v, n: paint(v, n) * 0.7, True
    v, n, f, c = leaves.data
    return [core, Flat(v, n, f, c * 0.86, tint=True)]


def rock(seed, *shapes, moss=True):
    r = P(STONE, 260, shade=(0.70, 1.12)).add(*shapes, k=0.03).lumps(noise(0.045, 7.0, seed)).cut(half((0, -1, 0), (0, 0, 0)), k=0.02)
    top = max(float(o[1].hi[1]) for o in r.ops if o[0] == '+')
    return [r] + ([on(r, '#7cba4c', ell((0.02, top + 0.02, -0.04), (0.30, 0.13, 0.26)), grow=0.018, tris=110, k=0.02)] if moss else [])


ROCKS = {
    'rock_a': lambda: rock(3, box((0, 0.20, 0), (0.33, 0.24, 0.28), 0.11, (0, 0.3, 0.1)), box((0.22, 0.10, 0.18), (0.15, 0.12, 0.13), 0.07, (0, 0.9, 0))),
    'rock_b': lambda: rock(5, box((-0.06, 0.30, 0), (0.22, 0.34, 0.21), 0.10, (0.1, 0.5, 0.12)), box((0.20, 0.14, 0.05), (0.18, 0.17, 0.17), 0.08, (0, 0.2, -0.1))),
    'rock_c': lambda: rock(8, box((-0.14, 0.13, 0.02), (0.20, 0.16, 0.20), 0.09, (0, 0.4, 0)), box((0.17, 0.10, -0.06), (0.16, 0.12, 0.15), 0.07, (0, 1.0, 0)), box((0.06, 0.06, 0.20), (0.10, 0.07, 0.09), 0.05)) + flower_clump((-0.02, 0, 0.27), 2, 0.09),
}


# ---- Small plants ----------------------------------------------------------------------------------------------------
def blades(at, n, tall, spread, seed, root=(0.60, 0.63, 0.58), tip=(0.92, 0.98, 0.66)):
    """Curved blades of grass. Every blade looks up at the sky, so grass is lit like the ground it grows from."""
    rng = np.random.default_rng(seed)
    V, N, C, T = [], [], [], []
    for _ in range(n):
        a = rng.uniform(0, 2 * PI)
        out = v3(math.cos(a), 0, math.sin(a))
        side = v3(-math.sin(a), 0, math.cos(a))
        p = v3(at) + out * rng.uniform(0, spread * 0.5)
        h = tall * rng.uniform(0.65, 1.1)
        w = 0.030 * (0.7 + h)
        lean = rng.uniform(0.25, 0.7) * h
        k = len(V)
        V += [p - side * w, p + side * w, p + out * lean * 0.35 + v3(0, h * 0.60, 0) - side * w * 0.72, p + out * lean * 0.35 + v3(0, h * 0.60, 0) + side * w * 0.72, p + out * lean + v3(0, h, 0)]
        N += [v3(0, 1, 0) * 0.92 + out * 0.2] * 5
        C += [v3(root)] * 2 + [(v3(root) + v3(tip)) / 2] * 2 + [v3(tip)]
        T += [(k, k + 1, k + 3), (k, k + 3, k + 2), (k + 2, k + 3, k + 4), (k, k + 3, k + 1), (k, k + 2, k + 3), (k + 2, k + 4, k + 3)]
    return Flat(V, N, T, C, tint=True)


def flower_clump(at, n, r, colours=('#ff9fbd', '#fff6f8', '#ffd766'), seed=2):
    rng = np.random.default_rng(seed)
    out = []
    for i in range(n):
        a, d = rng.uniform(0, 2 * PI), rng.uniform(0.0, r)
        p = v3(at) + v3(math.cos(a) * d, rng.uniform(0.13, 0.22), math.sin(a) * d)
        out += [petals(p, (rng.uniform(-0.3, 0.3), 1, rng.uniform(0.0, 0.5)), rng.uniform(0.055, 0.075), colours[i % len(colours)]),
                P('#5a9a3f', 12, shade=None).add(cap((p[0], 0, p[2]), p - v3(0, 0.005, 0), 0.010))]
    return out


def flower(colour):
    return [petals((0, 0.17, 0), (0.1, 1, 0.35), 0.092, colour), blades((0, 0, 0), 4, 0.15, 0.10, 3, (0.40, 0.68, 0.28), (0.60, 0.88, 0.36)).untint()]


def _untint(self):
    self.tint = False
    return self


Flat.untint = _untint


def fern():
    out = []
    for i in range(8):
        a = i * PI / 4 + 0.2
        d = v3(math.cos(a), 0, math.sin(a))
        V, N, C, T = [], [], [], []
        side = v3(-math.sin(a), 0, math.cos(a))
        long = 0.42 + 0.08 * (i % 2)
        pts = [d * long * t + v3(0, 0.36 * math.sin(min(1, t * 1.25) * PI / 1.7) - 0.05, 0) for t in np.linspace(0.05, 1, 8)]
        for j in range(7):
            w = 0.115 * math.sin((j + 1) / 8 * PI) + 0.015
            for s in SIDES:
                k = len(V)
                V += [pts[j], pts[j] + side * s * w + (pts[j + 1] - pts[j]) * 0.9, pts[j + 1]]
                N += [v3(0, 1, 0) * 0.9 + d * 0.3] * 3
                g = 0.55 + 0.45 * j / 6
                C += [rgb('#2f8a4a') * (0.8 + 0.3 * g), rgb('#6fc255') * (0.75 + 0.35 * g), rgb('#4fa84c') * (0.8 + 0.3 * g)]
                T += [(k, k + 1, k + 2), (k, k + 2, k + 1)]
        out.append(Flat(V, N, T, C))
    return out


def mushroom():
    def one(x, z, h, r, c):
        capp = P(c, 170, shade=(0.80, 1.10)).add(ell((x, h, z), (r, r * 0.72, r))).cut(half((0, -1, 0), (0, h - r * 0.05, 0)), k=0.02)
        return [P('#fff3df', 110, shade=(0.8, 1.05)).add(cap((x, 0.0, z), (x, h, z), r * 0.38, r * 0.28)), capp, P('#f3dcc0', 60).add(cyl((x, h - r * 0.04, z), r * 0.86, 0.012, 0.006)), on(capp, '#fff8ee', *[ell((x + math.cos(a) * r * d, h + r * 0.55 * (1.1 - d), z + math.sin(a) * r * d), r * 0.20) for a, d in ((0.5, 0.55), (2.2, 0.70), (3.6, 0.45), (5.0, 0.75), (1.4, 0.95), (4.3, 1.0))], tris=130, k=0.006)]
    return one(0, 0, 0.46, 0.36, '#e2503f') + one(0.30, 0.20, 0.24, 0.20, '#f59a3c') + one(-0.27, 0.22, 0.17, 0.14, '#e2503f')


def palm():
    t = trunk([(0, 0, 0), (0.05, 0.6, 0), (0.12, 1.2, 0), (0.24, 1.95, 0)], [0.135, 0.105, 0.092, 0.080], '#a9814f', 260)
    rings = [P('#8c6639', 40).add(torus((x, y, 0), r, 0.018)) for x, y, r in ((0.03, 0.35, 0.108), (0.065, 0.70, 0.098), (0.105, 1.05, 0.092), (0.15, 1.40, 0.086), (0.20, 1.72, 0.080))]
    top = v3(0.25, 1.98, 0)
    fronds = []
    for i in range(9):
        a = i * 2 * PI / 9 + 0.2 * (i % 2)
        d = v3(math.cos(a), 0, math.sin(a))
        side = v3(-math.sin(a), 0, math.cos(a))
        n = 9
        rise, drop = (0.24, 0.62) if i % 2 else (0.36, 0.42)
        pts = [top + d * 0.95 * t + v3(0, rise * math.sin(t * PI) - drop * t * t, 0) for t in np.linspace(0, 1, n + 1)]
        V, N, C, T = [], [], [], []
        for j in range(n):
            w = 0.24 * math.sin(min(1, (j + 1.2) / n) * PI * 0.92) + 0.02
            for s in SIDES:
                k = len(V)
                V += [pts[j], pts[j] + side * s * w + (pts[j + 1] - pts[j]) * 1.1 - v3(0, w * 0.45, 0), pts[j + 1]]
                N += [v3(0, 1, 0) * 0.9 + side * s * 0.3] * 3
                C += [rgb('#4fa04a'), rgb('#a6d95a') * (0.80 + 0.05 * j), rgb('#6cbb4e')]
                T += [(k, k + 1, k + 2), (k, k + 2, k + 1)]
        fronds.append(Flat(V, N, T, C))
    nuts = [P('#8a5a33', 60).add(ell(top + v3(*o), 0.082)) for o in ((0.10, -0.09, 0.06), (-0.07, -0.10, 0.08), (0.0, -0.10, -0.10))]
    return [t, *rings, *nuts, *fronds]


def mangrove():
    roots = P('#8a6a4d', 420, shade=(0.7, 1.05)).add(cap((0, 0.62, 0), (0.02, 1.25, 0), 0.105, 0.075), *[path(bend((0, 0.72, 0), (math.cos(a) * 0.40, 0.62, math.sin(a) * 0.40), (math.cos(a) * 0.46, 0.0, math.sin(a) * 0.46), 6), [0.065, 0.058, 0.050, 0.044, 0.040, 0.036]) for a in (0.3, 1.5, 2.7, 3.9, 5.2)], k=0.05)
    return [roots, *foliage([((0, 1.62, 0), (0.60, 0.36, 0.56)), ((0.36, 1.42, 0.14), (0.34, 0.24, 0.33)), ((-0.36, 1.44, -0.06), (0.35, 0.25, 0.34))], 400, 0.215, 8, ('#1f7a58', '#3f9f5a', '#8fd068'))]


def pine():
    out = [trunk([(0, 0, 0), (0, 0.5, 0)], [0.11, 0.085], tris=90, roots=0.17)]
    rng = np.random.default_rng(4)
    for y, r, h, n in ((0.40, 0.60, 0.62, 15), (0.82, 0.48, 0.56, 13), (1.22, 0.36, 0.50, 11), (1.58, 0.24, 0.46, 9)):
        V, N, C, T = [], [], [], []
        for i in range(n):  # a skirt of drooping boughs
            a, w = i * 2 * PI / n, PI / n * 1.25
            k = len(V)
            tipr = r * rng.uniform(0.92, 1.08)
            d = v3(math.cos(a), 0, math.sin(a))
            V += [(0, y + h, 0), (math.cos(a - w) * r * 0.72, y + h * 0.16, math.sin(a - w) * r * 0.72), tuple(d * tipr + v3(0, y - 0.05, 0)), (math.cos(a + w) * r * 0.72, y + h * 0.16, math.sin(a + w) * r * 0.72)]
            N += [d * 0.6 + v3(0, 0.8, 0)] * 4
            C += [rgb('#4fae7c'), rgb('#2f8a63'), rgb('#58b986'), rgb('#2f8a63')]
            T += [(k, k + 1, k + 2), (k, k + 2, k + 3), (k, k + 2, k + 1), (k, k + 3, k + 2)]
        out += [Flat(V, N, T, C), P('#1f6b52', 70, shade=(0.8, 1.0)).add(cyl((0, y + h * 0.42, 0), r * 0.62, h * 0.36, 0.03, top=0.04))]
        out.append(P('#f4f9ff', 90, shade=(0.88, 1.04)).add(*[ell((math.cos(a) * r * 0.42, y + h * 0.56, math.sin(a) * r * 0.42), (r * 0.30, 0.060, r * 0.30), (0, -a, -0.75)) for a in np.arange(5) * 2 * PI / 5 + y], k=0.03))
    out.append(P('#f4f9ff', 50).add(ell((0, 2.04, 0), (0.07, 0.09, 0.07))))
    return out


# ---- Building bits ---------------------------------------------------------------------------------------------------
def wall(c, at, half_, tris=140, r=0.035):
    return P(c, tris, shade=(0.84, 1.05)).add(box(at, half_, r))


def beam(a, b, r=0.036, c=WOOD2, tris=44):
    """A squared timber from a to b."""
    a, b = v3(a), v3(b)
    d = b - a
    n = float(np.linalg.norm(d))
    mid = (a + b) / 2
    if abs(d[0]) > abs(d[1]) and abs(d[0]) >= abs(d[2]):
        return P(c, tris).add(box(mid, (n / 2 + r * 0.5, r, r), 0.012, (0, -math.atan2(d[2], d[0]), math.asin(d[1] / n))))
    if abs(d[2]) > abs(d[1]):
        return P(c, tris).add(box(mid, (r, r, n / 2 + r * 0.5), 0.012, (-math.asin(d[1] / n), 0, 0)))
    return P(c, tris).add(box(mid, (r, n / 2 + r * 0.5, r), 0.012, (0, 0, -math.atan2(d[0], d[1]))))


def window(x, y, z, w=0.13, h=0.16, box_=True, turn=0.0, round_=False):
    """A lit window with a wooden frame (and a box of flowers under it)."""
    def at(dx, dy, dz):
        return (x + dx * math.cos(turn) + dz * math.sin(turn), y + dy, z - dx * math.sin(turn) + dz * math.cos(turn))
    rot = (0, turn, 0)
    if round_:
        out = [P(WOOD2, 130).add(torus((x, y, z), w, 0.030, (PI / 2, 0, 0)) if not turn else torus((x, y, z), w, 0.030, (PI / 2, 0, turn))), P('#ffe39a', 50, glow=1, shade=None).add(cyl((x, y, z), w * 0.95, 0.016, 0.006, (PI / 2, 0, 0)))]
        return out + [P(WOOD2, 24).add(box((x, y, z + 0.012), (0.012, w, 0.014), 0.004)), P(WOOD2, 24).add(box((x, y, z + 0.012), (w, 0.012, 0.014), 0.004))]
    out = [P(WOOD2, 90).add(box(at(0, 0, 0), (w + 0.030, h + 0.030, 0.026), 0.014, rot)).cut(box(at(0, 0, 0.03), (w - 0.010, h - 0.010, 0.030), 0.006, rot), k=0.004),
           P('#ffe39a', 24, glow=1, shade=None).add(box(at(0, 0, 0.004), (w, h, 0.012), 0.005, rot)), P(WOOD2, 24).add(box(at(0, 0, 0.018), (0.011, h, 0.012), 0.004, rot)), P(WOOD2, 24).add(box(at(0, 0.01, 0.018), (w, 0.011, 0.012), 0.004, rot))]
    if box_:
        out += [P(WOOD, 60).add(box(at(0, -h - 0.075, 0.055), (w + 0.035, 0.040, 0.045), 0.012, rot)), *[petals(at(dx, -h - 0.018, 0.075), (0, 0.6, 1), 0.044, c) for dx, c in ((-w * 0.8, '#ff9fbd'), (0, '#fff6f8'), (w * 0.8, '#ffd766'))], P('#5fae45', 60).add(*[ell(at(dx, -h - 0.040, 0.055), (0.055, 0.035, 0.045)) for dx in (-w * 0.7, 0, w * 0.7)], k=0.02)]
    return out


def door(x, y, z, w=0.17, h=0.30, c='#a8683a'):
    d = P(c, 130, shade=(0.8, 1.06)).add(box((x, y + h * 0.42, z), (w, h * 0.46, 0.028), 0.012), cyl((x, y + h * 0.84, z), w, 0.028, 0.012, (PI / 2, 0, 0)), k=0.0)
    return [P(STONE, 150).add(box((x, y + h * 0.42, z - 0.006), (w + 0.050, h * 0.48, 0.024), 0.014), cyl((x, y + h * 0.84, z - 0.006), w + 0.050, 0.024, 0.014, (PI / 2, 0, 0)), k=0.0), d,
            *[P(WOOD2, 24, shade=None).add(box((x + dx, y + h * 0.52, z + 0.026), (0.006, h * 0.56, 0.006), 0.002)) for dx in (-w * 0.36, w * 0.36)], P(GOLD, 30).add(ell((x + w * 0.62, y + h * 0.45, z + 0.045), 0.022)), P(STONE, 60).add(box((x, y - 0.01, z + 0.09), (w + 0.09, 0.030, 0.10), 0.02))]


def tiles(rows, colour, seed=1):
    """Round-ended roof tiles. rows: lists of (top middle, right, down, out, width, length); each tile lies on the one below."""
    rng = np.random.default_rng(seed)
    base = rgb(colour)
    V, N, C, T = [], [], [], []
    for row in rows:
        for top, right, down, out, w, L in row:
            top, right, down, out = (v3(q) for q in (top, right, down, out))
            c = base * rng.uniform(0.86, 1.10)
            k = len(V)
            pts = [(-1, 0, 0.0), (1, 0, 0.0), (-1, 0.66, 0.022), (0, 0.66, 0.040), (1, 0.66, 0.022), (-0.72, 0.90, 0.028), (0, 1.0, 0.042), (0.72, 0.90, 0.028)]
            for x, y, z in pts:
                V.append(top + right * x * w * 0.54 + down * y * L + out * z)
                n = out + right * x * 0.42 + down * (0.35 if y > 0.8 else 0)
                N.append(n / np.linalg.norm(n))
                C.append(c * (0.80 if y == 0 else 1.0 if y < 0.8 else 1.08))
            T += [(k, k + 2, k + 3), (k, k + 3, k + 1), (k + 1, k + 3, k + 4), (k + 2, k + 5, k + 3), (k + 3, k + 5, k + 6), (k + 3, k + 6, k + 7), (k + 3, k + 7, k + 4)]
    v, n, f = np.array(V, F), np.array(N, F), np.array(T)
    # Make every triangle face outwards.
    flip = np.einsum('ij,ij->i', np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), n[f[:, 0]]) < 0
    f[flip] = f[flip][:, ::-1]
    return Flat(v, n, f, C)


def tiled_roof(c, w, d, y0, y1, seed=1, rows=6, sag=0.045, tris=0, edge=None):
    """A gable roof (ridge along x) of round-ended tiles with a soft sag, on a dark board."""
    L = math.hypot(y1 - y0, d)
    n = int(round(w * 2 / 0.20))
    out = []
    for s in SIDES:
        down, normal = v3(0, (y0 - y1) / L, s * d / L), v3(0, d / L, s * (y1 - y0) / L)
        lay = []
        for r in range(rows - 1, -1, -1):
            t = r / rows
            shift = 0.5 if r % 2 else 0.0
            lay.append([((-w + (i + 0.5 + shift) * 2 * w / n, y1 + (y0 - y1) * t - sag * math.sin(t * PI) + 0.012, s * d * t), (1, 0, 0), down, normal, w / n, L / rows * 1.42) for i in range(n - (1 if shift else 0))])
        out += [tiles(lay, c, seed), P(tuple(rgb(c) * 0.62), 24).add(box((0, (y0 + y1) / 2 - 0.040, s * d / 2), (w * 0.985, 0.018, L / 2 + 0.02), 0.01, (s * math.atan2(y1 - y0, d), 0, 0)))]
    ridge = P(edge or tuple(rgb(c) * 0.90), 150).add(path([(-w - 0.04, y1 + 0.050, 0), (-w * 0.5, y1 + 0.022, 0), (0, y1 + 0.012, 0), (w * 0.5, y1 + 0.022, 0), (w + 0.04, y1 + 0.050, 0)], [0.062, 0.058, 0.056, 0.058, 0.062]))
    return [*out, ridge, *[_slant(s, z, w, d, y0, y1) for s in SIDES for z in SIDES]]


def _slant(s, z, w, d, y0, y1):
    L = math.hypot(y1 - y0, d)
    return P(WOOD2, 50).add(box((s * w, (y0 + y1) / 2 - 0.030, z * d / 2), (0.032, 0.040, L / 2 + 0.03), 0.014, (z * math.atan2(y1 - y0, d), 0, 0)))


def gable(c, w, d, y0, y1, thick=0.0, tris=80):
    """The triangle of wall under a gable roof, on both ends."""
    def f(p):
        t = np.clip((p[..., 1] - y0) / (y1 - y0), 0, 1)
        return np.maximum(np.maximum(np.abs(p[..., 2]) - d * (1 - t), np.abs(p[..., 0]) - w), np.maximum(y0 - p[..., 1], p[..., 1] - y1)) * 0.75
    return P(c, tris, shade=(0.9, 1.04)).add(Prim(f, (-w, y0, -d), (w, y1, d), 0.08))


def cone_roof(c, at, r, h, flag=True, rows=6):
    """A pointed tower roof with rows of round tiles and a flag: the red roofs of the castle in the loading picture."""
    x, y, z = at
    L = math.hypot(r, h)
    lay = []
    for j in range(rows - 1, -1, -1):
        t = (j + 1) / rows  # 0 at the point, 1 at the rim
        n = max(6, int(round(2 * PI * r * t / 0.17)))
        top = j / rows
        row = []
        for i in range(n):
            a = (i + 0.5 * (j % 2)) * 2 * PI / n
            o = v3(math.sin(a), 0, math.cos(a))
            row.append((v3(x, y + h * (1 - top), z) + o * r * top, (math.cos(a), 0, -math.sin(a)), o * (r / L) + v3(0, -h / L, 0), o * (h / L) + v3(0, r / L, 0), PI * r * t / n * 1.08, L / rows * 1.34))
        lay.append(row)
    p = tiles(lay, c, int(h * 100))
    out = [P(tuple(rgb(c) * 0.70), 90).add(cyl((x, y + h / 2, z), r * 0.985, h / 2, 0.004, top=0.012))]
    out += [p, P(GOLD, 50).add(ell((x, y + h + 0.01, z), 0.045))]
    if flag:
        out += [P(WOOD2, 24).add(cap((x, y + h, z), (x, y + h + 0.36, z), 0.012)), P('#ffd257', 60).add(path([(x + 0.01, y + h + 0.29, z), (x + 0.13, y + h + 0.30, z + 0.02), (x + 0.26, y + h + 0.27, z)], [0.070, 0.055, 0.012], flat=((0, 0, 1), 0.18)))]
    return out


def tower(at, r, h, roof='#e0606a', roof_h=None, c='#fbf0de', windows=2, flag=True):
    x, y, z = at
    out = [P(c, 200, shade=(0.80, 1.05)).add(cyl((x, y + h / 2, z), r, h / 2, 0.02, top=r * 0.93)), P(STONE, 160).add(cyl((x, y + 0.06, z), r * 1.10, 0.08, 0.03)), P('#efd9b8', 150).add(cyl((x, y + h - 0.02, z), r * 1.14, 0.060, 0.025))]
    out += [P('#efd9b8', 24).add(box((x + math.sin(a) * r * 1.05, y + h - 0.12, z + math.cos(a) * r * 1.05), (0.035, 0.05, 0.045), 0.012, (0, a, 0))) for a in np.arange(8) * PI / 4]
    out += [P(STONE2, 20, shade=None).add(box((x + math.sin(a) * r * 0.985, y + hh, z + math.cos(a) * r * 0.985), (0.050, 0.026, 0.012), 0.010, (0, a, 0))) for a, hh in ((0.7, h * 0.28), (-0.8, h * 0.55), (0.9, h * 0.72), (-0.6, h * 0.18), (2.4, h * 0.4), (3.6, h * 0.6))]
    for i in range(windows):
        yy = y + h * (0.42 + 0.30 * i)
        out += [P(WOOD2, 60).add(cap((x, yy - 0.05, z + r * 0.965), (x, yy + 0.06, z + r * 0.960), 0.070)), P('#ffe39a', 40, glow=1, shade=None).add(cap((x, yy - 0.05, z + r * 0.965 + 0.024), (x, yy + 0.06, z + r * 0.960 + 0.024), 0.050))]
    return out + cone_roof(roof, (x, y + h + 0.03, z), r * 1.36, roof_h or r * 2.5, flag=flag)


def bricks(pts, half_=(0.055, 0.030, 0.012), c=STONE2):
    return [P(c, 20, shade=None).add(box(p, half_, 0.010)) for p in pts]


def house_a():
    """A storybook cottage: cream walls, timber beams, a red tiled roof and flowers at the windows."""
    w, d, h = 0.74, 0.62, 0.72
    out = [wall(STONE, (0, 0.08, 0), (w + 0.045, 0.10, d + 0.045), 160, 0.04), wall(PLASTER, (0, h / 2 + 0.12, 0), (w, h / 2, d)), gable(PLASTER, w - 0.015, d, h + 0.10, h + 0.64)]
    out += [beam((s * w, 0.14, z * d), (s * w, h + 0.12, z * d), 0.045) for s in SIDES for z in SIDES] + [beam((-w, h + 0.10, z * (d + 0.005)), (w, h + 0.10, z * (d + 0.005)), 0.040) for z in SIDES]
    out += [beam((-0.27, 0.16, d), (-0.27, h + 0.10, d), 0.028), beam((0.27, 0.16, d), (0.27, h + 0.10, d), 0.028), beam((0.29, 0.20, d), (w - 0.03, 0.42, d), 0.024), beam((-0.29, 0.20, d), (-w + 0.03, 0.42, d), 0.024)]
    out += [*door(0, 0.11, d + 0.012, 0.165, 0.50), *window(0.50, 0.60, d + 0.014, 0.105, 0.12), *window(-0.50, 0.60, d + 0.014, 0.105, 0.12)]
    out += tiled_roof('#d9584c', w + 0.16, d + 0.24, h + 0.02, h + 0.80, 1)
    out += [P(STONE, 130, shade=(0.8, 1.08)).add(box((0.46, h + 0.72, -0.24), (0.11, 0.36, 0.11), 0.03)).lumps(noise(0.012, 16, 2)), P(STONE2, 80).add(box((0.46, h + 1.08, -0.24), (0.14, 0.045, 0.14), 0.02))]
    out += bricks([(-0.62, 0.09, d + 0.045), (-0.36, 0.05, d + 0.045), (0.40, 0.10, d + 0.045), (0.66, 0.05, d + 0.045)])
    # A dormer over the door.
    out += [wall(PLASTER, (0, h + 0.36, d - 0.05), (0.19, 0.17, 0.20), 90), *window(0, h + 0.36, d + 0.155, 0.075, 0.085, False)]
    dorm = tiled_roof('#d9584c', 0.20, 0.27, h + 0.42, h + 0.70, 3, 2, 0.0)
    return out + [_turned(p, (0, 0, d + 0.02)) for p in dorm] + [*flower_clump((-0.86, 0, 0.72), 4, 0.12), *flower_clump((0.86, 0, 0.70), 4, 0.12, seed=5)]


def _turned(piece, at):
    if isinstance(piece, Flat):
        m = euler((0, PI / 2, 0))
        v, n, f, c = piece.data
        return Flat(v @ m.T + v3(at), n @ m.T, f, c)
    """A piece turned a quarter round the y axis and moved: ridges along x become ridges along z."""
    m = euler((0, PI / 2, 0))
    old_mesh, old_paint = piece.mesh, piece.paint

    def mesh():
        v, n, f = old_mesh()
        piece._local = (v, n)
        return (v @ m.T + v3(at)).astype(F), (n @ m.T).astype(F), f
    piece.mesh = mesh
    piece.paint = lambda v, n: old_paint(*piece._local)
    return piece


def house_b():
    """The blue-roofed house with a round tower."""
    w, d, h = 0.60, 0.58, 0.78
    main = [wall(STONE, (0, 0.08, 0), (w + 0.045, 0.10, d + 0.045), 160, 0.04), wall('#fff4e2', (0, h / 2 + 0.12, 0), (w, h / 2, d)), gable('#fff4e2', w - 0.015, d, h + 0.10, h + 0.62)]
    main += [beam((s * w, 0.14, z * d), (s * w, h + 0.12, z * d), 0.043) for s in SIDES for z in SIDES] + [beam((-w, h + 0.10, z * (d + 0.005)), (w, h + 0.10, z * (d + 0.005)), 0.038) for z in SIDES]
    main += [*door(-0.18, 0.11, d + 0.012, 0.155, 0.48, '#5b8fc0'), *window(0.30, 0.62, d + 0.014, 0.115, 0.125), beam((0.06, 0.16, d), (0.06, h + 0.10, d), 0.026)]
    main += tiled_roof('#5b86c9', w + 0.15, d + 0.23, h + 0.02, h + 0.78, 2)
    main = [_moved(p, (-0.22, 0, 0)) for p in main]
    return main + tower((0.62, 0, 0.18), 0.32, 1.28, '#5b86c9', 0.86, '#fff4e2', 2) + [*flower_clump((-0.92, 0, 0.72), 4, 0.12), *flower_clump((0.16, 0, 0.78), 3, 0.08, seed=8)]


def _moved(piece, at):
    if isinstance(piece, Flat):
        v, n, f, c = piece.data
        return Flat(v + v3(at), n, f, c)
    old_mesh, old_paint = piece.mesh, piece.paint

    def mesh():
        v, n, f = old_mesh()
        piece._local = (v, n)
        return (v + v3(at)).astype(F), n, f
    piece.mesh = mesh
    piece.paint = lambda v, n: old_paint(*piece._local)
    return piece


def kampung_house():
    """Rumah kampung: timber walls on stilts, a steep roof with crossed gable horns, carved panels and front steps."""
    w, d, y0, h = 0.80, 0.58, 0.52, 0.66
    out = [P(STONE, 40).add(cyl((x, 0.05, z), 0.095, 0.06, 0.02)) for x in (-0.70, 0, 0.70) for z in (-0.48, 0.48)] + [P(WOOD2, 60).add(cyl((x, 0.30, z), 0.060, 0.26, 0.012)) for x in (-0.70, 0, 0.70) for z in (-0.48, 0.48)]
    out += [P(WOOD, 90).add(box((0, y0, 0.05), (w + 0.12, 0.045, d + 0.17), 0.018))]
    planks = P(lambda v, n: np.repeat(rgb('#c9925c')[None], len(v), 0) * (0.93 + 0.09 * np.sin(np.floor((v[:, 0] + v[:, 2]) * 9.5) * 2.7))[:, None], 520, shade=(0.84, 1.05)).add(box((0, y0 + h / 2 + 0.04, 0), (w, h / 2, d), 0.02))
    planks.cut(*[box((x, y0 + h / 2 + 0.05, z * d), (0.008, h / 2 - 0.02, 0.012), 0.004) for x in np.arange(-0.7, 0.71, 0.1) for z in SIDES], k=0.002)
    out += [planks, gable('#b87f4c', w - 0.015, d, y0 + h, y0 + h + 0.66), *[beam((s * w, y0 + 0.04, z * d), (s * w, y0 + h + 0.05, z * d), 0.042) for s in SIDES for z in SIDES]]
    out += [*door(0, y0 + 0.045, d + 0.012, 0.155, 0.46, '#8f5530'), *window(0.50, y0 + 0.38, d + 0.014, 0.115, 0.125), *window(-0.50, y0 + 0.38, d + 0.014, 0.115, 0.125)]
    out += tiled_roof('#a34a3c', w + 0.17, d + 0.27, y0 + h - 0.05, y0 + h + 0.80, 5)
    ry = y0 + h + 0.80
    out += [P(GOLD, 60).add(path([(s * (w + 0.18), ry - 0.05, -z * 0.03), (s * (w + 0.18), ry + 0.10, z * 0.06), (s * (w + 0.19), ry + 0.24, z * 0.15)], [0.030, 0.028, 0.012], flat=((1, 0, 0), 0.7))) for s in SIDES for z in SIDES]
    out += [P('#f0c27a', 40).add(*[ell((x, y0 + h - 0.115, d + 0.29), (0.050, 0.055, 0.018)) for x in np.arange(-0.9, 0.91, 0.15)], k=0.004)]
    out[-1].tris = 260
    out += [P(WOOD3, 60).add(box((0, y, z), (0.21, 0.032, 0.075), 0.016)) for y, z in ((0.40, 0.84), (0.25, 0.94), (0.10, 1.04))] + [beam((s * 0.22, 0.02, 1.08), (s * 0.22, 0.46, 0.76), 0.026) for s in SIDES]
    out += [*[beam((s * 0.86, y0 + 0.02, d + 0.18), (s * 0.86, y0 + 0.24, d + 0.18), 0.026) for s in SIDES], *[beam((s * 0.86, y0 + 0.22, d + 0.18), (s * 0.27, y0 + 0.22, d + 0.18), 0.020) for s in SIDES], *[beam((s * x, y0 + 0.02, d + 0.18), (s * x, y0 + 0.22, d + 0.18), 0.014, tris=24) for s in SIDES for x in (0.41, 0.56, 0.71)]]
    pot = [P('#c8693f', 90).add(ell((0.98, 0.10, 0.86), (0.095, 0.10, 0.095))).cut(half((0, 1, 0), (0, 0.17, 0))), *foliage([((0.98, 0.26, 0.86), (0.14, 0.12, 0.14))], 40, 0.13, 9, blossoms=('#ff8f6b', 4))]
    return out + pot


def fence():
    """Chunky posts and rails, like the ones on the hill in the loading picture. Runs along x."""
    out = []
    for x in (-0.44, 0.10):
        out += [P(WOOD, 90, shade=(0.72, 1.12)).add(cyl((x, 0.26, 0), 0.075, 0.27, 0.02, top=0.068)).lumps(noise(0.010, 16, 3)), P(WOOD3, 40).add(cyl((x, 0.535, 0), 0.072, 0.018, 0.012))]
    out += [P(WOOD3, 70, shade=(0.8, 1.08)).add(path([(-0.54, y, 0.02), (0.0, y + 0.018 * s, 0.03), (0.54, y, 0.02)], [0.040, 0.036, 0.040], flat=((0, 0, 1), 0.7))) for y, s in ((0.40, 1), (0.20, -1))]
    return out + [P('#e8c98c', 40).add(torus((x, 0.40, 0), 0.080, 0.016)) for x in (-0.44, 0.10)]


def well():
    ring = P(STONE, 420, shade=(0.72, 1.10)).add(*[box((math.sin(a) * 0.33, y, math.cos(a) * 0.33), (0.098, 0.062, 0.070), 0.030, (0, a, 0)) for j, y in enumerate((0.07, 0.20, 0.33)) for a in (np.arange(9) + 0.5 * (j % 2)) * 2 * PI / 9], k=0.004)
    return [ring, P('#59b9ee', 60, shade=None).add(cyl((0, 0.29, 0), 0.27, 0.012, 0.006)), *[beam((s * 0.34, 0.30, 0), (s * 0.34, 1.02, 0), 0.036) for s in SIDES], P(WOOD3, 70).add(cap((-0.36, 0.84, 0), (0.36, 0.84, 0), 0.045)), P('#e8c98c', 40).add(torus((0, 0.84, 0), 0.052, 0.022, (0, 0, PI / 2))),
            P('#e8c98c', 24).add(cap((0, 0.80, 0.03), (0, 0.60, 0.03), 0.011)), P(WOOD, 90).add(cyl((0, 0.53, 0.03), 0.070, 0.070, 0.012, top=0.085)), P('#8d99b3', 40).add(torus((0, 0.57, 0.03), 0.080, 0.010)), *tiled_roof('#d9584c', 0.46, 0.36, 0.96, 1.28, 4, 3, 0.0)]


def signpost():
    boards = []
    for y, c, r, s in ((1.18, '#d8a86c', 0.30, 1), (0.94, '#c18f5e', -0.35, -1), (0.70, '#d8a86c', 0.75, 1)):
        m = euler((0, r, 0))
        pts = [m @ v3(q, 0, 0.055) + v3(0, y, 0) for q in (-0.30 * s, 0.22 * s, 0.40 * s)]
        boards += [P(c, 90, shade=(0.82, 1.08)).add(box(m @ v3(-0.02 * s, 0, 0.055) + v3(0, y, 0), (0.30, 0.080, 0.020), 0.016, (0, r, 0)), path([m @ v3(0.24 * s, 0, 0.055) + v3(0, y, 0), m @ v3(0.40 * s, 0, 0.055) + v3(0, y, 0)], [0.085, 0.012], flat=(m @ v3(0, 0, 1), 0.24)), k=0.0),
                   *[P('#6b4226', 20, shade=None).add(cap(m @ v3(a * s, dy, 0.080) + v3(0, y, 0), m @ v3(b * s, dy, 0.080) + v3(0, y, 0), 0.010)) for a, b, dy in ((-0.20, 0.12, 0.020), (-0.20, 0.04, -0.028))]]
    return [P(WOOD, 110, shade=(0.72, 1.1)).add(cyl((0, 0.66, 0), 0.060, 0.68, 0.02, top=0.052)).lumps(noise(0.008, 14, 5)), P(WOOD3, 40).add(cyl((0, 1.36, 0), 0.058, 0.02, 0.012)), *boards, *leafy_foot()]


def leafy_foot():
    return [blades((0, 0, 0), 9, 0.20, 0.24, 7).untint2('#6fbf4a'), *flower_clump((0.10, 0, 0.10), 2, 0.08)]


def _untint2(self, c):
    v, n, f, col = self.data
    self.data = (v, n, f, np.clip(col * rgb(c) * 1.15, 0, 1))
    self.tint = False
    return self


Flat.untint2 = _untint2


def stall():
    stripes = [P(c, 80, shade=(0.86, 1.05)).add(path([(x, 1.42, -0.32), (x, 1.40, 0.05), (x, 1.24, 0.42)], [0.078, 0.080, 0.080], flat=((0, 1, 0.25), 0.26)), ell((x, 1.215, 0.435), (0.078, 0.060, 0.022)), k=0.01) for x, c in zip(np.arange(-3, 4) * 0.152, ('#e2503f', '#fff6e8') * 4)]
    fruit = [P(c, 40).add(ell(p, r)) for p, r, c in (((-0.34, 0.72, 0.10), 0.066, '#e2503f'), ((-0.24, 0.72, 0.04), 0.066, '#e2503f'), ((-0.29, 0.79, 0.06), 0.060, '#f06a4f'), ((-0.06, 0.72, 0.10), 0.066, '#f7a43a'), ((0.04, 0.72, 0.05), 0.066, '#f7a43a'), ((-0.01, 0.79, 0.07), 0.060, '#ffc24d'), ((0.22, 0.73, 0.09), 0.078, '#86c44f'), ((0.35, 0.73, 0.05), 0.078, '#86c44f'), ((0.28, 0.80, 0.02), 0.062, '#a7dd62'))]
    out = [*[beam((s * 0.48, 0.0, z), (s * 0.48, 1.40 if z < 0 else 1.22, z), 0.032) for s in SIDES for z in (-0.27, 0.27)], P(WOOD3, 70).add(box((0, 0.63, 0), (0.54, 0.035, 0.32), 0.016)), P('#b8784a', 110, shade=(0.8, 1.05)).add(box((0, 0.36, 0.26), (0.46, 0.24, 0.022), 0.012)), *[P(WOOD2, 30).add(box((x, 0.36, 0.285), (0.012, 0.22, 0.008), 0.004)) for x in (-0.23, 0, 0.23)]]
    lamps = [q for s, c in ((-1, '#ff8a4c'), (1, '#ffd257')) for q in (P(WOOD2, 20).add(cap((s * 0.50, 1.22, 0.36), (s * 0.50, 1.10, 0.36), 0.010)), P(c, 80, glow=1).add(ell((s * 0.50, 1.00, 0.36), (0.082, 0.095, 0.082))), *[P(GOLD, 30).add(cyl((s * 0.50, y, 0.36), 0.042, 0.012, 0.005)) for y in (1.09, 0.91)])]
    return out + stripes + fruit + lamps


def pillar():
    body = P('#d9d3e3', 260, shade=(0.76, 1.08)).add(cyl((0, 0.92, 0), 0.215, 0.76, 0.03, top=0.195)).cut(*[cap((math.sin(a) * 0.235, 0.28, math.cos(a) * 0.235), (math.sin(a) * 0.220, 1.58, math.cos(a) * 0.220), 0.032) for a in np.arange(8) * PI / 4], k=0.012)
    return [P(STONE, 90, shade=(0.78, 1.06)).add(box((0, 0.08, 0), (0.34, 0.085, 0.34), 0.03)), body, P(STONE, 90).add(box((0, 1.76, 0), (0.31, 0.075, 0.31), 0.03)), P(GOLD, 90).add(torus((0, 1.64, 0), 0.205, 0.024)), gem_at('#6fd4ff', (0, 2.02, 0), 0.10, 0.16)] + [on(body, '#7cba4c', ell((0.12, 0.20, 0.14), (0.16, 0.14, 0.14)), grow=0.014, tris=70)]


def sundial():
    return [P(STONE, 130, shade=(0.76, 1.06)).add(cyl((0, 0.13, 0), 0.40, 0.14, 0.04)), P('#efe6d6', 110).add(cyl((0, 0.30, 0), 0.34, 0.045, 0.02)), P(GOLD, 130).add(torus((0, 0.335, 0), 0.310, 0.016)), P(GOLD, 60).add(path([(0, 0.34, -0.20), (0, 0.62, 0.10)], [0.10, 0.012], flat=((1, 0, 0), 0.16))), *[P('#8a6a4d', 20, shade=None).add(ell((math.sin(a) * 0.245, 0.348, math.cos(a) * 0.245), (0.022, 0.008, 0.022))) for a in np.arange(12) * PI / 6]]


def abacus_gate():
    beads = ('#e2503f', '#f5b93c', '#5b9fd0', '#7cba4c')
    out = [q for s in SIDES for q in (P(STONE, 200, shade=(0.72, 1.10)).add(box((s * 1.05, 1.08, 0), (0.20, 1.10, 0.21), 0.05)).lumps(noise(0.018, 7, 4 + s)), P(STONE2, 90).add(box((s * 1.05, 0.10, 0), (0.27, 0.11, 0.28), 0.04)))]
    out += [P(STONE, 160, shade=(0.8, 1.1)).add(box((0, 2.32, 0), (1.34, 0.15, 0.24), 0.05)).lumps(noise(0.014, 8, 9)), P(STONE2, 110).add(box((0, 2.50, 0), (1.46, 0.055, 0.29), 0.03)), gem_at('#6fd4ff', (0, 2.74, 0), 0.12, 0.20)]
    for r, y in enumerate((1.58, 1.84, 2.08)):
        out += [P(WOOD2, 40).add(cap((-0.86, y, 0), (0.86, y, 0), 0.022)), *[P(beads[(i + r) % 4], 60).add(ell((-0.60 + i * 0.30 + (r % 2) * 0.10, y, 0), (0.095, 0.088, 0.105))) for i in range(5)]]
    return out


def crystal_spire(h=2.05, c='#8f86c9'):
    """Technology City's data tower: dark stone wrapped round a column of light."""
    out = [P('#5a5486', 130, shade=(0.8, 1.05)).add(cyl((0, 0.10, 0), 0.43, 0.11, 0.04))]
    out += [P(c, 150, shade=(0.74, 1.12)).add(box((s * 0.27, h / 2 + 0.10, z * 0.27), (0.110, h / 2, 0.110), 0.035)) for s in SIDES for z in SIDES]
    out += [P('#6b63a6', 110).add(box((0, y, 0), (0.40, 0.050, 0.40), 0.03)) for y in (0.70, 1.32, h + 0.08)]
    out += [P('#62e6ff', 60, glow=1, shade=None).add(cyl((0, h / 2 + 0.12, 0), 0.20, h / 2 - 0.05, 0.02)), *[P(('#ffd257', '#ff7fc4', '#7dffcf')[i % 3], 24, glow=1, shade=None).add(box((s * 0.27, y, 0.385), (0.045, 0.024, 0.010), 0.008)) for i, (s, y) in enumerate(((1, 0.45), (-1, 0.52), (1, 0.98), (-1, 1.05), (1, 1.58), (-1, 1.66)))]]
    return out + [gem_at('#62e6ff', (0, h + 0.36, 0), 0.13, 0.22)]


def lamp(c='#62e6ff', post='#6b63a6'):
    return [P(post, 70).add(cyl((0, 0.07, 0), 0.15, 0.075, 0.03, top=0.11)), P(post, 70).add(path([(0, 0.10, 0), (0, 1.35, 0), (0.02, 1.62, 0), (0.17, 1.76, 0), (0.30, 1.70, 0)], [0.045, 0.036, 0.034, 0.030, 0.024])), P(GOLD, 50).add(cyl((0.30, 1.655, 0), 0.090, 0.022, 0.012, top=0.05)), P(c, 90, glow=1).add(ell((0.30, 1.52, 0), (0.095, 0.115, 0.095))), P(GOLD, 40).add(cyl((0.30, 1.405, 0), 0.050, 0.018, 0.008))]


def robot_statue():
    from creatures import bytebot
    m = bytebot()
    out = [P(STONE, 130, shade=(0.78, 1.06)).add(box((0, 0.14, 0), (0.46, 0.15, 0.46), 0.05)), P(STONE2, 90).add(box((0, 0.33, 0), (0.38, 0.06, 0.38), 0.03))]
    for part in m.parts.values():
        out += [_scaled(p, 1.25, (0, 0.36, 0)) for p in part]
    return out + [P('#6ff5ff', 60, glow=1, shade=None).add(*[cap((s * 0.135, 0.36 + 0.965, 0.318), (s * 0.135, 0.36 + 1.045, 0.318), 0.040) for s in SIDES], k=0.0), P('#6ff5ff', 40, glow=1, shade=None).add(path(bend((-0.06, 1.235, 0.320), (0, 1.195, 0.322), (0.06, 1.235, 0.320), 5), [0.012] * 5))]


def _scaled(piece, s, at):
    old_mesh, old_paint = piece.mesh, piece.paint

    def mesh():
        v, n, f = old_mesh()
        piece._local = (v, n)
        return (v * s + v3(at)).astype(F), n, f
    piece.mesh = mesh
    piece.paint = lambda v, n: old_paint(*piece._local)
    return piece


def light_tree():
    """A tree of Technology City: a silver trunk with leaves of light."""
    return [trunk([(0, 0, 0), (0.04, 0.4, 0), (-0.02, 0.85, 0)], [0.10, 0.08, 0.06], '#8f86c9', 130, 0.18), *foliage([((0, 1.35, 0), (0.42, 0.42, 0.40)), ((0.24, 1.10, 0.08), (0.25, 0.22, 0.24)), ((-0.25, 1.12, 0.02), (0.25, 0.22, 0.24))], 300, 0.195, 11, ('#2f7fae', '#4fd6d6', '#c8fff0')), *[gem_at(c, p, 0.045, 0.070, 50) for c, p in (('#ff7fc4', (0.30, 1.52, 0.24)), ('#ffd257', (-0.30, 1.42, 0.26)), ('#7dffcf', (0.04, 1.78, 0.14)))]]


def portal():
    """The magic gate of the loading picture, now the door to Cyber HQ: a stone arch round a pool of light, under an open book."""
    rng = np.random.default_rng(3)
    arch = P(STONE, 1500, shade=(0.72, 1.12))
    for s in SIDES:
        for i, y in enumerate((0.20, 0.52, 0.84, 1.16)):
            arch.add(box((s * (0.98 + rng.uniform(-0.02, 0.02)), y, 0), (0.25, 0.165, 0.30), 0.05, (0, rng.uniform(-0.05, 0.05), 0)), k=0.004)
        arch.add(box((s * 1.28, 0.34, 0.02), (0.20, 0.34, 0.26), 0.06), box((s * 1.26, 0.86, 0.0), (0.16, 0.20, 0.22), 0.05), k=0.004)
    for a in np.linspace(-1.32, 1.32, 9):
        arch.add(box((math.sin(a) * 0.98, 1.28 + math.cos(a) * 0.92, 0), (0.175, 0.24, 0.29), 0.05, (0, 0, -a)), k=0.004)
    arch.lumps(noise(0.014, 9, 5))
    glow_ = P('#8fe9ff', 160, glow=1, shade=None).add(box((0, 0.66, -0.02), (0.76, 0.62, 0.020), 0.01), cyl((0, 1.26, -0.02), 0.76, 0.020, 0.01, (PI / 2, 0, 0)), k=0.0)
    swirls = [P(c, 200, glow=1, shade=None).add(torus((0, 1.12, 0.008), r, 0.016, (PI / 2, 0, 0))) for c, r in (('#ffffff', 0.52), ('#4fbdf5', 0.40), ('#ffffff', 0.26), ('#4fbdf5', 0.14))] + [star('#ffffff', (0, 1.12, 0.012), 0.24, 0.010, 90, None, None, 4)]
    for sw in swirls:
        sw.glow, sw.shade = 1, None
    steps_ = [P('#c9c4d6', 130, shade=(0.8, 1.05)).add(box((0, 0.045, 0.48), (1.02, 0.055, 0.24), 0.03)), P(STONE, 130).add(box((0, 0.03, 0.72), (1.24, 0.040, 0.22), 0.03))]
    crown = [P('#c9c4d6', 200, shade=(0.8, 1.08)).add(box((0, 2.42, 0.02), (0.30, 0.20, 0.32), 0.06, (0, 0, 0))), gem_at('#6fd4ff', (0, 2.42, 0.36), 0.095, 0.145), P(GOLD, 120).add(torus((0, 2.42, 0.345), 0.150, 0.018, (PI / 2, 0, 0)))]
    pages = []
    for s in SIDES:
        r = (0.45, 0, s * 0.26)
        pages += [P('#3f6fb5', 90).add(box((s * 0.27, 2.78, 0.02), (0.28, 0.026, 0.22), 0.02, r)), P('#fff6e0', 90, shade=(0.9, 1.04)).add(box((s * 0.26, 2.825, 0.04), (0.26, 0.030, 0.20), 0.02, r))]
    moss = [on(arch, '#7cba4c', ell((-1.15, 1.10, 0.1), (0.30, 0.13, 0.40)), ell((1.28, 1.08, 0.1), (0.25, 0.10, 0.40)), ell((-0.62, 2.12, 0.05), (0.32, 0.13, 0.40)), ell((1.28, 0.70, 0.12), (0.26, 0.08, 0.35)), grow=0.020, tris=360)]
    vines = [p for x, y, z, sd in ((-1.30, 1.10, 0.18, 1), (1.36, 0.72, 0.22, 2), (-0.72, 2.20, 0.12, 3)) for p in foliage([((x, y, z), (0.17, 0.11, 0.14))], 40, 0.15, 20 + sd, blossoms=('#ff9fbd', 3))]
    return [glow_, *swirls, arch, *steps_, *crown, *pages, *moss, *vines, *flower_clump((-1.30, 0, 0.55), 5, 0.16), *flower_clump((1.30, 0, 0.58), 5, 0.16, seed=6)]


def library_tower():
    return tower((0, 0, 0), 0.40, 2.35, '#e0606a', 1.05, windows=2)


def castle_hall():
    """The hall of the Language Kingdom, a small copy of the castle in the loading picture."""
    out = [wall('#fbf0de', (0, 0.62, 0), (0.98, 0.62, 0.82), 200, 0.04), P(STONE, 160, shade=(0.8, 1.06)).add(box((0, 0.10, 0), (1.05, 0.12, 0.89), 0.04)), P('#efd9b8', 120).add(box((0, 1.25, 0), (1.03, 0.055, 0.87), 0.025))]
    out += [P('#efd9b8', 30).add(box((x, 1.36, z), (0.075, 0.075, 0.055), 0.02)) for x in np.arange(-0.84, 0.85, 0.28) for z in (0.82, -0.82)]
    out += [*door(0, 0.14, 0.835, 0.26, 0.72, '#8f5530'), *window(0.62, 0.74, 0.835, 0.10, 0.15), *window(-0.62, 0.74, 0.835, 0.10, 0.15)]
    out += [P('#e0606a', 110).add(path([(s * 0.42, 1.18, 0.86), (s * 0.42, 0.80, 0.87), (s * 0.42, 0.62, 0.87)], [0.085, 0.085, 0.02], flat=((0, 0, 1), 0.20))) for s in SIDES] + [star(GOLD, (s * 0.42, 0.98, 0.885), 0.050, 0.008, 50) for s in SIDES]
    out += [q for s in SIDES for q in tower((s * 1.05, 0, 0.72), 0.28, 1.62, '#e0606a', 0.82, windows=2)] + [q for s in SIDES for q in tower((s * 1.02, 0, -0.72), 0.26, 1.95, '#e0606a', 0.82, windows=0, flag=False)]
    return out + tower((0, 1.0, -0.30), 0.44, 1.35, '#e0606a', 1.15, windows=2)


def scroll_tree():
    roll = lambda p, r, ry: [P('#fff3d8', 90).add(cyl(p, 0.062, 0.22, 0.02, (0, ry, PI / 2))), P(RED, 40).add(torus(p, 0.064, 0.013, (0, ry, PI / 2)))]
    return [trunk([(0, 0, 0), (0.03, 0.35, 0), (0.0, 0.75, 0.02), (0.02, 1.0, 0)], [0.125, 0.10, 0.085, 0.06], roots=0.22), *foliage([((0, 1.38, 0), (0.46, 0.38, 0.44)), ((0.30, 1.16, 0.10), (0.28, 0.23, 0.27)), ((-0.30, 1.18, 0.02), (0.28, 0.23, 0.27))], 350, 0.21, 12), *roll((0.12, 1.06, 0.42), 0, 0.3), *roll((-0.26, 1.42, 0.40), 0, -0.4), *roll((0.34, 1.52, 0.28), 0, 0.7)]


def letter_block():
    def block(at, h, c, ch, r):
        m = euler((0, r, 0))
        return [P(c, 130, shade=(0.8, 1.08)).add(box(at, (h, h, h), h * 0.24, (0, r, 0))), P('#fff6e0', 60).add(box(v3(at) + m @ v3(0, 0, h * 0.93), (h * 0.70, h * 0.70, h * 0.10), h * 0.08, (0, r, 0))), *letters(ch, v3(at) + m @ v3(0, 0, h * 1.03), h * 0.72, c, (0, r, 0))]
    return block((-0.02, 0.27, 0), 0.27, '#f5b93c', 'A', 0.1) + block((0.04, 0.72, 0.02), 0.19, '#e2503f', 'B', -0.35)


# ---- Things to gather, and camp ----------------------------------------------------------------------------------------
def chest(lid=False):
    if lid:
        return [P(WOOD, 200, shade=(0.8, 1.1)).add(cyl((0, 0, 0.21), 0.205, 0.30, 0.03, (0, 0, PI / 2))).cut(half((0, -1, 0), (0, 0, 0)), k=0.01), *[P(GOLD, 90).add(cyl((x, 0, 0.21), 0.218, 0.030, 0.012, (0, 0, PI / 2))).cut(half((0, -1, 0), (0, 0, 0)), k=0.005) for x in (-0.22, 0.22)], P(GOLD, 60).add(box((0, 0.0, 0.43), (0.055, 0.070, 0.022), 0.014)), P(INK, 24, shade=None).add(ell((0, -0.01, 0.452), 0.016))]
    return [P(WOOD, 130, shade=(0.76, 1.08)).add(box((0, 0.20, 0), (0.30, 0.20, 0.205), 0.03)), *[P(GOLD, 80).add(box((x, 0.20, 0), (0.032, 0.207, 0.213), 0.014)) for x in (-0.22, 0.22)], P(GOLD, 80).add(box((0, 0.385, 0), (0.308, 0.022, 0.212), 0.010)), P('#ffd257', 40, glow=1, shade=None).add(box((0, 0.392, 0), (0.26, 0.020, 0.165), 0.01))]


def ore(c='#f5b93c'):
    r = P(STONE, 260, shade=(0.70, 1.12)).add(box((0, 0.24, 0), (0.33, 0.28, 0.29), 0.12, (0, 0.4, 0.1)), box((0.18, 0.14, 0.18), (0.18, 0.17, 0.16), 0.08, (0, 0.9, 0)), k=0.03).lumps(noise(0.045, 7.0, 13)).cut(half((0, -1, 0), (0, 0, 0)), k=0.02)
    return [r, *[gem_at(c, p, 0.062, 0.082, 40) for p in ((-0.14, 0.44, 0.20), (0.12, 0.30, 0.33), (-0.26, 0.24, 0.20), (0.05, 0.53, 0.05))]]


def crystals(c='#7fd8ff', c2='#c8b6ff'):
    def shard(at, tip, r, col):
        return P(col, 60, glow=1, shade=(0.8, 1.15)).add(path([at, v3(at) * 0.35 + v3(tip) * 0.65, tip], [r, r * 0.9, 0.01]))
    return [P(STONE, 130, shade=(0.72, 1.06)).add(ell((0, 0.05, 0), (0.34, 0.13, 0.30))).lumps(noise(0.03, 9, 3)).cut(half((0, -1, 0), (0, 0, 0)), k=0.02), shard((0, 0.05, 0), (0.03, 0.80, 0), 0.115, c), shard((0.12, 0.05, 0.05), (0.31, 0.52, 0.12), 0.085, c2), shard((-0.12, 0.05, 0.03), (-0.29, 0.58, 0.07), 0.090, c2), shard((0.02, 0.05, 0.14), (0.08, 0.40, 0.29), 0.070, c), shard((-0.05, 0.05, -0.12), (-0.13, 0.46, -0.24), 0.075, c)]


def fruit_tree():
    """The tree you can harvest: rounder, and full of oranges, so players see at once that it is ripe."""
    out = [trunk([(0, 0, 0), (0.02, 0.3, 0), (0.0, 0.62, 0.01), (0.01, 0.85, 0)], [0.125, 0.10, 0.085, 0.06], roots=0.22), *foliage([((0, 1.16, 0), (0.44, 0.38, 0.42)), ((0.24, 0.98, 0.12), (0.27, 0.23, 0.26)), ((-0.26, 1.00, 0.04), (0.27, 0.23, 0.26))], 290, 0.19, 21)]
    return out + [q for x, y, z in ((0.28, 1.06, 0.36), (-0.14, 1.28, 0.36), (-0.40, 1.02, 0.18), (0.10, 0.92, 0.42), (0.40, 1.24, 0.10), (-0.10, 1.10, -0.44), (0.30, 1.06, -0.32), (-0.36, 1.26, -0.16)) for q in (P('#ff8f3a', 60).add(ell((x, y, z), 0.070)), P('#4f8f3a', 12).add(ell((x + 0.03, y + 0.070, z), (0.040, 0.012, 0.022), (0, 0, 0.3))))]


def stump():
    return [trunk([(0, 0, 0), (0, 0.26, 0)], [0.150, 0.130], tris=150, roots=0.24), P('#ecc68f', 60).add(cyl((0, 0.375, 0), 0.128, 0.012, 0.004)), P('#c99557', 40, shade=None).add(torus((0, 0.386, 0), 0.075, 0.007)), leaf('#79c552', (0.05, 0.38, 0.04), (0.20, 0.55, 0.10), 0.060), leaf('#8fd45f', (0.04, 0.38, 0.03), (-0.06, 0.58, 0.10), 0.055)]


def pebbles():
    return [P(STONE if i % 2 else STONE2, 60, shade=(0.75, 1.1)).add(ell(p, r, (0, i, 0))) for i, (p, r) in enumerate((((-0.15, 0.05, 0.02), (0.11, 0.07, 0.09)), ((0.13, 0.045, 0.10), (0.09, 0.06, 0.08)), ((0.06, 0.04, -0.14), (0.08, 0.05, 0.07)), ((-0.04, 0.03, 0.19), (0.05, 0.04, 0.05))))]


def herbs():
    return foliage([((0, 0.18, 0), (0.28, 0.21, 0.27)), ((0.17, 0.13, 0.10), (0.17, 0.14, 0.16)), ((-0.17, 0.13, 0.05), (0.17, 0.14, 0.16))], 130, 0.15, 14, ('#2f8a6a', '#58b985', '#b7ecae'), blossoms=('#c79bff', 13))


def sprout():
    return [leaf('#79c552', (0, 0.01, 0), (0.16, 0.17, 0.05), 0.050), leaf('#8fd45f', (0, 0.01, 0), (-0.14, 0.19, 0.04), 0.050), leaf('#66b34e', (0, 0.01, 0), (0.02, 0.21, -0.10), 0.045), P('#a57a55', 60).add(ell((0, 0.0, 0), (0.17, 0.035, 0.16)))]


# ---- Set pieces for pictures and the welcome scene -----------------------------------------------------------------------
def cliff_edge():
    """One tile of the island's rim, seen from the sea: rounded rock under a lip of grass. The top front edge is at the origin."""
    rng = np.random.default_rng(5)
    r = P('#a79bb8', 330, shade=(0.62, 1.10))
    for i, (x, y, w, h) in enumerate(((-0.30, -0.52, 0.26, 0.40), (0.12, -0.44, 0.24, 0.34), (0.42, -0.62, 0.22, 0.46), (-0.12, -1.12, 0.32, 0.42), (0.36, -1.30, 0.26, 0.42), (-0.44, -1.30, 0.24, 0.44))):
        r.add(box((x, y, -0.10 + rng.uniform(-0.03, 0.05)), (w, h, 0.24), 0.10, (0, rng.uniform(-0.12, 0.12), rng.uniform(-0.05, 0.05))), k=0.02)
    lip = P(lambda v, n: np.repeat(rgb('#ffffff')[None], len(v), 0) * (0.62 + 0.12 * n[:, 1])[:, None], 260, tint=True, shade=None).add(box((0, -0.055, -0.13), (0.54, 0.075, 0.21), 0.06), *[ell((x, -0.13 - 0.045 * (i % 2), 0.055), (0.085, 0.085 + 0.03 * (i % 3), 0.045)) for i, x in enumerate(np.arange(-0.48, 0.49, 0.135))], k=0.03)
    return [r, lip]


def isle():
    """A floating island: grass on top, rock tapering below, with a little waterfall lip."""
    rock_ = P('#a79bb8', 620, shade=(0.55, 1.12)).add(cyl((0, -0.55, 0), 0.52, 0.48, 0.10, top=0.98), ell((0.10, -1.15, 0.02), (0.36, 0.50, 0.34)), ell((-0.34, -0.72, 0.12), (0.28, 0.40, 0.26)), k=0.12).lumps(noise(0.09, 6, 6))
    top = P('#79c552', 420, shade=(0.80, 1.06)).add(cyl((0, -0.02, 0), 1.04, 0.10, 0.09), *[ell((math.cos(a) * 0.98, -0.13 - 0.05 * (i % 3), math.sin(a) * 0.98), (0.17, 0.15, 0.17)) for i, a in enumerate(np.arange(16) * PI / 8)], k=0.05).lumps(noise(0.03, 5, 2))
    return [rock_, top]


def castle():
    """The castle on the hill in the loading picture."""
    out = [q for x, z, r, h, rh in ((-1.15, 0.35, 0.34, 1.55, 0.95), (1.15, 0.35, 0.34, 1.75, 0.95), (-0.62, -0.25, 0.36, 2.35, 1.10), (0.70, -0.25, 0.34, 2.75, 1.05), (0.02, -0.45, 0.50, 3.05, 1.55), (-1.75, 0.05, 0.27, 1.05, 0.80), (1.72, 0.0, 0.27, 1.20, 0.80)) for q in tower((x, 0, z), r, h, '#e0606a', rh, windows=2)]
    out += [wall('#fbf0de', (0, 0.55, 0.38), (1.10, 0.55, 0.20), 160, 0.03), *[P('#efd9b8', 26).add(box((x, 1.15, 0.44), (0.065, 0.075, 0.15), 0.02)) for x in np.arange(-0.95, 0.96, 0.24)], *door(0, 0.02, 0.60, 0.30, 0.86, '#8f5530')]
    out += [P('#5b9fd0', 60, glow=1, shade=None).add(cyl((0.02, 1.95, 0.045), 0.17, 0.02, 0.01, (PI / 2, 0, 0)))]
    return out


def cloud():
    return [P('#ffffff', 420, shade=(0.86, 1.02)).add(ell((0, 0.22, 0), (0.62, 0.30, 0.34)), ell((0.48, 0.14, 0.02), (0.42, 0.21, 0.26)), ell((-0.52, 0.13, 0), (0.44, 0.20, 0.26)), ell((0.16, 0.42, -0.02), (0.36, 0.26, 0.26)), ell((-0.26, 0.36, 0.03), (0.30, 0.22, 0.24)), k=0.05).cut(half((0, -1, 0), (0, 0.02, 0)), k=0.06)]


def airship():
    hull = P('#f3dcb4', 520, shade=(0.80, 1.06)).add(ell((0, 0.95, 0), (1.05, 0.46, 0.46)))
    return [hull, *[on(hull, '#d9584c', torus((x, 0.95, 0), 0.46 * math.sqrt(1 - (x / 1.05) ** 2), 0.075, (0, 0, PI / 2)), tris=150, grow=0.010) for x in (-0.55, 0.0, 0.55)], P('#d9584c', 90).add(ell((1.0, 0.95, 0), (0.14, 0.17, 0.17))), P(WOOD, 160, shade=(0.8, 1.1)).add(box((0, 0.14, 0), (0.38, 0.13, 0.19), 0.06)), P(WOOD3, 90).add(box((0, 0.27, 0), (0.42, 0.022, 0.22), 0.014)), *[P('#e8c98c', 20).add(cap((s * 0.34, 0.26, z * 0.16), (s * 0.46, 0.62, z * 0.22), 0.012)) for s in SIDES for z in SIDES],
            *[P('#5b9fd0', 70).add(path([(-0.92, 0.95, 0), (-1.28, 0.95 + s * 0.26, 0)], [0.05, 0.16], flat=((0, 0, 1), 0.14))) for s in SIDES], P('#5b9fd0', 70).add(path([(-0.95, 0.95, 0), (-1.30, 0.95, 0.30)], [0.05, 0.14], flat=((0, 1, 0), 0.14)))]


def parasol():
    """A striped holiday parasol over a picnic mat."""
    out = [P(WOOD3, 60).add(cyl((0, 0.62, 0), 0.028, 0.66, 0.01)), P(GOLD, 30).add(ell((0, 1.40, 0), 0.045)), P('#8fd0ff', 60, shade=None).add(box((0.0, 0.012, 0.10), (0.42, 0.012, 0.32), 0.01, (0, 0.2, 0))), P('#fff6e8', 40, shade=None).add(box((0.0, 0.018, 0.10), (0.42, 0.010, 0.07), 0.008, (0, 0.2, 0)))]
    V, N, C, T = [], [], [], []
    n = 10
    for i in range(n):  # eight panels, each dipping to a scallop at its rim
        c = rgb('#f0705a' if i % 2 else '#fff6e8')
        ring = [[(0.0, 1.38), (0.30, 1.30), (0.56, 1.14)][j] for j in range(3)]
        for j, (r, y) in enumerate(ring):
            for k in range(4):
                a = (i + k / 3) * 2 * PI / n
                dip = 0.055 * math.sin(k / 3 * PI) if j == 2 else 0
                V.append((math.sin(a) * r, y - dip, math.cos(a) * r)), N.append((math.sin(a) * 0.5, 0.85, math.cos(a) * 0.5)), C.append(c * (1.0 if j else 1.04))
        b = i * 12
        for j in range(2):
            for k in range(3):
                q = (b + j * 4 + k, b + j * 4 + k + 1, b + j * 4 + 5 + k, b + j * 4 + 4 + k)
                T += [(q[0], q[2], q[1]), (q[0], q[3], q[2]), (q[0], q[1], q[2]), (q[0], q[2], q[3])]
    return out + [Flat(V, N, T, C)]


def beach_ball():
    cs = ('#f0705a', '#fff6e8', '#5b9fd0', '#fff6e8', '#ffd257', '#fff6e8')
    return [P(lambda v, n: np.array([rgb(cs[int((math.atan2(q[0], q[2]) + PI) / (2 * PI) * 6 - 1e-6) % 6]) for q in v]), 420, shade=(0.86, 1.06)).add(ell((0, 0.21, 0), 0.21), k=0)]


def open_book():
    """The girl's big storybook, open towards her, with the compass on its cover (centre of the spine at the origin)."""
    out = []
    for s in SIDES:
        r = (0, 0, s * 0.42)
        m = euler(r)
        at = m @ v3(s * 0.21, 0, 0)
        out += [P('#7a4a2d', 90).add(box(at, (0.215, 0.018, 0.165), 0.014, r)), P('#fff6e0', 90, shade=(0.92, 1.04)).add(box(m @ v3(s * 0.20, 0.036, 0), (0.195, 0.022, 0.150), 0.014, r)), P(GOLD, 60).add(torus(m @ v3(s * 0.21, -0.020, 0), 0.075, 0.010, r)), star(GOLD, tuple(m @ v3(s * 0.21, -0.024, 0)), 0.060, 0.006, 50, (PI / 2, 0, 0), None, 4)]
        out += [P('#c8b48c', 24, shade=None).add(box(m @ v3(s * 0.20, 0.060, z), (0.140, 0.002, 0.006), 0.001, r)) for z in (-0.09, -0.045, 0.0, 0.045, 0.09)]
    return out


def perahu():
    """Pak Hamid's painted boat, bow to +z."""
    hull = P('#3f86c4', 520, shade=(0.74, 1.08)).add(path([(0, 0.62, -1.62), (0, 0.24, -1.15), (0, 0.16, -0.4), (0, 0.16, 0.4), (0, 0.24, 1.15), (0, 0.70, 1.72)], [0.05, 0.28, 0.42, 0.42, 0.28, 0.05])).cut(box((0, 0.72, 0), (0.60, 0.30, 1.10), 0.10), k=0.06)
    bands = [on(hull, c, box((0, y, 0), (0.7, h, 1.6), 0.01), grow=0.012, tris=260) for y, h, c in ((0.335, 0.030, GOLD), (0.262, 0.026, '#e2503f'), (0.20, 0.018, '#fff6e8'))]
    return [hull, *bands, *[P(WOOD3, 50).add(box((0, 0.33, z), (0.36, 0.028, 0.11), 0.014)) for z in (-0.62, 0.0, 0.62)], P(WOOD, 90).add(cyl((0, 1.30, 0.30), 0.040, 1.05, 0.012, top=0.028)), P('#fff3dc', 260, shade=(0.88, 1.03)).add(path([(0.03, 0.75, 0.34), (0.10, 1.45, 0.62), (0.03, 2.16, 0.36)], [0.10, 0.52, 0.06], flat=((1, 0, 0.12), 0.06))), star('#e2503f', (0.12, 1.40, 0.62), 0.16, 0.012, 70, (0, PI / 2, 0)),
            P(GOLD, 60).add(path(bend((0, 0.72, 1.70), (0, 0.98, 1.86), (0, 1.06, 1.68), 5), [0.045, 0.04, 0.035, 0.028, 0.014]))]


PLANTS = {'tree_a': tree_a, 'tree_b': tree_b, 'tree_c': tree_c, 'bush': bush, 'bush_flowers': bush_flowers, 'puff': puff, 'fern': fern, 'palm': palm, 'mangrove': mangrove, 'pine_snow': pine, 'mushroom': mushroom, 'fruit_tree': fruit_tree, 'stump': stump, 'herbs': herbs, 'sprout': sprout, 'scroll_tree': scroll_tree, 'holo_tree': light_tree,
          'grass': lambda: [blades((0, 0, 0), 7, 0.27, 0.34, 1)], 'grass_tall': lambda: [blades((0, 0, 0), 9, 0.40, 0.30, 2)],
          'flower_pink': lambda: flower('#ff9fbd'), 'flower_white': lambda: flower('#fffafa'), 'flower_gold': lambda: flower('#ffd766'), 'flower_blue': lambda: flower('#a9b8ff')}
BUILT = {'house_a': house_a, 'house_b': house_b, 'kampung_house': kampung_house, 'fence': fence, 'well': well, 'signpost': signpost, 'stall': stall, 'pillar': pillar, 'sundial': sundial, 'abacus_gate': abacus_gate, 'server_tower': crystal_spire, 'neon_lamp': lamp, 'robot_statue': robot_statue,
         'academy': portal, 'library_tower': library_tower, 'language_hall': castle_hall, 'letter_block': letter_block, 'chest': chest, 'chest_lid': lambda: chest(True), 'ore': lambda: ore('#fff1d2'), 'pebbles': pebbles, 'crystals': crystals, 'cliff': cliff_edge, 'open_book': open_book, 'parasol': parasol, 'beach_ball': beach_ball, 'perahu': perahu}
SCENES = {'isle': isle, 'castle': castle, 'cloud': cloud, 'airship': airship}


def main():
    kit = Kit()
    for table in (PLANTS, ROCKS, BUILT, SCENES):
        for name, make in table.items():
            m = build(make())
            assert len(m['v']) < 65536, name
            kit.add(name, m)
    kit.save('src/world3d/art/world-kit.json')
    for k, e in sorted(kit.index.items(), key=lambda x: -x[1]['i'])[:14]:
        print('  ', k, e['i'] // 3)


if __name__ == '__main__':
    main()
