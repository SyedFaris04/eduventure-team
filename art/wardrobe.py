"""More looks for the heroes: hair, clothes, hats, weapons and things for the back. The same clay, bones and rules as
hero.py, which puts them all in src/world3d/art/hero-kit.json. Run: python art/hero.py
"""
from hero import *

NEON, NEON2, NIGHT, STEEL = '#3df0ff', '#ff4fd0', '#2b3150', '#8f9bb3'


def glowing(*pieces):
    for p in pieces:
        p.glow, p.shade = 1, None
    return list(pieces)


def on_shirt(c, *shapes, grow=0.014, low=0.52, tris=90):
    """A patch, stripe or badge cut out of a slightly larger shirt, so it lies on the cloth."""
    p = Piece(c, tris=tris).add(shirt(c, grow=grow, low=low).as_prim())
    one = Piece(c).add(*shapes, k=0.0)
    return p.keep(one.as_prim(), k=0.004)


def ribs(c, y, r=0.226, w=0.030):
    return Piece(c, tris=150).add(torus((0, y, 0), r, w, squash=(1, 1.1, 0.83)))


def loops(c, x, r=0.108, w=0.011, tris=80):
    """Thin rings round both sleeves."""
    return [Piece(c, tris=tris).add(torus((s * x, 1.107, -0.006), r, w, (0, 0, PI / 2))) for s in SIDES]


def moon(c, y, r, d, tris=200):
    """A crescent on top of a staff, facing the way the hero looks."""
    return Piece(c, tris=tris).add(cyl((0, y, 0), r, d, d * 0.8, (0, 0, PI / 2))).cut(cyl((0, y + r * 0.22, r * 0.42), r * 0.82, d * 3, 0.0, (0, 0, PI / 2)), k=0.008)


def songket(c, thread, y0, r0, y1, r1, rows, n=11):
    """A short woven skirt with a grid of golden diamonds."""
    out = [hem(c, y0, r0, y1, r1, 320)]
    for j in range(rows):
        t = (j + 0.6) / rows
        y, r = y1 + (y0 - y1) * t, r1 + (r0 - r1) * t ** 0.75 + 0.004
        for i in range(n):
            a = (i + 0.5 * (j % 2)) * 2 * PI / n
            out.append(Piece(thread, tris=16, bones='skirt', shade=None).add(ell((math.sin(a) * r, y, math.cos(a) * r * 0.86), (0.024, 0.030, 0.010), (0, a, 0))))
    return out


TOPS = {
    # Baju Melayu: a stand-up collar, gold buttons and a songket samping round the waist.
    'baju_melayu': lambda: [shirt('#1f9d8b'), *sleeve('#1f9d8b', 0.67, 0.10, 0.122, 250), *cuff('#17786b', 0.665, 0.124, 0.014), collar('#17786b', 1.16), panel('#17786b', -0.040, 0.040, 0.74, 1.12, 0.014, tris=100),
                            *buttons(GOLD, 0.0, (1.05, 0.96, 0.87, 0.78), 0.019), *songket('#4a2352', GOLD, 0.36, 0.300, 0.665, 0.224, 2, 9), Piece(GOLD, tris=220, bones='skirt').add(torus((0, 0.365, 0), 0.292, 0.016, squash=(1, 1.1, 0.86))), Piece('#6b3576', tris=150).add(torus((0, 0.665, 0), 0.222, 0.030, squash=(1, 1.3, 0.83)))],
    # Baju kurung: long and loose, with small flowers.
    'baju_kurung': lambda: [shirt('#a98be0'), *sleeve('#a98be0', 0.67, 0.104, 0.142, 260), *cuff('#f6e9ff', 0.668, 0.143, 0.013), hem('#a98be0', 0.27, 0.345, 0.70, 0.215, 520, waves=5), Piece('#f6e9ff', tris=260, bones='skirt').add(torus((0, 0.285, 0), 0.337, 0.014, squash=(1, 1, 0.86))),
                            collar('#f6e9ff', 1.15), *[q for i, (x, y) in enumerate(((-0.11, 1.0), (0.11, 0.93), (-0.10, 0.83), (0.10, 0.76))) for q in posy(x, y, chest_z(x, y, 0.006))],
                            *[q for i in range(7) for q in posy(math.sin(i * 0.898 + 0.3) * (0.300 - 0.022 * (i % 2)), 0.45 + 0.09 * (i % 2), math.cos(i * 0.898 + 0.3) * (0.258 - 0.019 * (i % 2)), i * 0.898 + 0.3, 'skirt')]],
    # A football shirt in tiger stripes.
    'jersey_tiger': lambda: [shirt('#ffc02e'), *sleeve('#ffc02e', 0.40, 0.100, 0.116), *cuff('#2c2a35', 0.405, 0.116, 0.016), collar('#2c2a35', 1.15), ribs('#2c2a35', 0.545, 0.226, 0.018),
                             *[on_shirt('#2c2a35', *[ell((s * 0.235, y, 0), (w, 0.021, 0.5), (0, 0, s * -0.30)) for y, w in ((0.965, 0.125), (0.865, 0.100), (0.765, 0.125), (0.665, 0.105))], grow=0.010, tris=330) for s in SIDES],
                             *[Piece(WHITE, tris=70, shade=None).add(*q, k=0.0) for q in ([cap((0.075, 0.97, -0.196), (0.075, 0.78, -0.206), 0.021)], [torus((-0.045, 0.875, -0.205), 0.062, 0.020, (PI / 2, 0, 0), (0.85, 1, 1.5))])],
                             star('#2c2a35', (0, 0.93, chest_z(0, 0.93, 0.006)), 0.070, 0.010, 110)],
    # A jacket for the night city: lines of light and a glowing lock.
    'cyber_jacket': lambda: [shirt('#e8edf7'), *sleeve(NIGHT, 0.68, 0.106, 0.104, 240), *cuff('#444c78', 0.69, 0.104, 0.022), *[panel(NIGHT, *q, 0.028, tris=200) for q in ((0.045, 0.32, 0.52, 1.12), (-0.32, -0.045, 0.52, 1.12))], panel(NIGHT, -0.32, 0.32, 0.52, 1.12, 0.027, front=False, tris=200),
                             ribs('#444c78', 0.565), Piece('#444c78', tris=260, bones='chest').add(torus((0, 1.175, -0.01), 0.172, 0.052, (-0.10, 0, 0), (1.1, 1.0, 1.0))).cut(box((0, 1.17, 0.2), (0.045, 0.1, 0.1), 0.01)),
                             *glowing(*loops(NEON, 0.36, 0.106), *loops(NEON2, 0.41, 0.106), *loops(NEON, 0.60, 0.106), *[on_shirt(NEON, box((s * 0.058, 0.82, 0.25), (0.008, 0.29, 0.24), 0.002), grow=0.034, tris=70) for s in SIDES]),
                             *glowing(on_shirt(NEON2, cap((-0.15, 0.80, -0.2), (0, 0.72, -0.2), 0.013), cap((0.15, 0.80, -0.2), (0, 0.72, -0.2), 0.013), grow=0.038, tris=80)),
                             *glowing(Piece(NEON, tris=60).add(box((0.155, 0.955, chest_z(0.155, 0.955, 0.03)), (0.036, 0.028, 0.012), 0.008)), Piece(NEON, tris=60).add(torus((0.155, 0.988, chest_z(0.155, 0.985, 0.028)), 0.022, 0.0075, (PI / 2, 0, 0))))],
    'varsity_jacket': lambda: [shirt('#c93a3a', grow=0.012), *sleeve('#f6efe0', 0.67, 0.106, 0.106, 230), *cuff('#c93a3a', 0.685, 0.100, 0.026), *glued_loops(WHITE, 0.685), ribs('#8f2430', 0.575, 0.228, 0.034), Piece(WHITE, tris=110).add(torus((0, 0.575, 0), 0.244, 0.0125, squash=(1, 1, 0.84))),
                               Piece('#8f2430', tris=170).add(torus((0, 1.155, 0.0), 0.140, 0.036, squash=(1, 1.1, 0.95))), panel('#a92c33', -0.012, 0.012, 0.60, 1.12, 0.020, tris=60), *buttons(WHITE, 0.0, (1.03, 0.92, 0.81, 0.70), 0.018),
                               star(GOLD, (0.105, 0.96, chest_z(0.105, 0.96, 0.014)), 0.062, 0.012), *[on_shirt('#8f2430', box((s * 0.135, 0.71, 0.2), (0.012, 0.055, 0.2), 0.004, (0, 0, s * 0.45)), grow=0.022, tris=40) for s in SIDES]],
}


def glued_loops(c, x):
    return loops(c, x, 0.104, 0.009, 60)


def posy(x, y, z, turn=0.0, bones=None):
    """A tiny flower lying on the cloth."""
    m = euler((0, turn, 0))
    petals = Piece('#fff6ff', tris=54, bones=bones, shade=None).add(*[ell(v3(x, y, z) + m @ v3(math.cos(i * 1.257) * 0.019, math.sin(i * 1.257) * 0.019, 0), 0.0125) for i in range(5)], k=0.004)
    return [petals, Piece(GOLD, tris=14, bones=bones, shade=None).add(ell(v3(x, y, z) + m @ v3(0, 0, 0.007), 0.011))]


def side_line(c, w=0.014, glow=0, y=(0.50, 0.26)):
    return [Piece(c, tris=50, bones='legs', glow=glow, shade=None if glow else (0.9, 1.05)).add(path([(s * 0.243, y[0], 0), (s * 0.268, (y[0] + y[1]) / 2, 0.004), (s * 0.266, y[1], 0.006)], [w] * 3)) for s in SIDES]


BOTTOMS = {
    'jeans': lambda: [*trouser('#4c74b3', 0.004), *roll('#b9d0ee', 0.222, 0.112, 0.171, 0.024), *[Piece('#7fa2d6', tris=50, bones='legs').add(ell((s * 0.172, 0.345, 0.112), (0.042, 0.036, 0.014))) for s in SIDES], *[Piece(GOLD, tris=18, bones='legs', shade=None).add(ell((s * 0.115, 0.575, 0.158), 0.011)) for s in SIDES]],
    'joggers_grey': lambda: [*trouser('#a4acbd', 0.014), *roll('#7d8699', 0.215, 0.112, 0.171, 0.026), *side_line(WHITE, 0.015), *[Piece(WHITE, tris=24, bones='legs').add(cap((s * 0.022, 0.60, 0.182), (s * 0.034, 0.505, 0.19), 0.0085)) for s in SIDES]],
    # A long batik skirt: flowers and leaves on dark blue.
    'kain_batik': lambda: [hem('#2f4f8f', 0.115, 0.330, 0.635, 0.224, 560, waves=5), Piece('#e8b04a', tris=240, bones='skirt').add(torus((0, 0.135, 0), 0.322, 0.017, squash=(1, 1.1, 0.86))),
                           *[q for j in range(3) for i in range(6) for q in bloom((i + 0.5 * (j % 2)) * 2 * PI / 6, 0.49 - j * 0.125, ('#f2a7c3', '#ffe2a6', '#8fd3c8')[(i + j) % 3])]],
    'cyber_pants': lambda: [*trouser(NIGHT, 0.006), *side_line(NEON, 0.0105, 1), *[Piece('#444c78', tris=90, bones='legs').add(ell((s * 0.171, 0.325, 0.082), (0.060, 0.062, 0.042))) for s in SIDES], *glowing(*[Piece(NEON2, tris=30, bones='legs').add(cap((s * 0.171 - 0.028, 0.325, 0.125), (s * 0.171 + 0.028, 0.325, 0.125), 0.0075)) for s in SIDES]), *roll('#444c78', 0.222, 0.108, 0.171, 0.018)],
}


def bloom(a, y, c):
    t = (0.635 - y) / 0.52
    r = 0.224 + 0.106 * t ** 0.75 + 0.016 * t * math.cos(a * 5) + 0.003
    at, m = v3(math.sin(a) * r, y, math.cos(a) * r * 0.86), euler((0, a, 0))
    return [Piece(c, tris=58, bones='skirt', shade=None).add(*[ell(at + m @ v3(math.cos(i * 1.257) * 0.030, math.sin(i * 1.257) * 0.030, 0), (0.021, 0.021, 0.010), (0, a, 0)) for i in range(5)], k=0.004),
            Piece('#5fae7a', tris=16, bones='skirt', shade=None).add(ell(at + m @ v3(0.068, -0.030, -0.006), (0.030, 0.012, 0.007), (0, a, 0.5)))]


SHOES = {
    'high_tops': lambda: [*shoe('#3c7bd9', WHITE, WHITE), *[Piece('#3c7bd9', tris=200, bones='legs').add(cap((s * 0.171, 0.235, -0.004), (s * 0.172, 0.13, 0.0), 0.094, 0.092)).cut(half((0, 1, 0), (0, 0.245, 0)), k=0.012) for s in SIDES], *[Piece(WHITE, tris=100, bones='legs').add(torus((s * 0.171, 0.243, -0.004), 0.082, 0.015)) for s in SIDES],
                          *[Piece(WHITE, tris=24, bones='legs', shade=None).add(cap((s * 0.174 - 0.034, y, z), (s * 0.174 + 0.034, y, z), 0.0095)) for s in SIDES for y, z in ((0.205, 0.092), (0.168, 0.102), (0.138, 0.128))], *[star(GOLD, (s * 0.266, 0.175, 0.0), 0.036, 0.010, 40, (0, s * PI / 2, 0), 'legs') for s in SIDES]],
    'cyber_boots': lambda: [*boots(NIGHT, '#444c78', '#444c78', STEEL), *glowing(*[Piece(NEON, tris=150, bones='legs').add(ell((s * 0.176, 0.052, 0.062), (0.1155, 0.050, 0.198))).cut(half((0, -1, 0), (0, 0.045, 0)), half((0, 1, 0), (0, 0.062, 0)), k=0.003) for s in SIDES], *[Piece(NEON2, tris=70, bones='legs').add(torus((s * 0.171, 0.205, 0.0), 0.104, 0.009)) for s in SIDES])],
    'bunny_slippers': lambda: [p for s in SIDES for p in (Piece('#ffd9e6', tris=280, bones='legs').add(ell((s * 0.174, 0.085, 0.02), (0.108, 0.085, 0.125)), ell((s * 0.176, 0.085, 0.115), (0.112, 0.088, 0.125)), k=0.04).cut(half((0, -1, 0), (0, 0.006, 0)), k=0.012),
                                                          Piece(WHITE, tris=120, bones='legs').add(*[ell((s * 0.176 + d, 0.205, 0.075), (0.026, 0.072, 0.018), (-0.35, 0, -d * 5)) for d in (-0.042, 0.042)]), Piece('#ff9dbd', tris=50, bones='legs', shade=None).add(*[ell((s * 0.176 + d, 0.205, 0.089), (0.013, 0.048, 0.010), (-0.35, 0, -d * 5)) for d in (-0.042, 0.042)]),
                                                          Piece(INK, tris=36, bones='legs', shade=None).add(*[ell((s * 0.176 + d, 0.112, 0.222), 0.013) for d in (-0.042, 0.042)]), Piece('#ff7da6', tris=20, bones='legs', shade=None).add(ell((s * 0.176, 0.088, 0.240), 0.013)))],
}


# ---- Hair ------------------------------------------------------------------------------------------------------------
def h_twin_tails():
    h = fringe(scalp(hair(2000)), 1.80)
    for s in SIDES:
        h.add(around(s * 60, 2.04, 1.40, 0.51, 0.075), around(s * 88, 2.0, 1.60, 0.50, 0.08), k=0.014)
        for dx, dz, y in ((0.0, 0.0, 1.02), (0.10, 0.06, 1.16), (-0.06, -0.10, 1.12), (0.06, -0.08, 1.22)):
            h.add(lock((s * 0.44, 2.10, -0.16), (s * (0.98 + dx), 2.16, -0.24 + dz), (s * (0.70 + dx), y, -0.20 + dz), 0.115, 0.012, None, 9), k=0.02)
    bows = [q for s in SIDES for q in (Piece('#ff7da6', tris=110, bones='head').add(torus((s * 0.495, 2.115, -0.17), 0.075, 0.028, (0, 0, s * 1.05))),
                                       Piece('#ff7da6', tris=150, bones='head').add(ell((s * 0.50, 2.235, -0.09), (0.085, 0.055, 0.030), (0, s * 0.5, s * 0.9)), ell((s * 0.565, 2.10, -0.045), (0.085, 0.055, 0.030), (0, s * 0.5, s * -0.6)), k=0.02))]
    return [h, *bows]


def h_side_swept():
    """Short at the sides, with a big wave of hair swept over to one side."""
    h = scalp(hair(2100, 'head'), -0.008, 0.02)
    for x0, z0, bx, by, bz, x1, y1, z1, r in ((-0.26, 0.16, -0.02, 2.44, 0.52, 0.34, 1.955, 0.44, 0.125), (-0.28, 0.06, -0.02, 2.56, 0.40, 0.47, 2.04, 0.36, 0.135), (-0.26, -0.06, 0.0, 2.62, 0.22, 0.60, 2.14, 0.22, 0.135), (-0.24, -0.18, 0.02, 2.60, 0.04, 0.62, 2.18, 0.02, 0.130),
                                              (-0.20, -0.30, 0.06, 2.52, -0.18, 0.56, 2.10, -0.20, 0.125), (-0.12, -0.38, 0.08, 2.40, -0.36, 0.44, 1.98, -0.40, 0.120), (-0.34, 0.20, -0.28, 2.26, 0.50, 0.08, 1.93, 0.475, 0.090)):
        h.add(lock((x0, 2.14, z0), (bx, by, bz), (x1 * 0.94, y1 - 0.02, z1), r * 1.08, 0.036, None, 9), k=0.022)
    for s in SIDES:
        h.add(around(s * 70, 1.95, 1.60, 0.50, 0.065), k=0.014)
    return [h]


def h_wavy():
    """Loose waves down to the shoulders, parted at the side."""
    h = scalp(hair(2200))
    h.add(bang(0.16, -0.10, 1.90, 0.10, y0=2.2), bang(0.14, -0.27, 1.835, 0.105, y0=2.2), bang(0.12, -0.40, 1.76, 0.095, y0=2.18), bang(0.20, 0.32, 1.86, 0.09, y0=2.18), bang(0.22, 0.41, 1.76, 0.085, y0=2.16), k=0.014)
    for i, d in enumerate((56, 78, 100, 122, 146, 170, 194, 218, 240, 262, 284, 306)):
        a = math.radians(d if d <= 180 else d - 360)
        s, c = math.sin(a), math.cos(a)
        pts, rad = [], []
        for j, t in enumerate(np.linspace(0, 1, 9)):
            reach = 0.44 + 0.13 * math.sin(min(1, t * 1.6) * PI / 2) + 0.035 * math.sin(t * 11 + i * 1.3)
            turn = 0.07 * math.sin(t * 10 + i * 2.1)
            pts.append((math.sin(a + turn) * reach, 2.05 - t * (0.96 + 0.05 * (i % 3)), math.cos(a + turn) * reach - 0.06))
            rad.append(0.105 * (1 - 0.86 * smooth(0.60, 1.0, t)) + 0.006)
        if c > 0.35:  # beside the face the waves stay clear of the cheeks
            pts = [(x + s * 0.05, y, min(z, 0.24)) for x, y, z in pts]
        h.add(path(pts, rad, flat=((s, 0.1, c), 0.72)), k=0.018)
    return [h]


def h_hijab_pin():
    """A pinned headscarf: smooth over the head, crossed under the chin, with a pointed front and a golden star pin."""
    def cloth(v, n):  # a lighter border along the edges of the points
        return cloth_paint(v, n)
    c = Piece(cloth, tint=True, tris=1350, shade=None, bones='hair')
    c.add(ell((0, 1.81, -0.05), (0.560, 0.505, 0.530)), ell((0, 1.54, 0.0), (0.535, 0.375, 0.505)), cap((0, 1.30, -0.02), (0, 1.13, -0.02), 0.31, 0.33), k=0.12)
    c.add(path(bend((-0.40, 1.60, 0.20), (-0.05, 1.10, 0.52), (0.30, 1.22, 0.34), 9), [0.02, 0.05, 0.07, 0.08, 0.085, 0.085, 0.08, 0.07, 0.04]), path(bend((0.40, 1.58, 0.20), (0.10, 1.14, 0.54), (-0.26, 1.20, 0.34), 9), [0.02, 0.045, 0.06, 0.07, 0.075, 0.075, 0.07, 0.06, 0.04]), k=0.035)
    c.cut(ell((0, 1.675, 0.52), (0.338, 0.362, 0.42)), k=0.045).cut(half((0, -1, 0), (0, 0.98, 0)), k=0.05).cut(Prim(lambda p: shirt('#fff', grow=-0.01).dist(p), (-0.4, 0.4, -0.3), (0.4, 1.15, 0.3)), k=0.01)
    front = Piece(cloth, tint=True, tris=280, shade=None, bones='chest').add(path([(0, 1.22, 0.20), (0, 1.08, 0.262), (0, 0.94, 0.282), (0, 0.80, 0.285), (0, 0.68, 0.280)], [0.33, 0.30, 0.215, 0.115, 0.02], flat=((0, 0.12, 1), 0.13)))
    back = Piece(cloth, tint=True, tris=280, shade=None, bones='hair').add(path([(0, 1.40, -0.42), (0, 1.16, -0.44), (0, 0.96, -0.40), (0, 0.78, -0.36), (0, 0.62, -0.33)], [0.36, 0.36, 0.27, 0.15, 0.02], flat=((0, 0.15, 1), 0.14)))
    band = Piece(WHITE, tris=380, shade=(0.92, 1.0), bones='head')
    band.add(ell((0, 1.80, -0.03), (0.512, 0.480, 0.484)), ell((0, 1.60, 0.0), (0.465, 0.36, 0.43)), k=0.1).cut(ell((0, 1.665, 0.52), (0.322, 0.336, 0.42)), k=0.02).keep(ell((0, 1.665, 0.50), (0.42, 0.42, 0.48)), k=0.01)
    return [c, band, front, back, Piece(GOLD, tris=90, bones='head').add(ell((0.165, 1.295, 0.470), (0.046, 0.046, 0.022), (0, 0.35, 0))), Piece('#fff6e4', tris=50, bones='head', shade=None).add(ell((0.172, 1.297, 0.487), (0.027, 0.027, 0.016), (0, 0.35, 0)))]


HAIR = {'twin_tails': h_twin_tails, 'side_swept': h_side_swept, 'wavy': h_wavy, 'hijab_pin': h_hijab_pin}


# ---- On the head -----------------------------------------------------------------------------------------------------
def phones(s):
    return [Piece('#f6f1ff', tris=170).add(cyl((s * 0.545, 1.70, -0.03), 0.150, 0.058, 0.035, (0, 0, PI / 2))), Piece('#5a4f9c', tris=150).add(cyl((s * 0.492, 1.70, -0.03), 0.158, 0.034, 0.03, (0, 0, PI / 2))),
            *glowing(Piece(NEON, tris=100).add(torus((s * 0.602, 1.70, -0.03), 0.098, 0.014, (0, 0, PI / 2))))]


ACCESSORIES = {
    'songkok': lambda: on_head(Piece('#2b2836', tris=320, shade=(0.9, 1.25)).add(cyl((0, 2.215, -0.05), 0.455, 0.150, 0.035, top=0.415)), Piece('#3c3849', tris=150).add(torus((0, 2.355, -0.05), 0.385, 0.012)), Piece(GOLD, tris=190).add(torus((0, 2.105, -0.05), 0.462, 0.014))),
    'cap_blue': lambda: on_head(Piece('#3470c9', tris=400).add(ell((0, 2.075, -0.05), (0.535, 0.345, 0.520))).cut(half((0, -1, 0), (0, 2.035, 0))), Piece('#26579f', tris=220).add(ell((0, 2.035, 0.50), (0.335, 0.075, 0.300), (0.12, 0, 0))).cut(half((0, -1, -0.14), (0, 2.025, 0.5)), k=0.01), Piece('#26579f', tris=200).add(torus((0, 2.050, -0.048), 0.520, 0.022, squash=(1, 1.3, 0.97))),
                                star(GOLD, (0, 2.230, 0.432), 0.092, 0.020, 130, (-0.63, 0, 0)), Piece(GOLD, tris=40).add(ell((0, 2.42, -0.05), (0.040, 0.022, 0.040)))),
    'headphones': lambda: on_head(Piece('#5a4f9c', tris=320).add(torus((0, 1.76, -0.03), 0.555, 0.036, (PI / 2, 0, 0), (1, 1.35, 1.23))).cut(half((0, -1, 0), (0, 1.74, 0))), *phones(1), *phones(-1)),
    'cat_ears': lambda: on_head(Piece('#4a4152', tris=200).add(torus((0, 1.80, -0.01), 0.525, 0.022, (PI / 2, 0, 0), (1, 1.2, 1.16))).cut(half((0, -1, 0), (0, 1.95, 0))), *[q for s in SIDES for q in (Piece('#4a4152', tris=130).add(path([(s * 0.27, 2.20, 0.0), (s * 0.31, 2.36, 0.0), (s * 0.35, 2.56, 0.02)], [0.150, 0.105, 0.012], flat=((0, 0, 1), 0.42))), Piece('#ffa3c2', tris=70, shade=None).add(path([(s * 0.278, 2.23, 0.045), (s * 0.312, 2.36, 0.036), (s * 0.343, 2.49, 0.028)], [0.088, 0.060, 0.010], flat=((0, 0, 1), 0.30))))]),
    'goggles': lambda: on_head(ring_band('#7d4c2e', 2.02, 0.550, 0.034, -0.20), *[q for s in SIDES for q in (Piece('#c58a3c', tris=190).add(cyl((s * 0.150, 2.075, 0.505), 0.125, 0.050, 0.022, (PI / 2 - 0.34, 0, s * -0.26))), *glowing(Piece(NEON, tris=100).add(cyl((s * 0.160, 2.092, 0.548), 0.092, 0.022, 0.015, (PI / 2 - 0.34, 0, s * -0.26))), Piece('#e9fdff', tris=24).add(ell((s * 0.160 - 0.030, 2.130, 0.572), (0.026, 0.018, 0.010), (-0.34, 0, 0.5)))))], Piece('#c58a3c', tris=50).add(cap((-0.04, 2.085, 0.535), (0.04, 2.085, 0.535), 0.024))),
    'sunglasses': lambda: on_head(*[q for s in SIDES for q in (Piece('#2a2733', tris=170, shade=(0.9, 1.5)).add(ell((s * 0.195, 1.665, face_z(s * 0.195, 1.665) + 0.050), (0.158, 0.112, 0.030), (0, s * 0.36, 0))), Piece('#7fb8ff', tris=24, shade=None).add(cap((s * 0.195 - 0.075, 1.690, face_z(s * 0.195 - 0.075, 1.69) + 0.082), (s * 0.195 - 0.030, 1.725, face_z(s * 0.195 - 0.03, 1.72) + 0.080), 0.011)), Piece('#2a2733', tris=40).add(cap((s * 0.330, 1.70, 0.405), (s * 0.505, 1.70, 0.06), 0.017)))], Piece('#2a2733', tris=40).add(cap((-0.05, 1.70, 0.508), (0.05, 1.70, 0.508), 0.018))),
}


# ---- In the right hand -----------------------------------------------------------------------------------------------
def leaf(at, rot, c='#74b84a', r=(0.018, 0.055, 0.007)):
    return Piece(c, tris=36).add(ell(at, r, rot))


WEAPONS = {
    'neon_blade': (TURN, lambda: [*glowing(Piece(NEON, tris=170).add(box((0, 0.50, 0), (0.044, 0.37, 0.016), 0.014), ell((0.010, 0.88, 0), (0.036, 0.09, 0.014)), k=0.02), Piece('#eaffff', tris=60).add(box((0, 0.50, 0), (0.014, 0.34, 0.021), 0.006))), Piece(NIGHT, tris=130).add(box((0, 0.115, 0), (0.105, 0.036, 0.042), 0.016), box((0.085, 0.165, 0), (0.024, 0.050, 0.030), 0.010), k=0.01), rod('#444c78', -0.10, 0.08, 0.030), *glowing(Piece(NEON2, tris=50).add(torus((0, 0.0, 0), 0.031, 0.009)), Piece(NEON2, tris=40).add(ell((0, -0.125, 0), 0.032)))]),
    'star_hammer': (TURN, lambda: [rod('#8a5a3b', -0.12, 0.56, 0.031, 130), Piece('#6c5fd0', tris=260).add(cyl((0, 0.64, 0), 0.135, 0.185, 0.045, (0, 0, PI / 2))), *[Piece(GOLD, tris=130).add(cyl((s * 0.150, 0.64, 0), 0.146, 0.030, 0.016, (0, 0, PI / 2))) for s in SIDES], *[star('#ffe27a', (0, 0.64, s * 0.132), 0.088, 0.018, 80) for s in SIDES], Piece(RED, tris=50).add(ell((0, -0.14, 0), 0.043)), Piece(GOLD, tris=70).add(torus((0, 0.485, 0), 0.036, 0.016))]),
    'vine_bow': ((0, 0, 0), lambda: [Piece('#6f9a45', tris=260).add(path([(-0.50, -0.15, 0), (-0.40, 0.03, 0), (-0.20, 0.100, 0), (0, 0.045, 0), (0.20, 0.100, 0), (0.40, 0.03, 0), (0.50, -0.15, 0)], [0.012, 0.026, 0.034, 0.036, 0.034, 0.026, 0.012])), Piece('#f6ead2', tris=30, shade=None).add(cap((-0.495, -0.145, 0), (0.495, -0.145, 0), 0.006)), Piece(LEATHER, tris=70).add(cap((-0.060, 0.050, 0), (0.060, 0.050, 0), 0.042)),
                                     *[leaf((s * x, y, z), (0, 0, s * r)) for s in SIDES for x, y, z, r in ((0.16, 0.150, 0.012, -0.5), (0.30, 0.120, -0.012, -0.9), (0.43, 0.050, 0.012, -1.2))], *[q for s in SIDES for q in flower((s * 0.235, 0.105, 0.040), 0.034, '#ffd3e4', GOLD, (0, 0, 0))]]),
    'spell_book': (TURN, lambda: [Piece('#7a3fb5', tris=150).add(box((0, 0.27, 0), (0.185, 0.235, 0.062), 0.020)), Piece('#fff4dc', tris=80).add(box((0.014, 0.27, 0), (0.182, 0.215, 0.046), 0.008)), Piece('#5f2f94', tris=70).add(box((-0.178, 0.27, 0), (0.020, 0.235, 0.066), 0.014)), *[Piece(GOLD, tris=40).add(box((x, y, 0), (0.030, 0.030, 0.067), 0.008)) for x in (0.160, -0.150) for y in (0.485, 0.055)],
                                  *glowing(*[star('#ffe88a', (0.005, 0.28, s * 0.068), 0.098, 0.010, 80) for s in SIDES], *[Piece(c, tris=24).add(ell(p, r)) for p, r, c in (((-0.16, 0.60, 0.02), 0.024, '#ffe88a'), ((0.10, 0.66, -0.02), 0.030, '#c99bff'), ((0.22, 0.57, 0.03), 0.019, '#8fe6ff'))]), Piece('#8a5a3b', tris=60).add(cap((0, -0.06, 0), (0, 0.05, 0), 0.030))]),
    'moon_staff': (UPRIGHT, lambda: [Piece('#e8e4f5', tris=170).add(path([(0, -0.42, 0), (0.010, 0.0, 0), (-0.006, 0.4, 0), (0, 0.80, 0)], [0.028, 0.030, 0.031, 0.036])), Piece('#5a4f9c', tris=110).add(torus((0, 0.78, 0), 0.044, 0.020)), moon(GOLD, 1.00, 0.190, 0.026), *glowing(star('#fff3a8', (0, 1.045, 0.085), 0.078, 0.020, 80, (0, PI / 2, 0))), Piece('#5a4f9c', tris=50).add(ell((0, -0.44, 0), 0.040))]),
}


# ---- On the back -----------------------------------------------------------------------------------------------------
def fairy_wing(s):
    out = []
    for a, b, c, r, col in (((0.06, 1.02, -0.24), (0.42, 1.62, -0.40), (0.76, 1.58, -0.44), 0.19, '#7fdcff'), ((0.06, 0.92, -0.24), (0.42, 0.80, -0.38), (0.56, 0.56, -0.40), 0.14, '#ff9fe2')):
        pts = bend((s * a[0], a[1], a[2]), (s * b[0], b[1], b[2]), (s * c[0], c[1], c[2]), 12)
        out += glowing(Piece(col, tris=300, bones='chest', cell=0.0075).add(path(pts, [r * (0.18 + 0.82 * math.sin(PI * min(1, t * 1.02) ** 1.35) ** 0.8) for t in np.linspace(0.02, 0.96, 12)], flat=((s * 0.2, 0, 1), 0.11))))
        out += glowing(Piece('#ffffff', tris=40, bones='chest').add(path(pts[:9], [0.012] * 9)))
    return out


BACKPACKS = {
    'hero_cape': lambda: on_back(hem('#d23a3f', 0.24, 0.420, 1.13, 0.200, 620, waves=9, bones='chest', z=1.02).keep(half((0, 0, -1), (0, 0, -0.085)), k=0.01),
                                 Piece('#a92a33', tris=260).add(torus((0, 1.155, -0.010), 0.178, 0.042, (-0.10, 0, 0), (1.12, 0.9, 1.0))), star(GOLD, (0, 0.80, -0.330), 0.120, 0.016, 130, (0.24, PI, 0)), *[Piece(GOLD, tris=50).add(ell((s * 0.135, 1.135, 0.130), (0.034, 0.034, 0.020))) for s in SIDES]),
    'jet_pack': lambda: on_back(*[q for s in SIDES for q in (Piece('#e6ebf4', tris=230).add(cap((s * 0.112, 0.80, -0.315), (s * 0.112, 1.08, -0.315), 0.098)), Piece('#e2503f', tris=110).add(ell((s * 0.112, 1.125, -0.315), (0.100, 0.105, 0.100))).cut(half((0, -1, 0), (0, 1.115, 0)), k=0.008), Piece('#5a6178', tris=100).add(cyl((s * 0.112, 0.665, -0.315), 0.082, 0.040, 0.012, top=0.058)),
                                                          *glowing(Piece('#ffd257', tris=60).add(path([(s * 0.112, 0.625, -0.315), (s * 0.112, 0.54, -0.320), (s * 0.112, 0.43, -0.330)], [0.052, 0.046, 0.008])), Piece('#ff7a2a', tris=60).add(torus((s * 0.112, 0.615, -0.315), 0.046, 0.016))), Piece(GOLD, tris=70).add(torus((s * 0.112, 0.93, -0.315), 0.096, 0.012)))], Piece('#5a6178', tris=90).add(box((0, 0.93, -0.290), (0.060, 0.120, 0.050), 0.02)), *glowing(Piece(NEON, tris=40).add(ell((0, 0.96, -0.342), (0.028, 0.028, 0.014)))), *straps('#5a6178')),
    'fairy_wings': lambda: on_back(*fairy_wing(1), *fairy_wing(-1), Piece(GOLD, tris=60).add(ell((0, 0.97, -0.235), (0.050, 0.075, 0.035)))),
}
