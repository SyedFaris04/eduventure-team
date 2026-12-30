"""The armour of the pet skins (decision #89). A skin fits every pet: its pieces are made at the origin and the game puts
them on the crown (head), the throat (neck) and the back (back). `aura` floats round the pet, and `shot` is what strikes in
the arena, one unit tall. The coat itself is painted by the game (src/world3d/pet/petSkins.ts). Part of creature-kit.json.
"""
from hero import GOLD, SIDES, WHITE, star
from sculpt import *


def P(c, tris=200, **kw):
    return Piece(c, tris=tris, **kw)


def fade(near, far, at=(0, 0, 0), reach=0.4):
    """A colour that changes with the distance from a point: flames and feathers."""
    a, b, o = rgb(near), rgb(far), v3(at)
    return lambda v, n: a + (b - a) * smooth(0.0, 1.0, np.linalg.norm(v - o, axis=1) / reach)[:, None]


def shard(c, a, b, r, tip='#ffffff', sides=5, mid=0.32, glow=0):
    """A crystal from a to b with flat sides."""
    a, b = v3(a), v3(b)
    y = (b - a) / np.linalg.norm(b - a)
    x = np.cross(y, v3(0, 0, 1) if abs(y[2]) < 0.9 else v3(1, 0, 0))
    x = x / np.linalg.norm(x)
    z = np.cross(x, y)
    ring = [a + (b - a) * mid + (x * math.cos(i * 2 * PI / sides) + z * math.sin(i * 2 * PI / sides)) * r for i in range(sides)]
    V, N, T, C = [], [], [], []
    low, high = rgb(c), rgb(tip)
    for i in range(sides):
        p, q = ring[i], ring[(i + 1) % sides]
        for tri, shade in (((p, b, q), (low, high, low)), ((p, q, a), (low, low, low * 0.75))):
            n = np.cross(tri[1] - tri[0], tri[2] - tri[0])
            n = n / np.linalg.norm(n)
            if n @ (sum(tri) / 3 - (a + (b - a) * mid)) < 0:
                n, tri, shade = -n, (tri[0], tri[2], tri[1]), (shade[0], shade[2], shade[1])
            k = len(V)
            V += list(tri)
            N += [n] * 3
            C += list(shade)
            T.append((k, k + 1, k + 2))
    return Flat(V, N, T, C, glow=glow)


def flame(a, b, c, r, tris=70, near='#fff0a0', far='#ff4b1f', flat=None, tip=0.004):
    """A tongue of fire: yellow at the root, red at the tip."""
    reach = float(np.linalg.norm(v3(c) - v3(a))) * 0.95
    return P(fade(near, far, a, reach), tris, glow=1, shade=None).add(path(bend(a, b, c, 6), [r * 0.55, r * 0.95, r, r * 0.78, r * 0.42, tip], flat=flat))


def ring(c, r=0.142, w=0.034, tris=190, y=0.0, glow=0, tilt=0.16):
    return P(c, tris, glow=glow).add(torus((0, y, 0), r, w, (tilt, 0, 0), (1, 1.1, 0.95)))


def ruff(c, n=12, r=0.150, ball=0.056):
    """A thick collar of fur."""
    return P(c, 420, shade=(0.86, 1.05)).add(*[ell((math.sin(i * 2 * PI / n) * r, -0.012 - 0.030 * math.cos(i * 2 * PI / n), math.cos(i * 2 * PI / n) * r * 0.97), ball) for i in range(n)], k=0.02)


ICE, DEEP = '#a9e4ff', '#4aa9ee'
IRON, NEON, PINK = '#2c2f45', '#3df0ff', '#ff4fd0'
NIGHT = '#4a2f8f'
RUBY = '#d9284a'
WINGS = ((0.085, 0.50, PINK), (0.015, 0.44, PINK), (-0.050, 0.32, PINK))  # height, length and tip colour of each blade


def wing(feathers):
    """The same feathers on both sides."""
    return [f(s) for s in SIDES for f in feathers]


def petal(a, b, c, r):
    """A butterfly wing: narrow at the root, wide near the end."""
    return path(bend(a, b, c, 14), [r * (0.16 + 0.84 * math.sin(PI * min(1, t * 1.02) ** 1.35) ** 0.8) for t in np.linspace(0.02, 0.96, 14)], flat=((0, 0.05, 1), 0.11))


def planet(at, r=0.050, c='#ff9ed8', band='#ffe08a'):
    return [P(fade('#ffffff', c, v3(at) + v3(-r, r, r), r * 2.6), 110, glow=1, shade=None).add(ell(at, r)), P(band, 90, glow=1).add(torus(at, r * 1.65, r * 0.17, (0.45, 0, 0.35), (1, 0.6, 1)))]


BOLT = [(0.10, 1.0), (-0.16, 0.50), (0.00, 0.50), (-0.12, 0.0), (0.18, 0.60), (0.02, 0.60), (0.20, 1.0)]


def bolt(c, size=1.0, depth=0.04):
    """A flash of lightning, one unit tall."""
    V, N, T = [], [], []
    pts = [(x * size, y * size) for x, y in BOLT]
    for z in (depth * size, -depth * size):
        k = len(V)
        V += [(x, y, z) for x, y in pts]
        N += [(0, 0, 1 if z > 0 else -1)] * 7
        for t in ((0, 1, 5), (0, 5, 6), (1, 2, 5), (2, 4, 5), (2, 3, 4)):
            T.append(tuple(k + i for i in (t if z > 0 else t[::-1])))
    for i in range(7):
        (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % 7]
        n = v3(y1 - y0, x0 - x1, 0)
        n = n / np.linalg.norm(n)
        k = len(V)
        V += [(x0, y0, depth * size), (x1, y1, depth * size), (x1, y1, -depth * size), (x0, y0, -depth * size)]
        N += [-n] * 4
        T += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
    m = Flat(V, N, T, np.repeat(rgb(c)[None], len(V), 0), glow=1)
    v, nn, f = m.data[0], m.data[1], m.data[2]
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    f[np.einsum('ij,ij->i', fn, nn[f[:, 0]]) < 0] = f[np.einsum('ij,ij->i', fn, nn[f[:, 0]]) < 0][:, ::-1]
    return m


def crown(y=0.0):
    """The king's crown: points with pearls, jewels, and red velvet inside."""
    out = [P(GOLD, 200).add(cyl((0, y + 0.030, 0), 0.142, 0.036, 0.012, top=0.150)), P(RUBY, 110).add(ell((0, y + 0.060, 0), (0.122, 0.075, 0.122)))]
    for i in range(6):
        a = i * PI / 3
        x, z = math.sin(a) * 0.146, math.cos(a) * 0.146
        out += [P(GOLD, 44).add(path([(x, y + 0.05, z), (x * 1.12, y + 0.160, z * 1.12)], [0.042, 0.008], flat=((math.sin(a), 0, math.cos(a)), 0.45))),
                P('#fff8e4', 30, shade=None).add(ell((x * 1.13, y + 0.170, z * 1.13), 0.019)),
                P(('#57c8ff', '#ff5a7a')[i % 2], 26, glow=1).add(ell((x * 1.03, y + 0.034, z * 1.03), 0.020))]
    return out


SKINS = {
    # ---- Frost Crystal ----
    'frost/head': lambda: [P(DEEP, 90).add(torus((0, 0.010, 0), 0.128, 0.014)), *[shard(ICE, (x, -0.01, z), (x * 1.35, h, z - 0.02), 0.036, glow=1) for x, z, h in ((0, 0.125, 0.225), (0.075, 0.095, 0.165), (-0.075, 0.095, 0.165), (0.122, 0.030, 0.115), (-0.122, 0.030, 0.115))]],
    'frost/neck': lambda: [ruff('#f3fbff'), star('#e9f8ff', (0, -0.085, 0.215), 0.082, 0.012, 130, points=6), shard(DEEP, (0, -0.135, 0.232), (0, -0.035, 0.232), 0.026, sides=6, mid=0.5, glow=1)],
    'frost/back': lambda: wing([lambda s, x=x, y=y, z=z, r=r: shard(ICE if r > 0.05 else DEEP, (s * 0.06, 0.0, 0.0), (s * x, y, z), r, glow=1 if r < 0.05 else 0) for x, y, z, r in ((0.30, 0.46, -0.12, 0.056), (0.44, 0.30, -0.16, 0.060), (0.46, 0.10, -0.16, 0.052), (0.35, -0.08, -0.14, 0.042), (0.17, 0.40, -0.10, 0.040))]) + [shard(ICE, (0, 0.02, 0.0), (0, 0.34, -0.17), 0.050, glow=1)],
    'frost/aura': lambda: [shard(ICE, (math.sin(a) * 0.52, y - 0.060, math.cos(a) * 0.52), (math.sin(a) * 0.52, y + 0.060, math.cos(a) * 0.52), 0.026, mid=0.5, glow=1) for a, y in ((0.4, 0.62), (2.0, 0.30), (3.6, 0.72), (5.2, 0.42))],
    'frost/shot': lambda: [shard(DEEP, (0, -0.1, 0), (0.04, 1.0, 0), 0.17, sides=6, mid=0.25), shard(ICE, (0.10, -0.1, 0.05), (0.27, 0.62, 0.05), 0.10, sides=5, mid=0.25, glow=1), shard(ICE, (-0.10, -0.1, 0.02), (-0.25, 0.52, 0.04), 0.09, sides=5, mid=0.25, glow=1)],
    # ---- Inferno ----
    'inferno/head': lambda: [*[P(fade('#3a2430', '#ff7a2a', (s * 0.10, 0.0, 0.03), 0.30), 90).add(path(bend((s * 0.085, -0.015, 0.05), (s * 0.23, 0.10, 0.03), (s * 0.150, 0.245, 0.06), 6), [0.040, 0.040, 0.034, 0.026, 0.016, 0.004])) for s in SIDES],
                             flame((0, -0.01, 0.06), (0.0, 0.14, 0.09), (0.02, 0.265, -0.02), 0.058), flame((0.045, -0.01, 0.0), (0.09, 0.10, 0.0), (0.055, 0.185, -0.08), 0.042, 50), flame((-0.045, -0.01, 0.0), (-0.09, 0.11, 0.0), (-0.050, 0.200, -0.08), 0.042, 50)],
    'inferno/neck': lambda: [ring('#3a2a35', w=0.040), *[P('#c9b9b2', 26).add(path([(math.sin(a) * 0.165, -0.01 - 0.03 * math.cos(a), math.cos(a) * 0.160), (math.sin(a) * 0.245, 0.0 - 0.04 * math.cos(a), math.cos(a) * 0.235)], [0.026, 0.004])) for a in (0.75, 1.5, 2.3, 3.98, 4.78, 5.53)],
                             P('#5a3a3a', 80).add(cyl((0, -0.060, 0.185), 0.062, 0.018, 0.010, (PI / 2, 0, 0))), P(fade('#fff3a8', '#ff5a1f', (0, -0.05, 0.21), 0.06), 60, glow=1, shade=None).add(ell((0, -0.060, 0.205), (0.042, 0.042, 0.022)))],
    'inferno/back': lambda: wing([lambda s, b=b, c=c, r=r: flame((s * 0.05, 0.0, 0.0), (s * b[0], b[1], b[2]), (s * c[0], c[1], c[2]), r, 90, '#ffe487', '#ff3d1a', ((0, 0.1, 1), 0.34)) for b, c, r in (((0.20, 0.42, -0.10), (0.44, 0.56, -0.16), 0.082), ((0.32, 0.26, -0.14), (0.60, 0.32, -0.20), 0.084), ((0.32, 0.08, -0.14), (0.56, 0.06, -0.20), 0.072), ((0.24, -0.06, -0.12), (0.42, -0.16, -0.18), 0.056))]) + [flame((0, 0.02, 0), (0, 0.16, -0.05), (0, 0.24, -0.17), 0.05, 50)],
    'inferno/aura': lambda: [flame((math.sin(a) * 0.52, y, math.cos(a) * 0.52), (math.sin(a) * 0.54, y + 0.05, math.cos(a) * 0.54), (math.sin(a) * 0.50, y + 0.115, math.cos(a) * 0.50), 0.028, 36) for a, y in ((0.2, 0.55), (1.45, 0.22), (2.7, 0.70), (3.95, 0.34), (5.2, 0.60))],
    'inferno/shot': lambda: [flame((0, 0, 0), (0.10, 0.45, 0), (-0.04, 1.0, 0), 0.20, 150, '#fff3a8', '#ff3d1a'), flame((0.12, 0, 0.04), (0.28, 0.25, 0.04), (0.20, 0.58, 0.04), 0.12, 80), flame((-0.12, 0, 0.04), (-0.28, 0.25, 0.04), (-0.17, 0.66, 0.04), 0.12, 80)],
    # ---- Cyber Neon ----
    'cyber/head': lambda: [P(IRON, 120).add(box((0, 0.000, 0.055), (0.078, 0.034, 0.085), 0.028)), P(NEON, 40, glow=1).add(box((0, 0.018, 0.120), (0.052, 0.010, 0.030), 0.008)), *[P(IRON, 60).add(path([(s * 0.070, 0.010, 0.02), (s * 0.150, 0.120, -0.03), (s * 0.185, 0.245, -0.09)], [0.026, 0.020, 0.008], flat=((s, 0, 0.2), 0.6))) for s in SIDES],
                           *[P(c, 40, glow=1).add(path([(s * 0.092, 0.025, 0.040), (s * 0.168, 0.125, -0.012), (s * 0.197, 0.235, -0.075)], [0.010, 0.009, 0.004])) for s, c in ((1, NEON), (-1, NEON))], P(PINK, 130, glow=1).add(torus((0, 0.185, -0.02), 0.135, 0.009, (0.22, 0, 0)))],
    'cyber/neck': lambda: [ring(IRON, w=0.042), ring(NEON, 0.158, 0.012, 130, 0.022, 1), P(IRON, 100).add(cyl((0, -0.070, 0.180), 0.078, 0.020, 0.010, (PI / 2, 0, 0))), P(PINK, 90, glow=1).add(torus((0, -0.070, 0.200), 0.058, 0.009, (PI / 2, 0, 0))), P('#d6fdff', 60, glow=1, shade=None).add(cyl((0, -0.070, 0.200), 0.034, 0.012, 0.006, (PI / 2, 0, 0)))],
    'cyber/back': lambda: [P(IRON, 140).add(box((0, 0.0, -0.045), (0.105, 0.120, 0.052), 0.030)), P(NEON, 40, glow=1).add(box((0, 0.045, -0.100), (0.050, 0.012, 0.008), 0.005)), P(PINK, 40, glow=1).add(box((0, 0.010, -0.100), (0.034, 0.010, 0.008), 0.005)),
                           *[p for s in SIDES for p in (P('#4a5070', 100).add(cyl((s * 0.120, -0.015, -0.075), 0.046, 0.110, 0.022, top=0.036)), P(NEON, 60, glow=1).add(torus((s * 0.120, 0.060, -0.075), 0.040, 0.008)),
                                                        flame((s * 0.120, -0.110, -0.075), (s * 0.120, -0.20, -0.08), (s * 0.125, -0.315, -0.09), 0.040, 60, '#ffffff', NEON),
                                                        *[P(fade(NEON, c, (s * 0.08, y, -0.05), r * 1.05), 80, glow=1, shade=None).add(path([(s * 0.09, y, -0.05), (s * (0.09 + r * 0.5), y + r * 0.40, -0.10), (s * (0.09 + r), y + r * 0.66, -0.17)], [0.020, 0.050, 0.006], flat=((0, 0.1, 1), 0.20))) for y, r, c in WINGS],
                                                        *[P(IRON, 40).add(path([(s * 0.09, y + 0.012, -0.05), (s * (0.09 + r * 0.5), y + r * 0.40 + 0.046, -0.10), (s * (0.09 + r * 0.92), y + r * 0.62 + 0.012, -0.162)], [0.024, 0.017, 0.006])) for y, r, c in WINGS])]],
    'cyber/aura': lambda: [p for a, y, c in ((0.6, 0.62, NEON), (2.7, 0.34, PINK), (4.8, 0.66, NEON)) for p in (P(IRON, 40).add(box((math.sin(a) * 0.52, y, math.cos(a) * 0.52), (0.034, 0.034, 0.034), 0.008, (0.6, a, 0.6))), P(c, 60, glow=1).add(torus((math.sin(a) * 0.52, y, math.cos(a) * 0.52), 0.060, 0.007, (0.5, 0, 0.4))))],
    'cyber/shot': lambda: [bolt('#35e6ff')],
    # ---- Galaxy ----
    'galaxy/head': lambda: [P(GOLD, 120).add(torus((0, 0.010, 0.0), 0.130, 0.013)), P('#ffe9a3', 170, glow=1).add(cyl((0, 0.125, 0.105), 0.082, 0.014, 0.010, (PI / 2, 0, 0))).cut(ell((0.030, 0.150, 0.105), (0.070, 0.070, 0.05)), k=0.004),
                            *[star(c, (x, y, z), r, 0.016, 90) for x, y, z, r, c in ((0.108, 0.075, 0.090, 0.058, '#ffffff'), (-0.110, 0.066, 0.085, 0.050, '#ff9ed8'))]],
    'galaxy/neck': lambda: [ring(NIGHT, w=0.040), ring(GOLD, 0.160, 0.009, 110, 0.022), *planet((0, -0.085, 0.215), 0.050), *[P('#fff6d8', 26, glow=1, shade=None).add(ell((math.sin(a) * 0.178, -0.028 * math.cos(a), math.cos(a) * 0.172), 0.010)) for a in (0.7, 1.2, 1.9, 4.4, 5.1, 5.6)]],
    'galaxy/back': lambda: wing([lambda s: P(fade('#ff9ed8', '#5a35c0', (s * 0.05, 0.05, 0), 0.60), 260, glow=1).add(petal((s * 0.04, 0.02, 0.0), (s * 0.20, 0.44, -0.10), (s * 0.56, 0.46, -0.18), 0.135)),
                                 lambda s: P(fade('#8fd8ff', '#4a2fa8', (s * 0.05, 0.0, 0), 0.46), 190, glow=1).add(petal((s * 0.04, 0.0, 0.0), (s * 0.26, 0.04, -0.10), (s * 0.40, -0.18, -0.16), 0.105)),
                                 lambda s: P(GOLD, 100).add(path(bend((s * 0.04, 0.05, 0.006), (s * 0.16, 0.62, -0.10), (s * 0.62, 0.56, -0.19), 12), [0.015] * 9 + [0.013, 0.009, 0.004])),
                                 *[lambda s, x=x, y=y, z=z, r=r: star('#fff8df', (s * x, y, z), r, 0.034, 70, points=4) for x, y, z, r in ((0.27, 0.35, -0.100, 0.075), (0.43, 0.40, -0.150, 0.055), (0.28, -0.04, -0.110, 0.055))]]),
    'galaxy/aura': lambda: [*planet((0.52, 0.62, 0.0), 0.046, '#6fd4ff', '#ff9ed8'), P('#fff2c4', 60, glow=1, shade=None).add(ell((-0.36, 0.40, 0.38), 0.030)), *[star('#ffe9a3', p, 0.046, 0.012, 60) for p in ((-0.28, 0.74, -0.44), (0.24, 0.26, 0.46))]],
    'galaxy/shot': lambda: [star('#ffe37a', (0, 0.55, 0), 0.46, 0.085, 150), star('#ffffff', (0, 0.55, 0), 0.24, 0.105, 70)],
    # ---- Royal Gold ----
    'royal/head': lambda: crown(-0.015),
    'royal/neck': lambda: [ruff(WHITE, 12), *[P('#3a2f3a', 26, shade=None).add(ell((math.sin(a) * 0.192, -0.020 - 0.035 * math.cos(a), math.cos(a) * 0.188), (0.012, 0.020, 0.012))) for a in np.arange(12) * PI / 6 + 0.26],
                           P(GOLD, 130).add(cyl((0, -0.110, 0.205), 0.066, 0.016, 0.010, (PI / 2, 0, 0))), star(RUBY, (0, -0.110, 0.226), 0.046, 0.010, 60), P(WHITE, 26, shade=None).add(ell((0, -0.110, 0.238), 0.010))],
    'royal/back': lambda: wing([lambda s, x=x, y=y, r=r: P(fade('#fffbe8', '#f0a61c', (s * 0.05, 0, 0), 0.50), 100).add(path(bend((s * 0.06, 0.01, -0.02), (s * x * 0.40, y * 0.75 + 0.10, -0.09), (s * x, y, -0.17), 7), [r * 0.45, r * 0.75, r, r * 1.05, r * 0.92, r * 0.62, 0.008], flat=((0, 0.1, 1), 0.26))) for x, y, r in ((0.40, 0.58, 0.064), (0.54, 0.44, 0.066), (0.58, 0.26, 0.062), (0.52, 0.09, 0.054), (0.40, -0.04, 0.046))]
                              + [lambda s: P(GOLD, 120).add(path(bend((s * 0.05, 0.02, 0.012), (s * 0.12, 0.38, -0.07), (s * 0.33, 0.46, -0.13), 8), [0.040, 0.040, 0.037, 0.034, 0.030, 0.026, 0.020, 0.008])), lambda s: P(RUBY, 40, glow=1).add(ell((s * 0.115, 0.215, -0.020), (0.030, 0.036, 0.024)))]),
    'royal/aura': lambda: [star('#ffe37a', (math.sin(a) * 0.52, y, math.cos(a) * 0.52), r, 0.010, 44, (0, a, 0), points=4) for a, y, r in ((0.3, 0.62, 0.056), (1.6, 0.30, 0.040), (2.9, 0.72, 0.050), (4.2, 0.36, 0.044), (5.4, 0.56, 0.036))],
    'royal/shot': lambda: [P('#fff0b0', 150, glow=1).add(box((0, 0.36, 0), (0.075, 0.33, 0.022), 0.018), path([(0, 0.06, 0), (0, -0.06, 0)], [0.075, 0.006], flat=((0, 0, 1), 0.3)), k=0.01), P(GOLD, 90).add(box((0, 0.72, 0), (0.200, 0.036, 0.046), 0.026)), P('#8a4a2a', 40).add(cap((0, 0.74, 0), (0, 0.90, 0), 0.034)), P(RUBY, 40, glow=1).add(ell((0, 0.95, 0), 0.052)), P(RUBY, 30, glow=1).add(ell((0, 0.72, 0.045), 0.030))],
}
