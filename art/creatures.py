"""Pets, mascots, monsters and bosses, in the style of the calico cat and the T-rex of the loading picture.

Feet on y = 0, facing +z; one unit is about one tile. Run: python art/creatures.py -> src/world3d/art/creature-kit.json
"""
from hero import GOLD, INK, LEATHER, RED, SIDES, WHITE, compass, gem, grey, star
from sculpt import *
from skins import SKINS

CREAM = '#fff1da'


def P(c, tris=300, **kw):
    return Piece(c, tris=tris, **kw)


def coat(tris=600, base=0.92):
    """The body colour of a pet: the game tints it (its own colour, or a dye)."""
    return Piece(lambda v, n: grey(base + 0.08 * n[:, 1] + 0.06 * smooth(0.0, 0.9, v[:, 1])), tint=True, tris=tris, shade=None)


def on(piece, c, *shapes, grow=0.013, tris=260, k=0.012, **kw):
    """A patch of another colour lying on a piece, wherever it meets the given shapes."""
    region = Piece(c)
    region.add(*shapes, k=0.03)
    return Piece(c, tris=tris, **kw).add(piece.as_prim(grow)).keep(region.as_prim(), k=k)


class Model:
    """Named parts (each can move on its own), plus where the face is painted."""

    def __init__(self, **parts):
        self.parts = parts
        self.faces = []

    def face(self, piece, kind, style, y, w, x=0.0, part='body', lift=0.006, tall=None):
        h = w * (216 / 512 if kind == 'eyes' else 0.5) if tall is None else tall
        self.faces.append((part, kind, style, patch(piece, x - w / 2, x + w / 2, y - h / 2, y + h / 2, 12, 7, lift)))
        return self


def bandana(at, r, z=0.92, s=1.0, medal=True):
    """The red scarf with the gold compass that every companion wears."""
    x, y, zz = at
    out = [P(RED, 260).add(torus((x, y, zz), r, 0.040 * s, (0.16, 0, 0), (1, 1.1, z))),
           P(RED, 130).add(path([(x, y - 0.01, zz + r * z), (x, y - 0.10 * s, zz + r * z + 0.030 * s)], [0.085 * s, 0.030 * s], flat=((0, 0.2, 1), 0.35)))]
    if medal:
        out += compass((x, y - 0.075 * s, zz + r * z + 0.050 * s), 0.052 * s, None)
    return out


# ---- Pets ------------------------------------------------------------------------------------------------------------
def legs4(piece, x, zf, zb, top, r, foot=0.045):
    for s in SIDES:
        for z in (zf, zb):
            piece.add(cap((s * x, top, z), (s * x * 1.05, foot, z + 0.012), r * 1.1, r), k=0.05)
    return piece


def paws(c, x, zf, zb, r=0.062):
    return [P(c, 80).add(ell((s * x * 1.05, 0.036, z + 0.022), (r, 0.040, r * 1.18))) for s in SIDES for z in (zf, zb)]


def kancil():
    """The clever mouse-deer: big ears, a cream chin, white spots and slim legs."""
    body = coat(520).add(ell((0, 0.36, -0.10), (0.165, 0.150, 0.235)), cap((0, 0.40, 0.03), (0, 0.60, 0.10), 0.10, 0.09), k=0.06)
    legs4(body, 0.095, 0.045, -0.225, 0.32, 0.042)
    head = coat(620).add(ell((0, 0.765, 0.135), (0.235, 0.205, 0.215)), ell((0, 0.70, 0.27), (0.115, 0.090, 0.110)), k=0.08)
    ears = [coat(110).add(path(bend((s * 0.15, 0.90, 0.08), (s * 0.28, 1.02, 0.05), (s * 0.33, 1.14, 0.03), 5), [0.045, 0.072, 0.075, 0.055, 0.012], flat=((0.1 * s, 0, 1), 0.42))) for s in SIDES]
    inner = [P('#f6b9a8', 60).add(path(bend((s * 0.175, 0.93, 0.100), (s * 0.28, 1.02, 0.082), (s * 0.315, 1.10, 0.060), 5), [0.02, 0.045, 0.048, 0.032, 0.008], flat=((0.1 * s, 0, 1), 0.30))) for s in SIDES]
    m = Model(
        body=[body, on(body, CREAM, ell((0, 0.27, -0.06), (0.12, 0.11, 0.24)), ell((0, 0.46, 0.14), (0.08, 0.14, 0.08))), *paws('#5b3a28', 0.095, 0.045, -0.225, 0.044)],
        scarf=bandana((0, 0.575, 0.085), 0.115),
        head=[head, *ears, *inner, on(head, CREAM, ell((0, 0.655, 0.32), (0.105, 0.075, 0.11)), grow=0.006), P(INK, 50, shade=None).add(ell((0, 0.748, 0.378), (0.034, 0.024, 0.02)))],
        tail=[coat(90).add(path(bend((0, 0.42, -0.31), (0, 0.52, -0.42), (0, 0.56, -0.40), 4), [0.035, 0.045, 0.04, 0.012])), P(CREAM, 50).add(ell((0, 0.50, -0.425), (0.028, 0.045, 0.022), (0.3, 0, 0)))],
        young=[P(CREAM, 26).add(ell(p, (0.026, 0.020, 0.026))) for p in ((-0.10, 0.475, -0.08), (0.10, 0.475, -0.14), (-0.07, 0.49, -0.19), (0.05, 0.505, -0.06), (0.12, 0.43, -0.02), (-0.13, 0.42, -0.16))],
        younghead=[P('#8a5a38', 60).add(path(bend((s * 0.075, 0.945, 0.10), (s * 0.10, 1.03, 0.08), (s * 0.065, 1.10, 0.07), 4), [0.024, 0.022, 0.016, 0.006])) for s in SIDES],
    )
    return m.face(head, 'eyes', 'round', 0.790, 0.40, part='head').face(head, 'mouth', 'smile', 0.690, 0.15, part='head')


def beruang():
    """The sun bear cub: round and dark, with a golden moon on its chest."""
    body = coat(560, 1.0).add(ell((0, 0.30, -0.01), (0.255, 0.255, 0.235)), k=0.05)
    for s in SIDES:
        body.add(cap((s * 0.20, 0.40, 0.05), (s * 0.25, 0.24, 0.15), 0.075, 0.066), ell((s * 0.135, 0.075, 0.115), (0.092, 0.075, 0.125)), k=0.04)
    head = coat(700, 1.0).add(ell((0, 0.735, 0.03), (0.300, 0.255, 0.255)), *[ell((s * 0.14, 0.66, 0.12), (0.13, 0.11, 0.13)) for s in SIDES], k=0.07)
    ears = [coat(110, 1.0).add(ell((s * 0.225, 0.945, 0.0), (0.085, 0.085, 0.045))) for s in SIDES]
    muzzle = P('#e2b98a', 180).add(ell((0, 0.660, 0.235), (0.125, 0.095, 0.095)))
    m = Model(
        body=[body, on(body, '#f5c04f', torus((0, 0.42, 0.22), 0.095, 0.036, (PI / 2, 0, 0))).cut(half((0, 1, 0), (0, 0.44, 0))), *[P('#d9a877', 70).add(ell((s * 0.135, 0.065, 0.232), (0.055, 0.045, 0.016))) for s in SIDES]],
        scarf=bandana((0, 0.520, 0.01), 0.165),
        head=[head, *ears, *[P('#d9a877', 50).add(ell((s * 0.225, 0.940, 0.034), (0.048, 0.050, 0.020))) for s in SIDES], muzzle, P(INK, 60, shade=None).add(ell((0, 0.715, 0.318), (0.042, 0.030, 0.022)))],
        tail=[coat(60, 1.0).add(ell((0, 0.22, -0.245), 0.058))],
        young=[P('#fff6e6', 26).add(cap((s * 0.135 + x, 0.045, 0.225), (s * 0.135 + x, 0.026, 0.262), 0.014, 0.005)) for s in SIDES for x in (-0.045, 0, 0.045)],
        younghead=[coat(120, 1.05).add(*[lock((0.02 * i, 0.96, 0.06), (0.05 * i, 1.06, 0.08), (0.07 * i + 0.02, 1.075, 0.13), 0.045, 0.008) for i in (-1, 0, 1)], k=0.01)],
    )
    return m.face(head, 'eyes', 'round', 0.790, 0.44, part='head').face(muzzle, 'mouth', 'smile', 0.642, 0.16, part='head')


def naga():
    """The baby dragon: nub horns, a cream belly, little wings when it grows."""
    body = coat(600).add(ell((0, 0.30, -0.02), (0.215, 0.235, 0.215)), k=0.05)
    for s in SIDES:
        body.add(cap((s * 0.17, 0.39, 0.06), (s * 0.215, 0.27, 0.16), 0.055, 0.050), ell((s * 0.125, 0.070, 0.09), (0.080, 0.070, 0.120)), k=0.04)
    head = coat(700).add(ell((0, 0.745, 0.05), (0.275, 0.235, 0.245)), ell((0, 0.670, 0.225), (0.165, 0.115, 0.135)), *[ell((s * 0.13, 0.67, 0.14), 0.115) for s in SIDES], k=0.07)
    tail = coat(260).add(path(bend((0, 0.20, -0.16), (0.02, 0.05, -0.62), (0.16, 0.36, -0.60), 8), [0.125, 0.110, 0.095, 0.080, 0.064, 0.050, 0.036, 0.022]))
    horns = [P('#fbe7b2', 90).add(path(bend((s * 0.135, 0.925, 0.04), (s * 0.20, 1.04, 0.0), (s * 0.16, 1.115, -0.03), 5), [0.045, 0.042, 0.034, 0.024, 0.010])) for s in SIDES]
    ears = [coat(80).add(path(bend((s * 0.24, 0.80, 0.0), (s * 0.38, 0.86, -0.02), (s * 0.44, 0.94, -0.06), 4), [0.03, 0.055, 0.045, 0.008], flat=((0, 0.3, 1), 0.4))) for s in SIDES]
    m = Model(
        body=[body, on(body, '#fbeebc', ell((0, 0.27, 0.16), (0.145, 0.22, 0.14)), tris=240), *[P('#fbeebc', 24).add(ell((s * 0.125 + x, 0.045, 0.192), (0.020, 0.022, 0.022))) for s in SIDES for x in (-0.042, 0, 0.042)]],
        scarf=bandana((0, 0.520, 0.02), 0.140),
        head=[head, *horns, *ears, *[P(CREAM, 24).add(ell((s * 0.20, 0.90, 0.17), (0.030, 0.022, 0.02))) for s in ()]],
        tail=[tail, P('#f59a4a', 80).add(path(bend((0.13, 0.33, -0.615), (0.18, 0.44, -0.60), (0.20, 0.52, -0.57), 4), [0.030, 0.062, 0.052, 0.008], flat=((0, 0, 1), 0.4)))],
        younghead=[P('#f59a4a', 40).add(path([(0, y, z), (0, y + dy, z - 0.055)], [0.042, 0.008], flat=((1, 0, 0), 0.6))) for y, z, dy in ((0.985, 0.0, 0.085), (0.93, -0.13, 0.075), (0.82, -0.215, 0.05))],
        young=[P('#f59a4a', 40).add(path([(0, y, z), (0, y + dy, z - 0.055)], [0.042, 0.008], flat=((1, 0, 0), 0.6))) for y, z, dy in ((0.52, -0.205, 0.05), (0.38, -0.245, 0.04), (0.26, -0.27, 0.03))]
        + [P('#8fdc8f', 170).add(*[path(bend((s * 0.10, 0.44, -0.17), (s * (0.30 - 0.03 * i), 0.66 - 0.05 * i, -0.24), (s * (0.44 - 0.07 * i), 0.62 - 0.115 * i, -0.26), 5), [0.025, 0.040, 0.050, 0.045, 0.010], flat=((0, 0, 1), 0.3)) for i in range(3)], k=0.02) for s in SIDES],
    )
    return m.face(head, 'eyes', 'round', 0.800, 0.43, part='head').face(head, 'mouth', 'smile', 0.655, 0.17, part='head')


def kucing():
    """The house cat: big ears, ginger and brown patches, and a tail that curls round."""
    return cat(lambda tris: coat(tris, 1.0), 'round',
               young=[P('#fffdf8', 90).add(*[lock((0.045 * i, 0.47, 0.150), (0.055 * i, 0.40, 0.205), (0.030 * i, 0.30, 0.185), 0.050, 0.008) for i in (-1, 0, 1)], k=0.015)],
               younghead=[P('#ffffff', 40, shade=None).add(*[cap((s * 0.215, 0.715 + 0.030 * i, 0.215), (s * 0.355, 0.715 + 0.055 * i, 0.215), 0.007, 0.004) for s in SIDES for i in (-1, 0, 1)], k=0.0),
                          P('#f29b3f', 110).add(*[lock((0.03 * i, 0.985, 0.08), (0.05 * i, 1.075, 0.10), (0.085 * i, 1.085, 0.165), 0.040, 0.008) for i in (-1, 0, 1)], k=0.01)])


def harimau():
    """The Malayan tiger cub: orange with dark stripes, white cheeks and a proud chest."""
    dark = '#3a2630'
    body = coat(600, 1.0).add(ell((0, 0.29, -0.03), (0.225, 0.245, 0.220)), ell((0, 0.41, 0.03), (0.165, 0.170, 0.155)), k=0.07)
    for s in SIDES:
        body.add(cap((s * 0.105, 0.34, 0.11), (s * 0.105, 0.065, 0.165), 0.074, 0.070), ell((s * 0.175, 0.105, -0.01), (0.110, 0.105, 0.155)), k=0.035)
    head = coat(760, 1.0).add(ell((0, 0.755, 0.04), (0.305, 0.245, 0.250)), *[ell((s * 0.17, 0.68, 0.10), (0.135, 0.115, 0.125)) for s in SIDES], k=0.07)
    ears = [coat(120, 1.0).add(ell((s * 0.215, 0.960, 0.01), (0.088, 0.088, 0.046))) for s in SIDES]
    muzzle = P('#fff7ea', 190).add(*[ell((s * 0.050, 0.665, 0.255), (0.078, 0.062, 0.070)) for s in SIDES], ell((0, 0.625, 0.225), (0.080, 0.050, 0.070)), k=0.03)
    tail = coat(240, 1.0).add(path(bend((0, 0.13, -0.22), (-0.42, 0.00, -0.46), (-0.38, 0.52, -0.30), 9), [0.058, 0.060, 0.062, 0.064, 0.066, 0.066, 0.064, 0.060, 0.044]))
    brow = [path([(s * 0.045, 0.955, 0.17), (s * 0.115, 0.985, 0.10), (s * 0.15, 0.985, 0.0)], [0.010, 0.024, 0.012]) for s in SIDES]
    cheeks = [path([(s * 0.36, y, 0.06), (s * 0.275, y - 0.015, 0.21)], [0.030, 0.008]) for s in SIDES for y in (0.790, 0.700)]
    m = Model(
        body=[body, on(body, '#fff7ea', ell((0, 0.36, 0.19), (0.115, 0.17, 0.12)), tris=170), on(body, dark, *[path([(s * 0.03, y + 0.02, z), (s * 0.17, y, z + 0.06), (s * 0.250, y - 0.05, z + 0.24)], [0.040, 0.038, 0.010]) for s in SIDES for y, z in ((0.47, -0.13), (0.37, -0.22), (0.26, -0.25))], tris=460),
              *[P('#fff7ea', 70).add(ell((s * 0.105, 0.045, 0.195), (0.076, 0.048, 0.080))) for s in SIDES]],
        scarf=bandana((0, 0.535, 0.03), 0.155),
        head=[head, *ears, *[P('#fff7ea', 50).add(ell((s * 0.215, 0.955, 0.042), (0.050, 0.052, 0.022))) for s in SIDES], muzzle, on(head, '#fff7ea', *[ell((s * 0.135, 0.895, 0.225), (0.070, 0.036, 0.09)) for s in SIDES], tris=90),
              on(head, dark, *brow, path([(0, 0.945, 0.20), (0, 1.0, 0.10), (0, 1.0, -0.05)], [0.010, 0.026, 0.012]), *cheeks,
              *[path([(s * 0.03, y, z), (s * 0.15, y - 0.01, z + 0.035), (s * 0.25, y - 0.04, z + 0.13)], [0.030, 0.030, 0.008]) for s in SIDES for y, z in ((0.90, -0.165), (0.80, -0.215))], tris=520), P('#d9707a', 50, shade=None).add(ell((0, 0.717, 0.318), (0.036, 0.024, 0.020)))],
        tail=[tail, *[on(tail, dark, ell(p, r), grow=0.007, tris=90) for p, r in (((-0.380, 0.53, -0.300), 0.105), ((-0.375, 0.32, -0.345), 0.078), ((-0.325, 0.185, -0.36), 0.076), ((-0.225, 0.11, -0.335), 0.072))]],
        young=[P('#fff7ea', 110).add(*[lock((0.055 * i, 0.47, 0.155), (0.065 * i, 0.40, 0.225), (0.035 * i, 0.28, 0.200), 0.056, 0.008) for i in (-1, 0, 1)], k=0.015)],
        younghead=[P('#fff7ea', 120).add(*[lock((s * 0.27, 0.70 - 0.05 * i, 0.06), (s * (0.36 - 0.02 * i), 0.67 - 0.06 * i, 0.07), (s * (0.40 - 0.05 * i), 0.60 - 0.055 * i, 0.09), 0.048, 0.008) for i in range(3)], k=0.012) for s in SIDES],
    )
    return m.face(head, 'eyes', 'round', 0.800, 0.43, part='head').face(muzzle, 'mouth', 'smile', 0.640, 0.15, part='head')


def dino():
    """The baby T-rex: a big smile, tiny arms, stripes and a row of orange spikes."""
    dark, spike = '#3f7fa8', '#f59a4a'
    body = coat(600).add(ell((0, 0.31, -0.02), (0.225, 0.245, 0.215)), k=0.05)
    for s in SIDES:
        body.add(ell((s * 0.165, 0.150, 0.045), (0.105, 0.130, 0.130)), ell((s * 0.150, 0.045, 0.125), (0.075, 0.045, 0.110)), k=0.045)
        body.add(cap((s * 0.155, 0.415, 0.10), (s * 0.155, 0.345, 0.215), 0.038, 0.030), k=0.025)
    head = coat(760).add(ell((0, 0.765, 0.02), (0.265, 0.225, 0.240)), ell((0, 0.705, 0.215), (0.215, 0.140, 0.175)), ell((0, 0.765, 0.290), (0.130, 0.070, 0.075)), k=0.08)
    jaw = P('#fbeebc', 200).add(ell((0, 0.612, 0.185), (0.180, 0.070, 0.165)))
    tail = coat(280).add(path(bend((0, 0.21, -0.14), (0.0, 0.04, -0.60), (-0.10, 0.17, -0.74), 8), [0.135, 0.122, 0.105, 0.088, 0.070, 0.053, 0.036, 0.018]))
    spikes = lambda rows: [P(spike, 44).add(path([(0, y, z), (0, y + dy, z - dz)], [r, 0.010], flat=((1, 0, 0), 0.55))) for y, z, dy, dz, r in rows]
    m = Model(
        body=[body, on(body, '#fbeebc', ell((0, 0.29, 0.16), (0.140, 0.22, 0.14)), tris=230), on(body, dark, *[path([(s * 0.08, y + 0.02, -0.24), (s * 0.19, y, -0.13), (s * 0.24, y - 0.05, 0.0)], [0.022, 0.030, 0.008]) for s in SIDES for y in (0.43, 0.30)], tris=300),
              *[P('#fffdf6', 24).add(ell((s * 0.150 + x, 0.034, 0.222), (0.022, 0.022, 0.022))) for s in SIDES for x in (-0.046, 0, 0.046)]],
        scarf=bandana((0, 0.525, 0.02), 0.145),
        head=[head, jaw, on(head, dark, *[path([(s * 0.03, 0.985 - 0.02 * i, 0.06 - 0.12 * i), (s * 0.15, 0.945 - 0.02 * i, 0.04 - 0.12 * i), (s * 0.235, 0.865 - 0.02 * i, 0.03 - 0.11 * i)], [0.016, 0.028, 0.008]) for i in range(2) for s in SIDES], tris=300),
              *[P('#fffdf6', 24, shade=None).add(path([(s * x, 0.640, z), (s * x, 0.598, z)], [0.020, 0.005])) for s in SIDES for x, z in ((0.060, 0.375), (0.130, 0.330))], *[P('#2d5f80', 24, shade=None).add(ell((s * 0.042, 0.800, 0.350), (0.014, 0.010, 0.012))) for s in SIDES],
              *spikes([(0.965, 0.03, 0.095, 0.03, 0.050), (0.940, -0.095, 0.080, 0.055, 0.052), (0.855, -0.185, 0.045, 0.080, 0.048)])],
        tail=[tail, *spikes([(0.205, -0.36, 0.075, 0.035, 0.042), (0.165, -0.49, 0.065, 0.035, 0.036), (0.150, -0.60, 0.050, 0.035, 0.028)])],
        young=spikes([(0.500, -0.170, 0.045, 0.070, 0.050), (0.380, -0.225, 0.030, 0.075, 0.050), (0.260, -0.235, 0.030, 0.070, 0.048)]),
        younghead=[P('#fbe7b2', 70).add(path(bend((s * 0.135, 0.925, 0.06), (s * 0.205, 0.990, 0.07), (s * 0.200, 1.060, 0.03), 5), [0.040, 0.036, 0.028, 0.020, 0.008])) for s in SIDES],
    )
    return m.face(head, 'eyes', 'round', 0.835, 0.42, part='head').face(head, 'mouth', 'smile', 0.690, 0.20, part='head')


def adult_extra(kind):
    """What every grown pet earns: a crown gem and a glowing charm, in its form's colour (the game tints them)."""
    y, z = PETS[kind]

    def bright(v, n):
        return grey(1.0 + 0.10 * n[:, 1])
    out = []
    for g, sh in ((gem('#fff', y + 0.03, 0.055, 0.095, 70), None), (gem('#fff', y - 0.005, 0.030, 0.050, 40, 0.085), None), (gem('#fff', y - 0.005, 0.030, 0.050, 40, -0.085), None)):
        g.colour, g.tint, g.shade, g.glow = bright, True, sh, 1
        for i, (op, prim, k) in enumerate(g.ops):
            g.ops[i] = (op, moved(prim, (0, 0, z)), k)
        out.append(g)
    out.append(P(GOLD, 120).add(torus((0, y - 0.045, z), 0.105, 0.016, squash=(1, 1, 0.92))))
    return out


def egg():
    e = P('#fff3dc', 420).add(ell((0, 0.42, 0), (0.33, 0.40, 0.33)), ell((0, 0.52, 0), (0.27, 0.40, 0.27)), k=0.1)
    return Model(body=[e, on(e, '#f59a4a', *[ell((math.sin(a) * 0.32, y, math.cos(a) * 0.32), 0.085) for a, y in ((0.3, 0.58), (1.6, 0.38), (2.7, 0.60), (3.9, 0.36), (5.1, 0.55), (5.9, 0.30), (0.9, 0.24))], tris=420), *bandana((0, 0.30, 0), 0.31, 1.0)])


# ---- Mascots of the loading picture ------------------------------------------------------------------------------------
def cat(fur=lambda tris: P('#fffaf2', tris), eyes='happy', **extra):
    """The calico cat, sitting and smiling. The pet kucing is the same cat with its eyes open and fur that takes a dye."""
    body = fur(520).add(ell((0, 0.27, -0.06), (0.215, 0.240, 0.215)), ell((0, 0.40, 0.03), (0.150, 0.175, 0.145)), k=0.08)
    for s in SIDES:
        body.add(cap((s * 0.085, 0.33, 0.11), (s * 0.085, 0.055, 0.165), 0.062, 0.056), ell((s * 0.165, 0.10, -0.01), (0.105, 0.105, 0.150)), ell((s * 0.085, 0.045, 0.190), (0.062, 0.045, 0.075)), k=0.035)
    head = fur(720).add(ell((0, 0.765, 0.05), (0.300, 0.245, 0.245)), *[ell((s * 0.12, 0.69, 0.16), (0.125, 0.095, 0.110)) for s in SIDES], k=0.07)
    ears = Piece('#f29b3f', tris=240).add(*[path([(s * 0.185, 0.90, 0.03), (s * 0.235, 1.085, 0.02)], [0.105, 0.018], flat=((0.15 * s, 0, 1), 0.55)) for s in SIDES], k=0.0)
    tail = fur(260).add(path(bend((0.05, 0.13, -0.22), (0.42, 0.02, -0.42), (0.40, 0.50, -0.28), 9), [0.062, 0.066, 0.070, 0.074, 0.076, 0.076, 0.072, 0.064, 0.040]))
    rings = [on(tail, c, ell(p, 0.10), grow=0.006, tris=120) for p, c in (((0.415, 0.47, -0.285), '#f29b3f'), ((0.36, 0.26, -0.355), '#f29b3f'), ((0.24, 0.13, -0.335), '#a8603a'))]
    m = Model(
        body=[body, on(body, '#f29b3f', ell((0.17, 0.30, -0.14), (0.15, 0.16, 0.15)), tris=200), on(body, '#a8603a', ell((-0.17, 0.24, -0.15), (0.13, 0.12, 0.13)), tris=160)],
        scarf=bandana((0, 0.545, 0.045), 0.145),
        head=[head, ears, *[P('#ffc9c4', 60).add(path([(s * 0.190, 0.915, 0.078), (s * 0.228, 1.035, 0.052)], [0.062, 0.012], flat=((0.15 * s, 0, 1), 0.40))) for s in SIDES], on(head, '#f29b3f', ell((0.17, 0.93, 0.05), (0.165, 0.150, 0.26)), ell((-0.19, 0.97, 0.0), (0.12, 0.13, 0.24)), tris=360), on(head, '#a8603a', ell((-0.27, 0.82, 0.02), (0.075, 0.085, 0.16)), tris=100), P('#f28a8a', 40, shade=None).add(ell((0, 0.735, 0.295), (0.024, 0.017, 0.016)))],
        tail=[tail, *rings], **extra)
    return m.face(head, 'eyes', eyes, 0.795, 0.42, part='head').face(head, 'mouth', 'smile', 0.695, 0.17, part='head')


def trex():
    """The big, gentle T-rex: it sits on the hill and smiles at everyone."""
    skin_c, dark, orange = '#bd7a45', '#95587a', '#ee8a3a'
    body = P(skin_c, 1100).add(ell((0, 0.95, -0.10), (0.86, 0.95, 0.80)), ell((0, 1.70, 0.05), (0.60, 0.55, 0.55)), k=0.25)
    for s in SIDES:
        body.add(ell((s * 0.66, 0.52, 0.34), (0.40, 0.52, 0.52)), ell((s * 0.64, 0.17, 0.78), (0.28, 0.17, 0.36)), k=0.14)
    arms = [P(skin_c, 220).add(cap((s * 0.56, 1.52, 0.38), (s * 0.60, 1.22, 0.70), 0.135, 0.105), ell((s * 0.58, 1.17, 0.76), (0.105, 0.09, 0.11)), k=0.05) for s in SIDES]
    head = P(skin_c, 1100).add(ell((0, 2.56, 0.10), (0.70, 0.58, 0.66)), ell((0, 2.44, 0.72), (0.55, 0.38, 0.52)), ell((0, 2.52, 1.02), (0.40, 0.24, 0.26)), cap((0, 1.90, 0.0), (0, 2.35, 0.05), 0.52, 0.55), k=0.20)
    jaw = P('#fbe6cf', 420).add(ell((0, 2.20, 0.62), (0.50, 0.23, 0.50)), ell((0, 2.12, 0.30), (0.50, 0.28, 0.40)), k=0.12)
    teeth = [P('#fffdf6', 26, shade=None).add(path([(math.sin(a) * 0.475, 2.335, 0.66 + math.cos(a) * 0.52), (math.sin(a) * 0.465, 2.215, 0.66 + math.cos(a) * 0.515)], [0.052, 0.010])) for a in np.linspace(-1.25, 1.25, 8)]
    stripes = [on(head, dark, *[path([(s * 0.05, 3.06 - i * 0.05, 0.28 - i * 0.26), (s * 0.40, 2.92 - i * 0.05, 0.22 - i * 0.26), (s * 0.60, 2.70 - i * 0.05, 0.14 - i * 0.24)], [0.045, 0.055, 0.02]) for i in range(3) for s in SIDES], tris=420, grow=0.030),
               on(body, dark, *[path([(s * 0.35, 1.55 - i * 0.30, -0.62 - 0.05 * i), (s * 0.70, 1.42 - i * 0.30, -0.34), (s * 0.84, 1.24 - i * 0.30, -0.05)], [0.05, 0.075, 0.02]) for i in range(3) for s in SIDES], tris=560, grow=0.030)]
    spikes = [P(orange, 60).add(path([(0, y, z), (0, y + dy, z - dz)], [r, 0.02], flat=((1, 0, 0), 0.55))) for y, z, dy, dz, r in ((3.10, 0.20, 0.25, 0.03, 0.14), (3.08, -0.14, 0.24, 0.12, 0.15), (2.86, -0.44, 0.18, 0.20, 0.15), (2.50, -0.56, 0.08, 0.24, 0.14), (2.05, -0.55, 0.05, 0.24, 0.15), (1.62, -0.72, 0.04, 0.26, 0.16), (1.20, -0.88, 0.0, 0.26, 0.15), (0.80, -0.92, -0.04, 0.24, 0.14))]
    tail = P(skin_c, 360).add(path(bend((0, 0.55, -0.60), (0.35, 0.05, -1.75), (1.25, 0.20, -1.70), 9), [0.50, 0.44, 0.38, 0.32, 0.26, 0.20, 0.15, 0.10, 0.05]))
    m = Model(
        body=[body, *arms, on(body, '#fbe6cf', ell((0, 1.02, 0.72), (0.56, 0.80, 0.45)), tris=520, grow=0.035), stripes[1], *spikes[5:], *[P('#fffdf6', 40).add(ell((s * 0.64 + x, 0.085, 1.10), (0.075, 0.075, 0.075))) for s in SIDES for x in (-0.16, 0, 0.16)], *[P('#fffdf6', 24).add(ell((s * 0.58 + x, 1.13, 0.855), 0.028)) for s in SIDES for x in (-0.045, 0.045)],
              *[pc for pc in bandana((0, 1.92, 0.10), 0.60, 0.95, 3.0, False)], *compass((0, 1.52, 0.80), 0.215, None)],
        head=[head, jaw, *teeth, stripes[0], *spikes[:5], *[P('#7a4a33', 40, shade=None).add(ell((s * 0.115, 2.555, 1.262), (0.040, 0.026, 0.03), (0.4, 0, s * 0.4))) for s in SIDES]],
        tail=[tail])
    return m.face(head, 'eyes', 'happy', 2.83, 1.16, part='head', lift=0.02)


def slime():
    b = P('#6cc3f5', 520, shade=(0.86, 1.16)).add(ell((0, 0.25, 0), (0.37, 0.25, 0.33)), ell((0, 0.40, 0), (0.25, 0.21, 0.23)), *[ell((s * 0.36, 0.13, 0.05), (0.10, 0.07, 0.09)) for s in SIDES], k=0.12)
    b.cut(half((0, -1, 0), (0, 0.0, 0)), k=0.03)
    cap_ = [P('#35313f', 120).add(cyl((0, 0.615, 0), 0.155, 0.055, 0.02)), P('#403b4c', 90).add(box((0, 0.685, 0), (0.185, 0.013, 0.185), 0.01, (0, PI / 4, 0))), P(GOLD, 80).add(path([(0, 0.705, 0), (0.17, 0.70, 0.09), (0.20, 0.56, 0.11)], [0.009, 0.009, 0.02]))]
    return Model(body=[b, on(b, '#b6e6ff', ell((-0.15, 0.44, 0.17), (0.07, 0.055, 0.07)), tris=60, shade=None), *cap_]).face(b, 'eyes', 'round', 0.315, 0.36).face(b, 'mouth', 'smile', 0.215, 0.18)


# ---- Monsters --------------------------------------------------------------------------------------------------------
def feet(c, x, z=0.06, r=(0.085, 0.055, 0.115), y=0.05):
    return [P(c, 80).add(ell((s * x, y, z), r)) for s in SIDES]


def leaf(c, a, b, r=0.075, tris=70, up=(0, 1, 0.2)):
    mid = (v3(a) + v3(b)) / 2 + v3(0, 0.05, 0)
    return P(c, tris).add(path(bend(a, mid, b, 5), [0.012, r * 0.8, r, r * 0.7, 0.008], flat=(up, 0.28)))


def sproutling():
    b = P('#8fcf5a', 520, shade=(0.84, 1.12)).add(ell((0, 0.27, 0), (0.395, 0.265, 0.365)), ell((0, 0.47, 0), (0.245, 0.215, 0.230)), k=0.13).cut(half((0, -1, 0), (0, 0.005, 0)), k=0.03)
    return Model(body=[b, on(b, '#cdeeaa', ell((0, 0.17, 0.33), (0.20, 0.14, 0.14)), tris=90), on(b, '#e8fbd0', ell((-0.13, 0.55, 0.15), (0.055, 0.042, 0.07)), tris=40, shade=None), P('#5c8c35', 60).add(path(bend((0, 0.64, 0), (0.01, 0.74, 0.0), (0, 0.80, 0.02), 4), [0.022, 0.020, 0.018, 0.018])),
                       leaf('#5fae45', (0, 0.79, 0.02), (-0.25, 0.92, 0.04), 0.080), leaf('#79c552', (0, 0.79, 0.02), (0.26, 0.94, 0.04), 0.085), *[P('#7bbd49', 60).add(ell((s * 0.335, 0.235, 0.17), (0.075, 0.055, 0.06))) for s in SIDES]]).face(b, 'eyes', 'round', 0.395, 0.45).face(b, 'mouth', 'smile', 0.265, 0.22)


def pebblewing():
    b = P('#93a6bd', 620).add(ell((0, 0.42, 0), (0.340, 0.330, 0.310)), ell((0, 0.60, 0.03), (0.265, 0.230, 0.250)), k=0.10)
    beak = P('#f59a3c', 90).add(path([(0, 0.555, 0.27), (0, 0.535, 0.385)], [0.060, 0.014], flat=((0, 1, 0), 0.75)))
    wings = [P('#73879f', 170).add(*[path(bend((s * 0.27, 0.52 - i * 0.06, 0.02), (s * 0.43, 0.50 - i * 0.07, -0.02), (s * (0.44 - i * 0.03), 0.30 - i * 0.055, -0.09), 5), [0.045, 0.060, 0.062, 0.050, 0.014], flat=((1, 0.2, 0), 0.45)) for i in range(3)], k=0.012) for s in SIDES]
    tuft = P('#73879f', 120).add(*[lock((0.02 * i, 0.80, 0.02), (0.05 * i, 0.93, -0.01), (0.10 * i, 0.95, -0.09), 0.045, 0.008) for i in (-1, 0, 1)], k=0.01)
    return Model(body=[b, on(b, '#eef3f8', ell((0, 0.33, 0.26), (0.22, 0.24, 0.16)), tris=170), beak, tuft, *wings, *[P('#f59a3c', 90).add(cap((s * 0.12, 0.13, 0.03), (s * 0.12, 0.045, 0.04), 0.026), *[cap((s * 0.12, 0.028, 0.05), (s * 0.12 + x, 0.022, 0.13), 0.022, 0.014) for x in (-0.05, 0, 0.05)], k=0.015) for s in SIDES],
                       *[P('#c3d0df', 40).add(ell(p, (0.045, 0.035, 0.04))) for p in ((0.22, 0.66, -0.13), (-0.20, 0.62, -0.17), (0.05, 0.62, -0.23), (0.28, 0.40, -0.17), (-0.25, 0.36, -0.18))]]).face(b, 'eyes', 'round', 0.635, 0.42)


def dinobud():
    c, or_ = '#e08a4c', '#d8433b'
    b = P(c, 520).add(ell((0, 0.30, -0.03), (0.260, 0.265, 0.250)), k=0.06)
    for s in SIDES:
        b.add(ell((s * 0.165, 0.075, 0.05), (0.105, 0.075, 0.145)), cap((s * 0.20, 0.40, 0.10), (s * 0.23, 0.31, 0.21), 0.050, 0.042), k=0.045)
    b.add(path(bend((0, 0.22, -0.18), (0, 0.08, -0.52), (0, 0.30, -0.66), 6), [0.16, 0.13, 0.105, 0.08, 0.055, 0.02]), k=0.08)
    head = P(c, 640).add(ell((0, 0.765, 0.04), (0.300, 0.250, 0.265)), ell((0, 0.690, 0.215), (0.215, 0.140, 0.155)), k=0.09)
    return Model(body=[b, on(b, CREAM, ell((0, 0.27, 0.19), (0.165, 0.22, 0.14)), tris=170), *[P(or_, 40).add(path([(0, y, z), (0, y + dy, z - dz)], [0.052, 0.008], flat=((1, 0, 0), 0.6))) for y, z, dy, dz in ((1.00, 0.05, 0.10, 0.02), (0.955, -0.10, 0.09, 0.06), (0.82, -0.215, 0.05, 0.09), (0.50, -0.23, 0.05, 0.08), (0.32, -0.36, 0.06, 0.06))], *[P('#fffdf6', 24).add(ell((s * 0.165 + x, 0.045, 0.180), 0.024)) for s in SIDES for x in (-0.055, 0, 0.055)]],
                 head=[head, *[P('#fffdf6', 24, shade=None).add(path([(s * 0.10, 0.655, 0.335), (s * 0.10, 0.612, 0.338)], [0.018, 0.005])) for s in SIDES]]).face(head, 'eyes', 'round', 0.830, 0.45, part='head').face(head, 'mouth', 'smile', 0.662, 0.17, part='head')


def hornbill():
    b = P('#3b3a46', 520).add(ell((0, 0.38, 0), (0.265, 0.285, 0.280)), k=0.05)
    head = P('#3b3a46', 520).add(ell((0, 0.76, 0.05), (0.240, 0.220, 0.225)), cap((0, 0.52, 0.02), (0, 0.70, 0.04), 0.15, 0.17), k=0.06)
    wings = [P('#2c2b36', 170).add(*[path(bend((s * 0.20, 0.50 - i * 0.05, 0.02), (s * 0.35, 0.46 - i * 0.06, -0.04), (s * (0.33 - i * 0.03), 0.24 - i * 0.04, -0.14), 5), [0.040, 0.058, 0.060, 0.048, 0.012], flat=((1, 0.2, 0), 0.45)) for i in range(3)], k=0.012) for s in SIDES]
    return Model(body=[b, on(b, '#fbf7ee', ell((0, 0.30, 0.21), (0.17, 0.22, 0.15)), tris=160), *wings, P('#3b3a46', 130).add(path([(0, 0.32, -0.22), (0, 0.27, -0.55)], [0.09, 0.13], flat=((0, 1, 0.2), 0.25))), P('#fbf7ee', 90).add(path([(0, 0.285, -0.44), (0, 0.275, -0.52)], [0.128, 0.135], flat=((0, 1, 0.2), 0.27))),
                       *[P('#f5b93c', 90).add(cap((s * 0.10, 0.12, 0.03), (s * 0.10, 0.045, 0.04), 0.026), *[cap((s * 0.10, 0.026, 0.05), (s * 0.10 + x, 0.022, 0.13), 0.022, 0.014) for x in (-0.05, 0, 0.05)], k=0.015) for s in SIDES]],
                 head=[head, P('#f5b93c', 160).add(path(bend((0, 0.735, 0.22), (0, 0.75, 0.44), (0, 0.62, 0.56), 6), [0.090, 0.082, 0.070, 0.055, 0.038, 0.012], flat=((1, 0, 0), 0.8))), P('#f0702f', 150).add(path(bend((0, 0.90, 0.16), (0, 0.98, 0.34), (0, 1.09, 0.42), 6), [0.050, 0.068, 0.068, 0.058, 0.044, 0.018])), P('#f28a8a', 50).add(path([(0, 0.695, 0.27), (0, 0.66, 0.45)], [0.045, 0.012]))]).face(head, 'eyes', 'round', 0.820, 0.37, part='head')


def tapir():
    b = P('#7a5542', 560).add(ell((0, 0.38, -0.07), (0.265, 0.245, 0.340)), k=0.05)
    legs4(b, 0.150, 0.14, -0.26, 0.28, 0.070)
    head = P('#7a5542', 560).add(ell((0, 0.62, 0.23), (0.235, 0.210, 0.220)), path(bend((0, 0.60, 0.40), (0, 0.60, 0.56), (0, 0.49, 0.60), 5), [0.115, 0.098, 0.082, 0.070, 0.056]), k=0.07)
    return Model(body=[b, *[on(b, CREAM, box((0, 0.46, z), (0.4, 0.22, 0.026), 0.02), tris=130) for z in (-0.32, -0.20, -0.08, 0.04)], *paws('#4b3328', 0.150, 0.14, -0.26, 0.066), P('#7a5542', 40).add(ell((0, 0.44, -0.415), (0.03, 0.05, 0.03)))],
                 head=[head, *[P('#7a5542', 80).add(ell((s * 0.165, 0.815, 0.18), (0.055, 0.078, 0.035), (0, 0, s * -0.3))) for s in SIDES], *[P('#f3c9b4', 40).add(ell((s * 0.165, 0.815, 0.208), (0.032, 0.050, 0.018), (0, 0, s * -0.3))) for s in SIDES], *[P(INK, 24, shade=None).add(ell((s * 0.022, 0.482, 0.652), 0.010)) for s in SIDES]]).face(head, 'eyes', 'round', 0.670, 0.38, part='head')


def pangolin():
    skin_c, plate, edge = '#e8c08c', '#a9743f', '#c99252'
    b = P(skin_c, 420).add(ell((0, 0.29, -0.05), (0.250, 0.225, 0.330)), path(bend((0, 0.24, -0.30), (0, 0.10, -0.62), (0.10, 0.16, -0.78), 6), [0.18, 0.15, 0.12, 0.09, 0.06, 0.03]), k=0.07)
    legs4(b, 0.150, 0.14, -0.20, 0.22, 0.062)
    scales = []
    for i, (z, y0, rx, ry) in enumerate(((0.16, 0.29, 0.245, 0.225), (0.04, 0.30, 0.270, 0.245), (-0.08, 0.30, 0.275, 0.250), (-0.20, 0.29, 0.260, 0.235), (-0.32, 0.26, 0.215, 0.190), (-0.44, 0.21, 0.165, 0.145), (-0.55, 0.17, 0.125, 0.110))):
        n = 7 if i < 4 else 5
        p = P(plate if i % 2 else edge, 42 * n, shade=(0.8, 1.12))
        for a in np.linspace(-1.25, 1.25, n) + (0.12 if i % 2 else 0):
            p.add(ell((math.sin(a) * rx, y0 + math.cos(a) * ry, z), (0.072, 0.024, 0.088), (-0.30, 0, -a)), k=0.004)
        scales.append(p)
    head = P(skin_c, 420).add(ell((0, 0.46, 0.27), (0.190, 0.165, 0.180)), path([(0, 0.43, 0.40), (0, 0.40, 0.53)], [0.095, 0.050]), k=0.06)
    return Model(body=[b, *scales, *paws('#8a5a34', 0.150, 0.14, -0.20, 0.060)],
                 head=[head, *[P(plate if i % 2 else edge, 40).add(ell((x, y, z), (0.068, 0.024, 0.085), (-0.5, 0, -x * 3))) for i, (x, y, z) in enumerate(((0, 0.625, 0.24), (-0.11, 0.60, 0.22), (0.11, 0.60, 0.22), (0, 0.600, 0.13), (-0.12, 0.56, 0.12), (0.12, 0.56, 0.12)))], P(INK, 40, shade=None).add(ell((0, 0.418, 0.578), (0.022, 0.018, 0.014))), *[P(skin_c, 50).add(ell((s * 0.185, 0.505, 0.24), (0.025, 0.045, 0.04))) for s in SIDES]]).face(head, 'eyes', 'round', 0.490, 0.32, part='head')


def cubelet():
    b = P('#fff7e8', 420).add(box((0, 0.42, 0), (0.315, 0.300, 0.300), 0.10))
    pips = [P(INK, 40, shade=None).add(ell((x, 0.722, z), (0.045, 0.012, 0.045))) for x, z in ((-0.14, -0.14), (0, 0), (0.14, 0.14))] + [P(RED, 40, shade=None).add(ell((s * 0.317, y, z), (0.012, 0.045, 0.045))) for s in SIDES for y, z in ((0.54, 0.12), (0.30, -0.12))]
    return Model(body=[b, *pips, *feet('#f5b93c', 0.145, 0.05), *[P('#f5b93c', 70).add(cap((s * 0.31, 0.36, 0.08), (s * 0.40, 0.29, 0.14), 0.040, 0.046)) for s in SIDES], P(RED, 90).add(torus((0, 0.165, 0), 0.255, 0.028, squash=(1, 1, 0.96)))]).face(b, 'eyes', 'round', 0.500, 0.44).face(b, 'mouth', 'smile', 0.355, 0.23)


def hexowl():
    b = P('#8a72c4', 620).add(ell((0, 0.40, 0), (0.310, 0.330, 0.280)), ell((0, 0.63, 0.02), (0.300, 0.225, 0.255)), k=0.08)
    b.add(*[path([(s * 0.18, 0.80, 0.03), (s * 0.27, 0.985, 0.02)], [0.085, 0.012]) for s in SIDES], k=0.05)

    def hexa(c, r, d, y, x, z, t=70):
        from sculpt import _placed

        def f(p):
            q = np.abs(p)
            return np.maximum(np.maximum(q[..., 0] * 0.866 + q[..., 1] * 0.5, q[..., 1]) - r, q[..., 2] - d)
        return P(c, t).add(_placed(f, (x, y, z), None, v3(r * 1.16, r, d)))
    disc = on(b, '#efe6ff', *[ell((s * 0.115, 0.645, 0.26), (0.135, 0.140, 0.12)) for s in SIDES], tris=200)
    return Model(body=[b, disc, on(b, '#cbbaf0', ell((0, 0.30, 0.24), (0.19, 0.19, 0.14)), tris=130), *[hexa('#a48fdd', 0.036, 0.012, y, x, 0.268 - abs(x) * 0.25 - (0.36 - y) * 0.05) for y, x in ((0.36, 0), (0.29, -0.07), (0.29, 0.07), (0.22, 0))],
                       P('#f5b93c', 60).add(path([(0, 0.605, 0.275), (0, 0.545, 0.320)], [0.040, 0.008], flat=((1, 0, 0), 0.8))), *[P(GOLD, 130, shade=None).add(torus((s * 0.112, 0.655, 0.300), 0.098, 0.011, (PI / 2, 0, s * -0.22))) for s in SIDES], *[P('#6f58a8', 150).add(ell((s * 0.300, 0.37, -0.01), (0.055, 0.195, 0.150), (0, 0, s * 0.16))) for s in SIDES], *feet('#f5b93c', 0.115, 0.12, (0.070, 0.042, 0.085), 0.040)]).face(b, 'eyes', 'round', 0.655, 0.40, lift=0.016)


def pisnake():
    c = '#79c763'
    b = P(c, 640).add(path([(-0.42, 0.66, 0), (-0.36, 0.76, 0), (-0.20, 0.79, 0), (0.05, 0.77, 0), (0.30, 0.80, 0), (0.42, 0.85, 0.02)], [0.060, 0.090, 0.100, 0.105, 0.110, 0.120]), path([(-0.20, 0.77, 0), (-0.21, 0.45, 0), (-0.24, 0.10, 0.02), (-0.34, 0.075, 0.06)], [0.100, 0.100, 0.095, 0.070]), path([(0.20, 0.77, 0), (0.20, 0.45, 0), (0.22, 0.14, 0), (0.33, 0.085, 0.04), (0.42, 0.15, 0.05)], [0.100, 0.100, 0.095, 0.080, 0.030]), k=0.04)
    head = P(c, 520).add(ell((0.44, 0.90, 0.07), (0.200, 0.170, 0.185)), ell((0.44, 0.85, 0.20), (0.125, 0.085, 0.095)), k=0.05)
    return Model(body=[b, *[on(b, '#fbe08a', ell((x, 0.80, 0.09), 0.050), tris=50) for x in (-0.28, -0.11, 0.06)], *[on(b, '#5aa34a', box((x, y, 0), (0.13, 0.026, 0.13), 0.01), tris=90) for x, y in ((-0.21, 0.56), (-0.225, 0.40), (-0.235, 0.24), (0.20, 0.56), (0.205, 0.40), (0.215, 0.24))]],
                 head=[head, P(RED, 50, shade=None).add(cap((0.44, 0.815, 0.285), (0.44, 0.795, 0.375), 0.013), cap((0.44, 0.795, 0.375), (0.415, 0.79, 0.41), 0.010), cap((0.44, 0.795, 0.375), (0.465, 0.79, 0.41), 0.010), k=0.004)]).face(head, 'eyes', 'round', 0.940, 0.32, 0.44, part='head')


def bugsy():
    shell = P('#3fb881', 560, shade=(0.80, 1.16)).add(ell((0, 0.31, -0.10), (0.370, 0.290, 0.390))).cut(half((0, -1, 0), (0, 0.13, 0)), k=0.04).cut(box((0, 0.62, -0.12), (0.010, 0.20, 0.45), 0.006), k=0.02)
    head = P('#3a3f58', 460).add(ell((0, 0.36, 0.27), (0.245, 0.220, 0.200)))
    return Model(body=[shell, *[on(shell, '#2b8a5f', ell((s * x, y, z), 0.070), tris=60) for s in SIDES for x, y, z in ((0.17, 0.56, -0.05), (0.27, 0.42, -0.24), (0.13, 0.52, -0.33))], P('#2d3146', 240).add(ell((0, 0.17, -0.08), (0.30, 0.10, 0.34))), *[P('#2d3146', 60).add(path([(s * 0.24, 0.17, z), (s * 0.40, 0.17, z * 1.1), (s * 0.43, 0.03, z * 1.2)], [0.034, 0.030, 0.034])) for s in SIDES for z in (0.13, -0.09, -0.30)]],
                 head=[head, *[P('#2d3146', 70).add(path(bend((s * 0.09, 0.53, 0.29), (s * 0.12, 0.72, 0.30), (s * 0.22, 0.78, 0.36), 5), [0.018] * 5)) for s in SIDES], *[P('#ffd257', 50, glow=1).add(ell((s * 0.225, 0.795, 0.365), 0.044)) for s in SIDES]]).face(head, 'eyes', 'round', 0.395, 0.36, part='head').face(head, 'mouth', 'smile', 0.275, 0.17, part='head')


def bytebot():
    b = P('#dfe7f3', 300).add(box((0, 0.38, 0), (0.245, 0.185, 0.200), 0.08))
    head = P('#f4f7fc', 360).add(box((0, 0.79, 0.0), (0.300, 0.215, 0.235), 0.11))
    screen = P('#2d3452', 200, shade=(0.9, 1.05)).add(box((0, 0.79, 0.225), (0.235, 0.150, 0.022), 0.02))
    return Model(body=[b, P('#4fe0cf', 70, glow=1).add(ell((0, 0.41, 0.200), (0.062, 0.062, 0.018))), *[P('#5b9fd0', 80).add(box((s * 0.135, 0.29, 0.198), (0.055, 0.020, 0.012), 0.008)) for s in SIDES], *[P('#4a5272', 130).add(cyl((s * 0.225, 0.125, 0), 0.125, 0.052, 0.03, (0, 0, PI / 2))) for s in SIDES], *[P('#c9d3e4', 60).add(cyl((s * 0.285, 0.125, 0), 0.055, 0.012, 0.006, (0, 0, PI / 2))) for s in SIDES], *[P('#b9c6db', 90).add(path(bend((s * 0.24, 0.45, 0.02), (s * 0.40, 0.44, 0.05), (s * 0.40, 0.28, 0.12), 5), [0.036, 0.034, 0.034, 0.036, 0.050])) for s in SIDES]],
                 head=[head, screen, *[P('#5b9fd0', 90).add(cyl((s * 0.305, 0.79, 0), 0.080, 0.028, 0.012, (0, 0, PI / 2))) for s in SIDES], P('#8d99b3', 40).add(cap((0, 0.99, 0), (0, 1.12, 0), 0.016)), P('#ff6fae', 50, glow=1).add(ell((0, 1.145, 0), 0.050))]).face(screen, 'eyes', 'screen', 0.812, 0.40, part='head').face(screen, 'mouth', 'screen', 0.715, 0.20, part='head')


def loopy():
    b = P('#ff9445', 620).add(torus((0, 0.43, 0), 0.315, 0.088, (PI / 2, 0, 0)), path([(-0.10, 0.10, 0), (-0.32, 0.06, 0.05), (-0.46, 0.09, 0.03)], [0.080, 0.062, 0.050]), k=0.05)
    head = P('#3a3f58', 420).add(box((0.24, 0.82, 0.06), (0.215, 0.180, 0.190), 0.09))
    return Model(body=[b, *[on(b, '#ffd08a', ell((math.cos(a) * 0.315, 0.43 + math.sin(a) * 0.315, 0), (0.06, 0.06, 0.2), (0, 0, a)), tris=80) for a in (2.0, 2.9, 3.9, 4.9, 5.8)], *feet('#3a3f58', 0.12, 0.05, (0.075, 0.045, 0.095), 0.042)],
                 head=[head, *[P('#ffd257', 60, glow=1).add(box((0.24 + x, 1.045, 0.06), (0.024, 0.065, 0.045), 0.014)) for x in (-0.085, 0.085)], P('#ff9445', 90).add(cyl((0.24, 0.635, 0.05), 0.105, 0.030, 0.012))]).face(head, 'eyes', 'round', 0.855, 0.34, 0.24, part='head').face(head, 'mouth', 'smile', 0.745, 0.16, 0.24, part='head')


def book(at, half_, cover, rot=None, tris=130):
    x, y, z = at
    w, h, d = half_
    return [P(cover, tris).add(box((x, y - h * 0.82, z), (w, h * 0.22, d), h * 0.2, rot), box((x, y + h * 0.82, z), (w, h * 0.22, d), h * 0.2, rot), box((x - w * 0.94, y, z), (w * 0.08, h, d), h * 0.2, rot), k=0.0), P('#fff6e0', 70, shade=(0.86, 1.0)).add(box((x + w * 0.02, y, z), (w * 0.93, h * 0.78, d * 0.93), h * 0.1, rot))]


def wordworm():
    segs = P('#94cc56', 420).add(ell((0, 0.27, -0.24), (0.145, 0.125, 0.140)), ell((0, 0.315, -0.06), (0.165, 0.155, 0.150)), ell((0, 0.40, 0.09), (0.165, 0.165, 0.150)), k=0.025)
    head = P('#a9dc68', 520).add(ell((0, 0.66, 0.15), (0.240, 0.215, 0.215)))
    return Model(body=[*book((0, 0.08, 0), (0.34, 0.08, 0.30), '#d8433b'), segs, on(segs, '#d6f0a4', ell((0, 0.34, 0.20), (0.10, 0.18, 0.09)), tris=100)],
                 head=[head, *[P('#6da53b', 60).add(path(bend((s * 0.08, 0.85, 0.14), (s * 0.11, 0.98, 0.12), (s * 0.18, 1.02, 0.15), 4), [0.016] * 4), ell((s * 0.185, 1.03, 0.155), 0.036), k=0.01) for s in SIDES], *[P('#5a3a2a', 130, shade=None).add(torus((s * 0.098, 0.685, 0.365), 0.088, 0.011, (PI / 2, 0, s * -0.25))) for s in SIDES]]).face(head, 'eyes', 'round', 0.685, 0.36, part='head', lift=0.010).face(head, 'mouth', 'smile', 0.565, 0.18, part='head')


def alphabat():
    b = P('#7a62b8', 620).add(ell((0, 0.62, 0), (0.270, 0.260, 0.235)), *[path([(s * 0.13, 0.80, 0.02), (s * 0.21, 1.02, 0.01)], [0.085, 0.012], flat=((0, 0, 1), 0.7)) for s in SIDES], k=0.04)
    wings = []
    for s in SIDES:
        w = P('#5e4a98', 330).add(path([(s * 0.20, 0.68, -0.02), (s * 0.45, 0.88, -0.05), (s * 0.70, 0.80, -0.06)], [0.035, 0.030, 0.018]), *[path([(s * 0.45, 0.86, -0.05), (s * x1, y1, -0.05)], [0.11, 0.050], flat=((0, 0, 1), 0.16)) for x1, y1 in ((0.68, 0.66), (0.52, 0.56), (0.36, 0.56), (0.24, 0.60))], k=0.03)
        wings.append(w)
    legs = [P('#4a3a7a', 60).add(cap((s * 0.09, 0.40, 0.02), (s * 0.09, 0.06, 0.03), 0.026), ell((s * 0.09, 0.035, 0.06), (0.055, 0.035, 0.075)), k=0.02) for s in SIDES]
    return Model(body=[b, on(b, '#c9b6f0', ell((0, 0.55, 0.20), (0.15, 0.17, 0.10)), tris=110), *[P('#f3b6cc', 50).add(path([(s * 0.14, 0.83, 0.055), (s * 0.195, 0.955, 0.035)], [0.045, 0.008], flat=((0, 0, 1), 0.5))) for s in SIDES], *wings, *legs,
                       *letters('A', (-0.50, 0.72, 0.005), 0.10, GOLD), *letters('B', (0.50, 0.72, 0.005), 0.10, GOLD)]).face(b, 'eyes', 'round', 0.665, 0.40).face(b, 'mouth', 'cheeky', 0.525, 0.20)


STROKES = {'A': [((-0.5, -0.6), (0, 0.6)), ((0.5, -0.6), (0, 0.6)), ((-0.27, -0.1), (0.27, -0.1))], 'B': [((-0.4, -0.6), (-0.4, 0.6)), ((-0.4, 0.6), (0.25, 0.32)), ((0.25, 0.32), (-0.4, 0.03)), ((-0.4, 0.03), (0.35, -0.30)), ((0.35, -0.30), (-0.4, -0.6))],
           'C': [((0.4, 0.4), (0, 0.6)), ((0, 0.6), (-0.45, 0.2)), ((-0.45, 0.2), (-0.45, -0.2)), ((-0.45, -0.2), (0, -0.6)), ((0, -0.6), (0.4, -0.4))]}


def letters(ch, at, size, c, rot=None):
    m = euler(rot) if rot else np.eye(3, dtype=F)
    pt = lambda q: v3(at) + m @ v3(q[0] * size, q[1] * size, 0)
    return [P(c, 190, shade=None).add(*[cap(pt(a), pt(b), size * 0.13) for a, b in STROKES[ch]], k=0.0)]


def commaleon():
    c = '#53c08f'
    curl = [(0.0, 0.34 + 0.0, -0.30), (0, 0.30, -0.44), (0, 0.30, -0.57), (0, 0.38, -0.66), (0, 0.49, -0.66), (0, 0.56, -0.58), (0, 0.54, -0.49), (0, 0.46, -0.47), (0, 0.43, -0.53)]
    b = P(c, 640).add(ell((0, 0.34, -0.06), (0.205, 0.195, 0.290)), path(curl, [0.13, 0.095, 0.080, 0.070, 0.060, 0.052, 0.045, 0.040, 0.036]), k=0.05)
    legs4(b, 0.150, 0.10, -0.20, 0.26, 0.050)
    head = P(c, 620).add(ell((0, 0.58, 0.20), (0.255, 0.215, 0.225)), path([(0, 0.70, 0.10), (0, 0.86, -0.08)], [0.14, 0.03], flat=((1, 0, 0), 0.55)), k=0.07)
    return Model(body=[b, on(b, '#c9f2d6', ell((0, 0.22, 0.0), (0.14, 0.10, 0.28)), tris=110), *[P('#f5b93c', 40).add(path([(0, y, z), (0, y + 0.07, z - 0.03)], [0.034, 0.006], flat=((1, 0, 0), 0.6))) for y, z in ((0.525, -0.02), (0.53, -0.13), (0.50, -0.24))], *[on(b, '#2f9a6c', ell((s * 0.17, y, z), 0.045), tris=40) for s in SIDES for y, z in ((0.42, -0.06), (0.36, -0.20), (0.33, 0.06))], *paws('#2f9a6c', 0.150, 0.10, -0.20, 0.052)],
                 head=[head, *[on(head, '#8fe0b8', ell((s * 0.235, 0.52, 0.22), (0.055, 0.05, 0.08)), tris=50) for s in SIDES], *[P('#f5b93c', 40).add(path([(0, y, z), (0, y + 0.06, z - 0.04)], [0.030, 0.006], flat=((1, 0, 0), 0.6))) for y, z in ((0.855, -0.03), (0.80, 0.05))]]).face(head, 'eyes', 'round', 0.625, 0.41, part='head').face(head, 'mouth', 'smile', 0.480, 0.20, part='head')


# ---- Bosses ----------------------------------------------------------------------------------------------------------
def stone(c, tris, *shapes, k=0.05, lump=0.018, seed=1):
    return P(c, tris, shade=(0.80, 1.10)).add(*shapes, k=k).lumps(noise(lump, 5.5, seed))


def guardian():
    """The mossy stone golem of Greenhaven, with a kind face and a glowing rune."""
    body = stone('#b3b1c4', 760, box((0, 1.05, 0), (0.62, 0.62, 0.46), 0.26), ell((0, 0.62, 0), (0.50, 0.34, 0.42)), k=0.12)
    head = stone('#c0becf', 560, box((0, 1.72, 0.06), (0.46, 0.34, 0.38), 0.20), k=0.05, seed=2)
    arms = [stone('#a3a0b8', 420, ell((s * 0.80, 1.32, 0.0), (0.28, 0.27, 0.28)), cap((s * 0.90, 1.05, 0.06), (s * 0.92, 0.62, 0.16), 0.19, 0.25), ell((s * 0.92, 0.50, 0.20), (0.27, 0.23, 0.26)), k=0.05, seed=3 + s) for s in SIDES]
    legs = [stone('#a3a0b8', 260, ell((s * 0.33, 0.24, 0.05), (0.27, 0.25, 0.31)), seed=5 + s).cut(half((0, -1, 0), (0, 0.0, 0)), k=0.03) for s in SIDES]
    moss = [on(head, '#7cb94a', ell((0, 2.08, 0.0), (0.60, 0.20, 0.55)), grow=0.035, tris=280, k=0.04), *[on(a, '#7cb94a', ell((s * 0.80, 1.56, 0.0), (0.32, 0.12, 0.32)), grow=0.030, tris=150, k=0.03) for a, s in zip(arms, SIDES)], on(body, '#7cb94a', ell((0.42, 1.58, 0.10), (0.30, 0.13, 0.35)), grow=0.03, tris=130, k=0.03)]
    plants = [leaf('#5fae45', (0, 2.06, 0), (-0.22, 2.34, 0.04), 0.085), leaf('#79c552', (0, 2.06, 0), (0.24, 2.36, 0.04), 0.090), leaf('#8fd45f', (0, 2.06, -0.02), (0.02, 2.42, -0.05), 0.075), *flowers_at([(-0.27, 2.12, 0.20), (0.30, 2.11, 0.18), (0.82, 1.65, 0.08)])]
    return Model(body=[body, *arms, *legs, *moss[1:], gem_at('#6fd4ff', (0, 1.02, 0.47), 0.15, 0.20), P(GOLD, 200).add(torus((0, 1.02, 0.455), 0.205, 0.026, (PI / 2, 0, 0))), on(body, '#8f8ca6', path([(-0.45, 1.35, 0.45), (-0.36, 1.22, 0.45), (-0.42, 1.10, 0.45)], [0.018] * 3), grow=0.004, tris=60)], head=[head, moss[0], *plants]).face(head, 'eyes', 'happy', 1.80, 0.74, part='head', lift=0.03).face(head, 'mouth', 'smile', 1.555, 0.36, part='head', lift=0.03)


def flowers_at(pts, r=0.055, cs=('#ffb3cb', '#fff5f8', '#ffd66b')):
    out = []
    for i, (x, y, z) in enumerate(pts):
        out += [P(cs[i % len(cs)], 90).add(*[ell((x + math.cos(a) * r, y + 0.01, z + math.sin(a) * r), (r * 0.7, r * 0.30, r * 0.7)) for a in np.arange(5) * 2 * PI / 5], k=0.008), P(GOLD, 26, shade=None).add(ell((x, y + 0.02, z), r * 0.42))]
    return out


def gem_at(c, at, rx, ry, tris=80):
    g = gem(c, 0, rx, ry, tris)
    g.ops = [(op, moved(p, at), k) for op, p, k in g.ops]
    return g


def raja_rafflesia():
    core = P('#f2a65a', 420).add(ell((0, 1.20, 0.05), (0.44, 0.40, 0.38)))
    petals = P('#d9453a', 900, shade=(0.82, 1.08))
    spots = []
    for i in range(5):
        a = i * 2 * PI / 5 + PI / 2
        cx, cy = math.cos(a), math.sin(a)
        petals.add(path([(cx * 0.30, 1.22 + cy * 0.28, -0.04), (cx * 0.62, 1.24 + cy * 0.58, 0.02), (cx * 0.88, 1.25 + cy * 0.80, 0.10)], [0.26, 0.34, 0.20], flat=((0, 0, 1), 0.34)), k=0.03)
    for i in range(5):
        a = i * 2 * PI / 5 + PI / 2
        for d, o, r in ((0.64, 0.22, 0.060), (0.60, -0.24, 0.050), (0.82, 0.02, 0.055)):
            spots.append(ell((math.cos(a + o) * d, 1.24 + math.sin(a + o) * d * 0.93, 0.10), (r, r, 0.16)))
    rim = P('#7c1f22', 260).add(torus((0, 1.20, 0.13), 0.40, 0.075, (PI / 2, 0, 0)))
    stem = P('#5c9a45', 260).add(cap((0, 0.92, -0.02), (0, 0.14, 0), 0.17, 0.22))
    roots = [leaf('#4f9a3f' if i % 2 else '#66b34e', (math.cos(a) * 0.12, 0.10, math.sin(a) * 0.12), (math.cos(a) * 0.86, 0.16, math.sin(a) * 0.80), 0.20, 110, (0, 1, 0)) for i, a in enumerate(np.arange(7) * 2 * PI / 7 + 0.2)]
    arms = [P('#5c9a45', 150).add(path(bend((s * 0.14, 0.66, 0.02), (s * 0.55, 0.56, 0.08), (s * 0.72, 0.86, 0.16), 6), [0.070, 0.062, 0.056, 0.052, 0.048, 0.040])) for s in SIDES] + [leaf('#66b34e', (s * 0.70, 0.84, 0.16), (s * 0.96, 1.02, 0.20), 0.12, 80) for s in SIDES]
    crown = [P('#ffd257', 40, glow=1).add(path([(math.cos(a) * 0.12, 1.55, 0.10 + math.sin(a) * 0.10), (math.cos(a) * 0.22, 1.86 + 0.05 * (i % 2), 0.10 + math.sin(a) * 0.18)], [0.035, 0.012])) for i, a in enumerate(np.arange(6) * PI / 3)]
    return Model(body=[stem, *roots, *arms], head=[petals, on(petals, '#fbe9dd', *spots, tris=700), rim, core, *crown]).face(core, 'eyes', 'round', 1.265, 0.58, part='head', lift=0.012).face(core, 'mouth', 'grin', 1.075, 0.32, part='head', lift=0.012)


def abacus_titan():
    body = stone('#bcb3a2', 700, box((0, 1.10, 0), (0.64, 0.58, 0.42), 0.22), k=0.05, seed=7)
    head = stone('#cbc3b3', 520, box((0, 1.98, 0.05), (0.42, 0.32, 0.36), 0.18), k=0.05, seed=8)
    arms = [stone('#a89f8e', 380, ell((s * 0.82, 1.42, 0.0), (0.27, 0.25, 0.27)), cap((s * 0.90, 1.15, 0.05), (s * 0.92, 0.72, 0.14), 0.18, 0.23), ell((s * 0.92, 0.60, 0.18), (0.25, 0.22, 0.25)), k=0.05, seed=9 + s) for s in SIDES]
    legs = [stone('#a89f8e', 240, ell((s * 0.34, 0.30, 0.04), (0.27, 0.31, 0.31)), seed=11 + s).cut(half((0, -1, 0), (0, 0.0, 0)), k=0.03) for s in SIDES]
    beads = []
    cs = ('#e0503f', '#f5b93c', '#5b9fd0', '#7cb94a')
    for r, y in enumerate((0.88, 1.10, 1.32)):
        beads.append(P('#6b4226', 50).add(cap((-0.44, y, 0.475), (0.44, y, 0.475), 0.018)))
        beads += [P(cs[(i + r) % 4], 70).add(ell((-0.32 + i * 0.17 + (r % 2) * 0.10, y, 0.485), (0.066, 0.080, 0.080))) for i in range(4)]
    frame = P('#8f5b34', 380).add(box((0, 1.10, 0.43), (0.52, 0.38, 0.06), 0.03)).cut(box((0, 1.10, 0.50), (0.44, 0.30, 0.08), 0.02))
    crown = [P(GOLD, 200).add(cyl((0, 2.30, 0.03), 0.30, 0.055, 0.02)), *[P(GOLD, 50).add(cap((math.sin(a) * 0.28, 2.33, 0.03 + math.cos(a) * 0.28), (math.sin(a) * 0.31, 2.50, 0.03 + math.cos(a) * 0.31), 0.050, 0.010)) for a in np.arange(7) * 2 * PI / 7], gem_at('#6fd4ff', (0, 2.31, 0.335), 0.055, 0.075, 50)]
    return Model(body=[body, *arms, *legs, frame, P('#5a4032', 90, shade=None).add(box((0, 1.10, 0.425), (0.46, 0.32, 0.02), 0.01)), *beads], head=[head, *crown]).face(head, 'eyes', 'determined', 2.055, 0.66, part='head', lift=0.03).face(head, 'mouth', 'grin', 1.835, 0.34, part='head', lift=0.03)


def glitch_golem():
    def blocks(c, tris, *bs):
        return P(c, tris, shade=(0.82, 1.12)).add(*[box(at, h, 0.045) for at, h in bs], k=0.012)
    body = blocks('#7d6cc4', 900, ((0, 1.10, 0), (0.56, 0.50, 0.38)), ((0.42, 1.50, 0), (0.24, 0.20, 0.30)), ((-0.42, 1.52, 0.02), (0.24, 0.18, 0.28)), ((0.10, 0.62, 0), (0.40, 0.14, 0.32)))
    head = blocks('#a292e0', 620, ((0, 2.02, 0.05), (0.42, 0.33, 0.36)), ((-0.32, 2.36, -0.05), (0.14, 0.12, 0.16)), ((0.36, 2.30, 0.02), (0.10, 0.14, 0.14)))
    arms = [blocks('#6858ac', 460, ((s * 0.86, 1.36, 0), (0.20, 0.24, 0.22)), ((s * 0.92, 0.94, 0.05), (0.17, 0.24, 0.19)), ((s * 0.92, 0.58, 0.12), (0.24, 0.18, 0.24))) for s in SIDES]
    legs = [blocks('#6858ac', 380, ((s * 0.30, 0.34, 0), (0.18, 0.26, 0.20)), ((s * 0.30, 0.11, 0.06), (0.24, 0.11, 0.30))) for s in SIDES]
    bits = [P(('#4fe0cf', '#ff6fcf', '#ffd257')[i % 3], 40, glow=1).add(box(at, (0.055, 0.055, 0.02), 0.012)) for i, at in enumerate(((-0.34, 1.36, 0.385), (-0.10, 1.16, 0.385), (0.22, 1.38, 0.385), (0.36, 0.98, 0.385), (-0.30, 0.86, 0.385), (0.06, 0.84, 0.385), (-0.92, 1.42, 0.225), (0.92, 1.30, 0.225)))]
    loose = [P(('#ff6fcf', '#4fe0cf')[i % 2], 40, glow=1).add(box(at, (0.055, 0.055, 0.055), 0.014, (0.3 * i, 0.4 * i, 0))) for i, at in enumerate(((0.62, 2.50, 0.0), (-0.66, 2.26, 0.1), (0.72, 1.90, -0.1), (-0.62, 1.82, -0.15)))]
    return Model(body=[body, *arms, *legs, *bits], head=[head, *loose, P('#2d3452', 160, shade=None).add(box((0, 2.02, 0.405), (0.345, 0.225, 0.018), 0.016))]).face(Piece('#000').add(box((0, 2.02, 0.41), (0.345, 0.225, 0.02), 0.01)), 'eyes', 'screen', 2.07, 0.62, part='head').face(Piece('#000').add(box((0, 2.02, 0.41), (0.345, 0.225, 0.02), 0.01)), 'mouth', 'screen', 1.90, 0.32, part='head')


def lexicon_dragon():
    c, c2 = '#4a78c9', '#6f9be0'
    body = P(c, 900).add(ell((0, 0.82, -0.05), (0.52, 0.58, 0.58)), cap((0, 1.15, 0.12), (0, 1.62, 0.30), 0.34, 0.30), k=0.15)
    for s in SIDES:
        body.add(ell((s * 0.42, 0.38, 0.12), (0.26, 0.36, 0.36)), ell((s * 0.42, 0.13, 0.36), (0.20, 0.13, 0.27)), cap((s * 0.36, 1.12, 0.34), (s * 0.40, 0.86, 0.60), 0.115, 0.095), k=0.08)
    body.add(path(bend((0, 0.55, -0.45), (0.1, 0.05, -1.35), (0.75, 0.40, -1.35), 8), [0.36, 0.31, 0.26, 0.21, 0.165, 0.12, 0.08, 0.04]), k=0.12)
    head = P(c, 820).add(ell((0, 1.98, 0.38), (0.44, 0.37, 0.40)), ell((0, 1.86, 0.76), (0.30, 0.20, 0.27)), k=0.13)
    horns = [P('#fbe7b2', 110).add(path(bend((s * 0.22, 2.26, 0.26), (s * 0.36, 2.50, 0.10), (s * 0.26, 2.70, -0.02), 6), [0.080, 0.074, 0.064, 0.050, 0.034, 0.012])) for s in SIDES] + [P(c2, 100).add(path(bend((s * 0.38, 2.04, 0.24), (s * 0.60, 2.12, 0.14), (s * 0.70, 2.26, 0.04), 5), [0.05, 0.085, 0.085, 0.06, 0.012], flat=((0, 0.3, 1), 0.35))) for s in SIDES]
    wings = []
    for s in SIDES:  # wings like the pages of an open book, on golden ribs
        ribs = [((s * 1.42, 2.30, -0.62)), ((s * 1.62, 1.82, -0.66)), ((s * 1.42, 1.36, -0.62)), ((s * 1.00, 1.08, -0.56))]
        root = (s * 0.26, 1.34, -0.40)
        for i, (a, b) in enumerate(zip(ribs[:-1], ribs[1:])):
            mid = (v3(a) + v3(b)) / 2
            wings.append(P('#fff3d6' if i % 2 else '#fffaf0', 230, shade=(0.86, 1.04)).add(path([root, v3(root) * 0.45 + mid * 0.55, mid * 0.97 + v3(root) * 0.03], [0.05, 0.255, 0.215], flat=((0.15 * s, 0, 1), 0.12))))
            wings += [P('#c8b48c', 40, shade=None).add(cap(v3(root) * (1 - t0) + mid * t0 + v3(0, dy, 0.052), v3(root) * (1 - t1) + mid * t1 + v3(0, dy, 0.052), 0.012)) for t0, t1, dy in ((0.42, 0.86, 0.06), (0.42, 0.80, -0.02), (0.42, 0.74, -0.10))]
        wings += [P(GOLD, 110).add(path([root, (v3(root) + v3(q)) / 2 + v3(0, 0.07, 0), q], [0.060, 0.045, 0.014])) for q in ribs]
    spikes = [P(GOLD, 50).add(path([(0, y, z), (0, y + dy, z - dz)], [0.085, 0.012], flat=((1, 0, 0), 0.6))) for y, z, dy, dz in ((2.34, 0.22, 0.18, 0.06), (2.18, 0.02, 0.12, 0.14), (1.78, -0.06, 0.08, 0.16), (1.36, -0.40, 0.06, 0.16), (1.00, -0.62, 0.02, 0.16))]
    return Model(body=[body, on(body, '#fbe9c4', ell((0, 0.95, 0.52), (0.34, 0.66, 0.32)), tris=480, grow=0.028), *wings, *spikes[2:], *[P('#fbe9c4', 30).add(ell((s * 0.42 + x, 0.075, 0.60), 0.050)) for s in SIDES for x in (-0.11, 0, 0.11)], gem_at('#ffd257', (0, 1.30, 0.62), 0.09, 0.12)],
                 head=[head, *horns, *spikes[:2], *[P('#2f4f8f', 30, shade=None).add(ell((s * 0.095, 1.945, 1.005), 0.022)) for s in SIDES], *[P('#fffdf6', 26, shade=None).add(path([(s * 0.17, 1.80, 0.935), (s * 0.17, 1.72, 0.935)], [0.032, 0.008])) for s in SIDES]]).face(head, 'eyes', 'round', 2.07, 0.70, part='head', lift=0.012).face(head, 'mouth', 'grin', 1.815, 0.30, part='head', lift=0.012)


# ---- Pet wardrobe (each at the origin; the game puts hats at the crown and neck items at the throat) --------------------
HATS = {
    'pet_shades': lambda: [*[P('#2b3142', 90).add(ell((s * 0.125, 0, 0.030), (0.092, 0.072, 0.030), (0, s * 0.35, 0))) for s in SIDES], P('#2b3142', 40).add(cap((-0.05, 0.015, 0.048), (0.05, 0.015, 0.048), 0.012)), *[P('#8fd0ff', 26, shade=None).add(ell((s * 0.125 - 0.035, 0.022, 0.054), (0.022, 0.013, 0.010), (0, 0, 0.5))) for s in SIDES]],
    'pet_songkok': lambda: [P('#35313f', 160).add(cyl((0, 0.055, 0), 0.165, 0.075, 0.018, top=0.150)), P(GOLD, 120).add(torus((0, 0.0, 0), 0.158, 0.012))],
    'pet_flower': lambda: [P('#f9a8c0', 220).add(*[ell((math.cos(a) * 0.085, 0.030, math.sin(a) * 0.085), (0.062, 0.026, 0.062)) for a in np.arange(5) * 2 * PI / 5], k=0.012), P(GOLD, 50, shade=None).add(ell((0, 0.048, 0), (0.045, 0.026, 0.045)))],
    'pet_leaf_hat': lambda: [P('#6fbf4a', 240, shade=(0.82, 1.1)).add(ell((0, 0.02, 0), (0.24, 0.085, 0.21))).cut(ell((0, -0.06, 0), (0.23, 0.095, 0.20)), k=0.02), P('#4f8f3a', 60).add(path(bend((0, 0.09, 0), (0.01, 0.17, 0), (0.05, 0.20, 0.02), 4), [0.018, 0.016, 0.014, 0.018])), P('#4f8f3a', 50).add(cap((-0.18, 0.072, 0), (0.18, 0.072, 0), 0.010))],
    'pet_tengkolok': lambda: [P('#b8323e', 200).add(cyl((0, 0.035, 0), 0.170, 0.055, 0.03, top=0.160), path(bend((0.04, 0.08, 0.06), (0.10, 0.24, 0.05), (0.20, 0.25, 0.02), 5), [0.07, 0.075, 0.065, 0.045, 0.010], flat=((0, 0, 1), 0.45)), k=0.03), P(GOLD, 150).add(torus((0, 0.0, 0), 0.162, 0.018)), *[P(GOLD, 26, shade=None).add(ell((x, 0.045, 0.168 - abs(x) * 0.35), 0.014)) for x in (-0.09, -0.03, 0.03, 0.09)]],
}


def band(c, tris=170):
    return P(c, tris).add(torus((0, 0, 0), 0.142, 0.030, (0.16, 0, 0), (1, 1.1, 0.95)))


NECKS = {
    'pet_lantern': lambda: [band(RED), P('#ef4a3a', 130, glow=1).add(ell((0, -0.105, 0.175), (0.068, 0.076, 0.068))), *[P(GOLD, 50).add(cyl((0, y, 0.175), 0.035, 0.012, 0.005)) for y in (-0.035, -0.175)]],
    'pet_ketupat': lambda: [band('#5f8f35'), P('#cfe07a', 130).add(box((0, -0.100, 0.172), (0.056, 0.056, 0.030), 0.018, (0, 0, PI / 4))), *[P('#7fae3f', 40, shade=None).add(box((0, -0.100, 0.176), (0.012, 0.074, 0.030), 0.006, (0, 0, r))) for r in (PI / 4, -PI / 4)]],
    'pet_bunting': lambda: [band('#fbf3e2'), *[P(c, 50).add(path([(x, -0.03, 0.150 - abs(x) * 0.35), (x, -0.115, 0.165 - abs(x) * 0.35)], [0.042, 0.006], flat=((0, 0, 1), 0.30))) for x, c in ((-0.125, '#d8433b'), (-0.042, '#ffffff'), (0.042, '#2f5fb0'), (0.125, '#f5b93c'))]],
    'pet_marigold': lambda: [P('#ffb52e', 420).add(*[ell((math.sin(a) * 0.155, -0.02 - 0.03 * math.cos(a), math.cos(a) * 0.150), 0.044) for a in np.arange(0, 14, 2) * 2 * PI / 14], k=0.0), P('#f5822e', 420).add(*[ell((math.sin(a) * 0.155, -0.02 - 0.03 * math.cos(a), math.cos(a) * 0.150), 0.044) for a in np.arange(1, 14, 2) * 2 * PI / 14], k=0.0)],
    'pet_crystal_collar': lambda: [band('#8a8fa6'), gem_at('#6fd4ff', (0, -0.085, 0.172), 0.045, 0.070, 70), *[gem_at('#b8ecff', (s * 0.07, -0.05, 0.155), 0.026, 0.040, 40) for s in SIDES]],
    'pet_batik': lambda: [band('#7a5bb8'), P('#7a5bb8', 90).add(path([(0, -0.02, 0.150), (0, -0.140, 0.180)], [0.095, 0.020], flat=((0, 0.2, 1), 0.32))), *[P('#ffd66b', 26, shade=None).add(ell(p, (0.014, 0.014, 0.008))) for p in ((-0.045, -0.045, 0.182), (0.045, -0.045, 0.182), (0, -0.075, 0.192), (0, -0.115, 0.194))]],
    'pet_bell': lambda: [band(RED), P(GOLD, 130).add(ell((0, -0.075, 0.180), 0.048)), P('#8a5a1f', 40, shade=None).add(box((0, -0.090, 0.223), (0.028, 0.005, 0.008), 0.003), ell((0, -0.100, 0.220), 0.009), k=0.0)],
}

# Where each pet's crown sits when it is grown.
PETS = {'kancil': (1.035, 0.10), 'beruang': (1.06, 0.02), 'naga': (1.06, 0.05), 'kucing': (1.055, 0.05), 'harimau': (1.055, 0.04), 'dino': (1.085, 0.06)}
ZOO = {f.__name__: f for f in (kancil, beruang, naga, kucing, harimau, dino, egg, cat, trex, slime, sproutling, pebblewing, dinobud, hornbill, tapir, pangolin, cubelet, hexowl, pisnake, bugsy, bytebot, loopy, wordworm, alphabat, commaleon, guardian, raja_rafflesia, abacus_titan, glitch_golem, lexicon_dragon)}


def main(only=None):
    kit = Kit()
    faces = {}
    for name, make in ZOO.items():
        m = make()
        if name in PETS:
            m.parts['adult'] = adult_extra(name)
        for part, pieces in m.parts.items():
            kit.add(f'{name}/{part}', build(pieces))
        for part, kind, style, sheet in m.faces:
            kit.add_face(f'{name}/{part}.{kind}', *sheet)
            faces.setdefault(name, {})[f'{part}.{kind}'] = style
    for group, table in (('hat', HATS), ('neck', NECKS), ('skin', SKINS)):
        for name, make in table.items():
            kit.add(f'{group}/{name}', build(make()))
    kit.save('src/world3d/art/creature-kit.json', faces=faces)


if __name__ == '__main__':
    main()
