"""The heroes: storybook adventurers with big heads, soft faces and chunky hair, in the style of the loading picture.

Everything is modelled in the skeleton's rest pose (arms out, facing +z, 2.3 units tall) and carries joint weights, so
clothes bend with the body. Run: python art/hero.py  ->  src/world3d/art/hero-kit.json
"""
import struct

from sculpt import *

BONES = ['hips', 'spine', 'chest', 'head', 'upperarm.l', 'upperarm.r', 'lowerarm.l', 'lowerarm.r', 'hand.l', 'hand.r',
         'handslot.l', 'handslot.r', 'upperleg.l', 'upperleg.r', 'lowerleg.l', 'lowerleg.r', 'foot.l', 'foot.r']
B = {n: i for i, n in enumerate(BONES)}
GOLD, RED, WHITE, LEATHER, LEATHER2, INK = '#f0b63a', '#d8433b', '#f8f1e6', '#7d4c2e', '#a06a40', '#3a2b2a'
SIDES = (1, -1)
TINTED = 0.7  # tinted pieces store brightness × 0.7, leaving room for shine; the game divides it out again


# ---- The skeleton ----------------------------------------------------------------------------------------------------
def rest_pose(file='public/assets/models/rig.glb'):
    raw = open(file, 'rb').read()
    n = struct.unpack('<I', raw[12:16])[0]
    nodes = json.loads(raw[20:20 + n])['nodes']
    parent = {c: i for i, nd in enumerate(nodes) for c in nd.get('children', [])}

    def local(nd):
        x, y, z, w = nd.get('rotation', [0, 0, 0, 1])
        m = np.eye(4)
        m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                              [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                              [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(nd.get('scale', [1, 1, 1]))
        m[:3, 3] = nd.get('translation', [0, 0, 0])
        return m
    out = {}
    for i, nd in enumerate(nodes):
        m, j = local(nd), i
        while j in parent:
            j = parent[j]
            m = local(nodes[j]) @ m
        out[nd['name']] = m
    return out


def weights(v, piece):
    """Two joints and a blend for every point, from where it sits on the body."""
    mode = piece.bones or 'body'
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]
    side = np.where(v[:, 0] >= 0, 0, 1)
    a, b, w = np.zeros(len(v), int), np.zeros(len(v), int), np.ones(len(v))

    def put(mask, first, second, t):
        a[mask], b[mask], w[mask] = np.broadcast_to(first, v.shape[0])[mask], np.broadcast_to(second, v.shape[0])[mask], 1 - np.broadcast_to(t, v.shape[0])[mask]
    if mode in B:
        a[:] = b[:] = B[mode]
    elif mode == 'hair':  # long hair hangs from the head and rests on the back
        put(x >= 0, B['head'], B['chest'], 0.65 * smooth(1.32, 0.95, y))
    elif mode == 'legs':
        put(x >= 0, B['hips'], B['upperleg.l'] + side, smooth(0.53, 0.42, y))
        put(y < 0.4, B['upperleg.l'] + side, B['lowerleg.l'] + side, smooth(0.345, 0.245, y))
        put(y < 0.21, B['lowerleg.l'] + side, B['foot.l'] + side, np.maximum(smooth(0.18, 0.11, y), smooth(0.07, 0.13, z)))
    elif mode == 'skirt':
        put(x >= 0, B['hips'], B['upperleg.l'] + side, 0.6 * smooth(0.52, 0.2, y) * smooth(0.0, 0.14, x))
        put(y > 0.56, B['hips'], B['spine'], smooth(0.56, 0.7, y))
    else:
        put(y <= 0.78, B['hips'], B['spine'], smooth(0.46, 0.66, y))
        put(y > 0.78, B['spine'], B['chest'], smooth(0.8, 1.0, y))
        arm = (x > 0.16) & (y > 0.9)
        put(arm, B['chest'], B['upperarm.l'] + side, smooth(0.16, 0.3, x))
        put(arm & (x > 0.36), B['upperarm.l'] + side, B['lowerarm.l'] + side, smooth(0.40, 0.51, x))
        put(arm & (x > 0.6), B['lowerarm.l'] + side, B['hand.l'] + side, smooth(0.68, 0.75, x))
    return a, b, w


# ---- Paint -----------------------------------------------------------------------------------------------------------
def grey(m):
    return np.repeat(np.clip(m * TINTED, 0, 1)[:, None], 3, 1)


def skin_paint(v, n):
    return grey(0.97 + 0.05 * n[:, 1])


def hair_paint(v, n):
    """Darker underneath, with the wavy band of shine that drawn hair has."""
    ang = np.arctan2(v[:, 0], v[:, 2])
    band = 2.09 - 0.10 * np.abs(ang) + 0.022 * np.sin(ang * 13) + 0.012 * np.sin(ang * 29)
    shine = np.exp(-((v[:, 1] - band) / 0.040) ** 2) * np.clip(n[:, 1] * 0.6 + n[:, 2] * 0.5 + 0.3, 0, 1)
    return grey(0.74 + 0.24 * smooth(1.2, 2.3, v[:, 1]) + 0.08 * n[:, 1] + 0.40 * shine)


def cloth_paint(v, n):
    return grey(0.86 + 0.16 * smooth(0.9, 2.2, v[:, 1]) + 0.08 * n[:, 1])


def skin(tris=300, bones=None):
    return Piece(skin_paint, tint=True, tris=tris, shade=None, bones=bones)


def hair(tris=1500, bones='hair'):
    return Piece(hair_paint, tint=True, tris=int(tris * 1.25), shade=None, bones=bones, cell=0.0125)


# ---- Body ------------------------------------------------------------------------------------------------------------
def head_piece():
    h = skin(1100, 'head')
    h.add(ell((0, 1.80, -0.02), (0.485, 0.455, 0.45)), ell((0, 1.62, 0.04), (0.445, 0.33, 0.395)), k=0.12)
    h.add(*[ell((s * 0.235, 1.545, 0.20), (0.19, 0.155, 0.17)) for s in SIDES], k=0.09)  # soft cheeks
    h.add(ell((0, 1.40, 0.20), (0.13, 0.085, 0.12)), k=0.14)  # a small chin
    h.add(ell((0, 1.625, 0.437), (0.020, 0.016, 0.022)), k=0.028)  # the little nose
    h.add(cap((0, 1.12, 0), (0, 1.42, 0.0), 0.105, 0.115), k=0.05)
    return h


HEAD = head_piece()


def ears():
    return [skin(130, 'head').add(ell((s * 0.485, 1.655, -0.01), (0.062, 0.105, 0.082), (0, s * -0.25, s * -0.12))).cut(ell((s * 0.535, 1.665, 0.045), (0.034, 0.062, 0.045)), k=0.02) for s in SIDES]


def face_z(x, y):
    """How far forward the face is at (x, y)."""
    p = np.array([[x, y, 1.0]], F)
    for _ in range(60):
        p[0, 2] -= float(HEAD.dist(p)[0]) * 0.7
    return float(p[0, 2])


def arms(to=0.72):
    return [skin(220).add(cap((s * 0.18, 1.105, 0), (s * 0.46, 1.107, -0.012), 0.075, 0.072), cap((s * 0.46, 1.107, -0.012), (s * to, 1.107, 0), 0.072, 0.062), k=0.03) for s in SIDES]


def hands():
    out = []
    for s in SIDES:
        h = skin(260)
        h.add(ell((s * 0.795, 1.105, 0.0), (0.082, 0.056, 0.076)))
        h.add(*[cap((s * 0.83, 1.105, z), (s * (0.905 - abs(z) * 0.35), 1.093, z * 1.08), 0.029, 0.025) for z in (-0.052, -0.018, 0.018, 0.052)], k=0.018)
        h.add(cap((s * 0.77, 1.10, 0.055), (s * 0.83, 1.088, 0.115), 0.030, 0.026), k=0.03)
        out.append(h)
    return out


def legs_skin():
    return [skin(200, 'legs').add(cap((s * 0.13, 0.52, 0), (s * 0.168, 0.29, 0.008), 0.102, 0.080), cap((s * 0.168, 0.29, 0.008), (s * 0.171, 0.13, -0.015), 0.080, 0.070), k=0.03) for s in SIDES]


# ---- Clothes ---------------------------------------------------------------------------------------------------------
def shirt(c, tris=420, grow=0.0, low=0.52):
    return Piece(c, tris=tris).add(
        path([(0, 0.68, 0), (0, 0.80, 0), (0, 0.98, 0), (0, 1.10, 0)], [0.236 + grow, 0.214 + grow, 0.198 + grow, 0.135 + grow], flat=((0, 0, 1), 0.82)),
        cap((-0.13, 1.075, 0), (0.13, 1.075, 0), 0.098 + grow), k=0.07).cut(half((0, -1, 0), (0, low, 0)), k=0.012)


def sleeve(c, end, r0=0.098, r1=0.112, tris=170, start=0.12):
    return [Piece(c, tris=tris).add(cap((s * start, 1.085, 0), (s * 0.30, 1.105, 0), r0), cap((s * 0.30, 1.105, 0), (s * end, 1.107, -0.006), r0, r1), k=0.05).cut(half((s, 0, 0), (s * end, 0, 0)), k=0.012) for s in SIDES]


def cuff(c, x, r=0.112, w=0.022, tris=110):
    return [Piece(c, tris=tris).add(cyl((s * x, 1.107, -0.006), r, w, 0.014, (0, 0, PI / 2))) for s in SIDES]


def belt(c=LEATHER, y=0.625, r=0.243, buckle=GOLD):
    return [Piece(c, tris=150).add(torus((0, y, 0), r - 0.012, 0.026, squash=(1, 1.25, 0.83))),
            Piece(buckle, tris=70).add(box((0, y, 0.206), (0.045, 0.038, 0.016), 0.01)).cut(box((0, y, 0.215), (0.022, 0.017, 0.03), 0.004))]


def collar(c, y=1.165):
    return Piece(c, tris=170).add(torus((0, y, 0.0), 0.132, 0.030, squash=(1, 1.1, 0.95)))


def scarf(c=RED, tails=True):
    """The adventurer's red scarf: a fat loop, a knot and two tails that fly behind."""
    p = Piece(c, tris=640, bones='chest').add(
        torus((0, 1.215, 0.012), 0.178, 0.072, (0.12, 0, 0), (1.06, 0.92, 1)),
        torus((0, 1.165, 0.02), 0.205, 0.050, (0.20, 0, 0.05), (1.04, 0.9, 1)), k=0.018)
    out = [p, Piece(c, tris=120, bones='chest', shade=(0.8, 0.98)).add(ell((0.085, 1.165, 0.235), (0.062, 0.055, 0.045)))]
    if tails:
        out += [Piece(c, tris=260, bones='chest').add(path(bend((0.16, 1.2, -0.14), (0.36, 1.16, -0.30), (0.40, 0.74, -0.40)), [0.05, 0.075, 0.095, 0.105, 0.105, 0.10, 0.075], flat=((0.25, 0.1, 1), 0.28))),
                Piece(c, tris=220, bones='chest', shade=(0.78, 0.98)).add(path(bend((0.10, 1.2, -0.17), (0.20, 1.10, -0.32), (0.14, 0.66, -0.36)), [0.05, 0.07, 0.085, 0.095, 0.095, 0.09, 0.065], flat=((0.1, 0.1, 1), 0.28)))]
    return out


def strap(c=LEATHER, a=(-0.17, 1.10), b=(0.20, 0.66), tris=150):
    """A leather strap across the chest, hugging the shirt."""
    body = shirt(c, grow=0.018)
    d = v3(b[0] - a[0], b[1] - a[1], 0)
    d = d / np.linalg.norm(d)
    nrm = v3(-d[1], d[0], 0)
    mid = v3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0)
    return Piece(c, tris=tris).add(body.as_prim()).keep(half(-nrm, mid + nrm * 0.026), half(nrm, mid - nrm * 0.026), k=0.006)


def panel(c, x0, x1, y0, y1, grow=0.016, front=True, tris=150):
    """A flat panel of cloth lying on the shirt, front (or back) only."""
    p = Piece(c, tris=tris).add(shirt(c, grow=grow, low=min(0.52, y0)).as_prim())
    return p.keep(box(((x0 + x1) / 2, (y0 + y1) / 2, 0.25 if front else -0.25), ((x1 - x0) / 2, (y1 - y0) / 2, 0.265), 0.02), k=0.006)


def hem(c, y0, r0, y1, r1, tris=380, thick=0.022, waves=0, bones='skirt', z=0.86):
    """An open skirt: a bell from the waist (y1, r1) down to (y0, r0), with soft folds."""
    def bell(p, grow):
        t = np.clip((y1 - p[..., 1]) / (y1 - y0), 0, 1)
        ang = np.arctan2(p[..., 0], p[..., 2])
        r = r1 + (r0 - r1) * t ** 0.75 + (0.016 * t * np.cos(ang * waves) if waves else 0)
        return (np.hypot(p[..., 0], p[..., 2] / z) - r - grow) * 0.8
    out = Prim(lambda p: np.maximum(bell(p, 0), np.maximum(p[..., 1] - y1, y0 - p[..., 1])), (-r0 - 0.03, y0, -r0), (r0 + 0.03, y1, r0))
    inner = Prim(lambda p: np.maximum(bell(p, -thick), p[..., 1] - y1 + 0.05), (-r0, y0 - 0.1, -r0), (r0, y1, r0))
    return Piece(c, tris=tris, bones=bones, shade=(0.84, 1.04)).add(out).cut(inner, k=0.008)


def star(c, at, r=0.05, d=0.014, tris=60, rot=None, bones=None, points=5):
    def f(p):
        ang = np.arctan2(p[..., 0], p[..., 1])
        rr = np.hypot(p[..., 0], p[..., 1])
        edge = r * (0.68 + 0.32 * np.cos(ang * points))
        return np.maximum((rr - edge) * 0.6, np.abs(p[..., 2]) - d)
    from sculpt import _placed
    return Piece(c, tris=tris, bones=bones).add(_placed(f, at, rot, v3(r, r, d)))


def compass(at, r=0.062, bones='chest'):
    """The gold compass from the loading picture, worn as a medal."""
    x, y, z = at
    return [Piece(GOLD, tris=130, bones=bones).add(cyl((x, y, z), r, 0.016, 0.01, (PI / 2, 0, 0))),
            Piece('#fff3cf', tris=70, bones=bones, shade=None).add(cyl((x, y, z + 0.012), r * 0.74, 0.010, 0.004, (PI / 2, 0, 0))),
            star('#3b7fc4', (x, y, z + 0.022), r * 0.66, 0.006, 40, None, bones, 4),
            Piece(RED, tris=24, bones=bones, shade=None).add(ell((x, y, z + 0.028), r * 0.15))]


def pouch(x=-0.205, y=0.56, z=0.10, c=LEATHER2):
    return [Piece(c, tris=130, bones='hips').add(box((x, y, z), (0.052, 0.058, 0.062), 0.028)),
            Piece(LEATHER, tris=70, bones='hips').add(box((x - 0.006, y + 0.032, z), (0.056, 0.03, 0.066), 0.02))]


def dots(c, pts, r=0.017, tris=26, bones=None):
    return [Piece(c, tris=tris, bones=bones, shade=None).add(ell(p, r)) for p in pts]


def chest_z(x, y, grow=0.0):
    p = np.array([[x, y, 0.6]], F)
    s = shirt('#fff')
    for _ in range(50):
        p[0, 2] -= float(s.dist(p)[0] - grow) * 0.7
    return float(p[0, 2])


def buttons(c, x, ys, r=0.017):
    return dots(c, [(x, y, chest_z(x, y, 0.014)) for y in ys], r)


def glove(c=LEATHER):
    """Fingerless gloves with a folded cuff."""
    out = []
    for s in SIDES:
        out.append(Piece(c, tris=170).add(cap((s * 0.60, 1.107, -0.004), (s * 0.73, 1.107, 0), 0.080, 0.070), ell((s * 0.785, 1.107, 0.0), (0.066, 0.064, 0.084)), k=0.03))
        out.append(Piece(LEATHER2, tris=100).add(cyl((s * 0.605, 1.107, -0.004), 0.092, 0.024, 0.016, (0, 0, PI / 2))))
    return out


TOPS = {
    # The hero of the loading picture: white shirt, blue trim, red scarf, strap, belt and gloves.
    'scarf_red': lambda: [shirt(WHITE), *sleeve('#5b9fd0', 0.40), *cuff(WHITE, 0.405, 0.118, 0.018), panel('#5b9fd0', 0.075, 0.30, 0.50, 1.10), panel('#5b9fd0', -0.30, -0.075, 0.50, 1.10),
                          strap(), *belt(), *pouch(), *glove(), *scarf()],
    'tunic_green': lambda: [shirt('#6fae4c'), *sleeve('#6fae4c', 0.40), *cuff('#f2d98a', 0.405, 0.118, 0.016), hem('#6fae4c', 0.36, 0.33, 0.66, 0.225, waves=5), collar('#f2d98a'), *belt(), *pouch(0.205),
                            Piece('#578f39', tris=120).add(cap((0, 1.10, 0.155), (0, 0.98, 0.20), 0.05, 0.02)), *buttons('#f2d98a', 0.0, (0.93, 0.84, 0.75))],
    'vest_blue': lambda: [shirt(WHITE), *sleeve(WHITE, 0.42, r1=0.122), *cuff('#dfe9f5', 0.42, 0.112, 0.02), panel('#4b82c8', 0.045, 0.30, 0.52, 1.12, 0.022, tris=190), panel('#4b82c8', -0.30, -0.045, 0.52, 1.12, 0.022, tris=190),
                          panel('#3f70b0', -0.30, 0.30, 0.52, 1.12, 0.020, front=False), Piece(RED, tris=90, bones='chest').add(ell((0.05, 1.115, 0.19), (0.05, 0.032, 0.026), (0, 0, 0.35)), ell((-0.05, 1.115, 0.19), (0.05, 0.032, 0.026), (0, 0, -0.35)), ell((0, 1.112, 0.2), 0.024), k=0.01), *buttons(GOLD, 0.085, (0.92, 0.82, 0.72))],
    'hoodie_orange': lambda: [shirt('#f2923f', grow=0.016), *sleeve('#f2923f', 0.68, 0.106, 0.10, 230), *cuff('#d97a2b', 0.69, 0.092, 0.024), Piece('#d97a2b', tris=150).add(torus((0, 0.585, 0), 0.226, 0.032, squash=(1, 1.1, 0.83))),
                              Piece('#e88533', tris=420, bones='chest').add(torus((0, 1.175, -0.035), 0.185, 0.075, (-0.30, 0, 0), (1.12, 0.9, 1.05)), ell((0, 1.06, -0.25), (0.20, 0.16, 0.085)), k=0.05),
                              panel('#e88533', -0.125, 0.125, 0.64, 0.82, 0.032, tris=120), *[Piece(WHITE, tris=50).add(cap((s * 0.055, 1.10, 0.225), (s * 0.06, 0.96, 0.215), 0.013), ell((s * 0.06, 0.95, 0.215), 0.02)) for s in SIDES]],
    'robe_purple': lambda: [shirt('#7a5bb8'), *sleeve('#7a5bb8', 0.66, 0.10, 0.145, 260), *cuff(GOLD, 0.665, 0.150, 0.014), hem('#7a5bb8', 0.13, 0.36, 0.68, 0.225, 560, waves=6), Piece(GOLD, tris=260, bones='skirt').add(torus((0, 0.145, 0), 0.352, 0.020, squash=(1, 1, 0.86))),
                            panel('#9a7fd4', -0.055, 0.055, 0.50, 1.12, 0.018), *belt(GOLD, buckle='#6fd0ff'), star(GOLD, (0, 0.98, 0.228), 0.06, 0.012), Piece('#694aa6', tris=300, bones='chest').add(torus((0, 1.16, -0.01), 0.175, 0.055, (-0.12, 0, 0), (1.15, 0.8, 1.05)))],
    'dress_pink': lambda: [shirt('#ef8fb2'), *sleeve('#fbe3ea', 0.34, 0.105, 0.135, 170), *cuff('#ef8fb2', 0.35, 0.105, 0.018), hem('#ef8fb2', 0.27, 0.40, 0.68, 0.215, 520, waves=7), hem('#fdf1f4', 0.235, 0.385, 0.42, 0.33, 320, waves=7),
                           collar(WHITE), Piece('#c9557f', tris=150).add(torus((0, 0.67, 0), 0.216, 0.026, squash=(1, 1.3, 0.83))), Piece('#c9557f', tris=170, bones='spine').add(ell((0.07, 0.68, -0.22), (0.075, 0.05, 0.03), (0, 0, 0.4)), ell((-0.07, 0.68, -0.22), (0.075, 0.05, 0.03), (0, 0, -0.4)), k=0.02), *buttons(WHITE, 0.0, (0.97, 0.88))],
    'scholar_coat': lambda: [shirt(WHITE), *sleeve('#35557f', 0.68, 0.104, 0.104, 240), *cuff(GOLD, 0.685, 0.108, 0.014), *[panel('#35557f', *q, 0.026, tris=200) for q in ((0.05, 0.32, 0.46, 1.12), (-0.32, -0.05, 0.46, 1.12))], panel('#2d4a70', -0.32, 0.32, 0.46, 1.12, 0.024, front=False, tris=200),
                             hem('#35557f', 0.30, 0.315, 0.62, 0.235, 420, waves=4), *[Piece('#26405f', tris=90).add(box((s * 0.075, 1.03, 0.205), (0.034, 0.085, 0.012), 0.01, (-0.25, 0, s * 0.35))) for s in SIDES], Piece(RED, tris=70).add(path([(0, 1.12, 0.17), (0, 1.0, 0.212), (0, 0.9, 0.212)], [0.022, 0.032, 0.012], flat=((0, 0, 1), 0.5))),
                             *buttons(GOLD, 0.09, (0.86, 0.76, 0.66), 0.019)],
    'knight_tabard': lambda: [shirt('#aab4c2', grow=0.01), *sleeve('#aab4c2', 0.68, 0.10, 0.092, 220), *cuff('#8792a3', 0.60, 0.104, 0.05, 130), *[Piece('#c9d2de', tris=170).add(ell((s * 0.235, 1.135, 0), (0.125, 0.095, 0.125))).cut(half((0, -1, 0), (0, 1.09, 0)), k=0.02) for s in SIDES],
                              panel('#d14a42', -0.15, 0.15, 0.46, 1.10, 0.028, tris=170), panel('#d14a42', -0.15, 0.15, 0.46, 1.10, 0.026, front=False, tris=150), hem('#d14a42', 0.33, 0.30, 0.60, 0.24, 260), star(GOLD, (0, 0.94, 0.228), 0.075, 0.012), *belt(LEATHER)],
    'songket_top': lambda: [shirt('#8a2144'), *sleeve('#8a2144', 0.67, 0.10, 0.118, 240), *cuff(GOLD, 0.655, 0.121, 0.026), hem('#8a2144', 0.38, 0.30, 0.66, 0.222, 320), Piece(GOLD, tris=240, bones='skirt').add(torus((0, 0.40, 0), 0.288, 0.030, squash=(1, 1.2, 0.86))), collar(GOLD, 1.15),
                            panel(GOLD, -0.035, 0.035, 0.80, 1.12, 0.014, tris=90), *buttons('#fff1c4', 0, (1.03, 0.95, 0.87)), *dots('#f7d774', [(x, y, chest_z(x, y, 0.004)) for x, y in ((-0.13, 0.98), (0.13, 0.98), (-0.13, 0.84), (0.13, 0.84), (-0.07, 0.73), (0.07, 0.73))], 0.018),
                            Piece('#f0c050', tris=170).add(torus((0, 0.655, 0), 0.222, 0.036, squash=(1, 1.4, 0.83)))],
    'kolam_shawl': lambda: [shirt('#fff3dd'), *sleeve('#fff3dd', 0.42, r1=0.118), *cuff('#c6246a', 0.42, 0.120, 0.016), hem('#fff3dd', 0.38, 0.31, 0.66, 0.222, 300, waves=4),
                            Piece('#c6246a', tris=420, bones='chest').add(torus((0, 1.17, 0.0), 0.185, 0.055, (0.1, 0, 0), (1.12, 0.9, 1.0)), path(bend((-0.17, 1.17, 0.13), (-0.21, 0.98, 0.27), (-0.13, 0.62, 0.235)), [0.055, 0.075, 0.08, 0.08, 0.08, 0.08, 0.075], flat=((0, 0.1, 1), 0.28)), k=0.03),
                            *dots(GOLD, [(-0.19, 1.02, 0.232), (-0.175, 0.84, 0.258), (-0.145, 0.69, 0.255)], 0.022, bones='chest'), *dots('#2fae7a', [(-0.185, 0.93, 0.25), (-0.16, 0.76, 0.262)], 0.018, bones='chest')],
    'star_cloak': lambda: [shirt('#2c3f78'), *sleeve('#2c3f78', 0.66, 0.10, 0.12, 230), *cuff(GOLD, 0.665, 0.124, 0.014), hem('#2c3f78', 0.34, 0.31, 0.66, 0.222, 300), *belt(GOLD, buckle='#8fd8ff'),
                           Piece('#22315f', tris=520, bones='chest').add(torus((0, 1.17, -0.01), 0.19, 0.06, (-0.05, 0, 0), (1.15, 0.85, 1.0)), path([(0, 1.12, -0.21), (0, 0.85, -0.30), (0, 0.52, -0.37), (0, 0.30, -0.40)], [0.21, 0.26, 0.31, 0.33], flat=((0, 0.18, 1), 0.10)), k=0.04),
                           *[star(GOLD, (x, y, z), r, 0.012, 50, (0.18, PI, 0), 'chest') for x, y, z, r in ((-0.10, 0.92, -0.315, 0.05), (0.13, 0.74, -0.362, 0.045), (-0.12, 0.55, -0.405, 0.055), (0.05, 0.40, -0.427, 0.04))], *compass((0, 1.12, 0.215), 0.05)],
}


def trouser(c, puff=0.0, shin=True, tris=300, end=0.20):
    out = [Piece(c, tris=260, bones='legs').add(ell((0, 0.555, 0), (0.225, 0.115, 0.185)))]
    for s in SIDES:
        p = Piece(c, tris=tris, bones='legs').add(cap((s * 0.12, 0.53, 0), (s * 0.168, 0.30, 0.008), 0.125 + puff, 0.112 + puff), k=0.05)
        if shin:
            p.add(cap((s * 0.168, 0.30, 0.008), (s * 0.171, end, 0.0), 0.112 + puff, 0.098), k=0.05)
        out.append(p)
    return out


def roll(c, y, r=0.122, x=0.168, w=0.03):
    return [Piece(c, tris=110, bones='legs').add(torus((s * x, y, 0.006), r - 0.02, w, squash=(1, 0.9, 1))) for s in SIDES]


BOTTOMS = {
    'shorts_brown': lambda: [*trouser('#96643f', 0.012, False), *roll('#b98256', 0.315, 0.135)],
    'trousers_dark': lambda: [*trouser('#3d3a48', 0.008), *[Piece('#2f2c39', tris=70, bones='legs').add(box((s * 0.262, 0.40, 0.0), (0.020, 0.042, 0.05), 0.014)) for s in SIDES]],
    'skirt_red': lambda: [Piece('#c23f3b', tris=200, bones='legs').add(ell((0, 0.555, 0), (0.215, 0.10, 0.18))), hem('#d84f47', 0.33, 0.345, 0.63, 0.222, 520, waves=9), Piece(WHITE, tris=240, bones='skirt').add(torus((0, 0.355, 0), 0.332, 0.013, squash=(1, 1, 0.86)))],
    'leggings_blue': lambda: [*trouser('#456fae', -0.016, True, 260, 0.16), *[Piece('#7ea6de', tris=60, bones='legs').add(ell((s * 0.17, 0.33, 0.075), (0.045, 0.045, 0.03))) for s in SIDES]],
}


def boots(c, dark, cuff_c, lace=WHITE):
    out = []
    for s in SIDES:
        out.append(Piece(c, tris=360, bones='legs').add(cap((s * 0.171, 0.235, 0.0), (s * 0.171, 0.10, 0.0), 0.105, 0.100), ell((s * 0.176, 0.078, 0.085), (0.105, 0.080, 0.165)), k=0.05).cut(half((0, -1, 0), (0, 0.012, 0)), k=0.01))
        out.append(Piece(dark, tris=150, bones='legs').add(ell((s * 0.176, 0.030, 0.062), (0.114, 0.050, 0.196))).cut(half((0, -1, 0), (0, 0.002, 0)), half((0, 1, 0), (0, 0.048, 0)), k=0.006))
        out.append(Piece(cuff_c, tris=150, bones='legs').add(torus((s * 0.171, 0.245, 0.0), 0.098, 0.034, squash=(1, 0.95, 1))))
        out += [Piece(lace, tris=30, bones='legs').add(cap((s * 0.176 - 0.034, y, z), (s * 0.176 + 0.034, y, z), 0.010)) for y, z in ((0.175, 0.099), (0.135, 0.125))]
    return out


def shoe(c, sole, toe):
    out = []
    for s in SIDES:
        out += [Piece(c, tris=260, bones='legs').add(ell((s * 0.174, 0.095, 0.02), (0.098, 0.082, 0.125)), ell((s * 0.176, 0.072, 0.10), (0.100, 0.066, 0.140)), k=0.05).cut(half((0, -1, 0), (0, 0.02, 0)), half((0, 1, 0), (0, 0.158, 0)), k=0.012),
                Piece(sole, tris=150, bones='legs').add(ell((s * 0.176, 0.030, 0.062), (0.112, 0.050, 0.190))).cut(half((0, -1, 0), (0, 0.002, 0)), half((0, 1, 0), (0, 0.050, 0)), k=0.006),
                Piece(toe, tris=80, bones='legs').add(ell((s * 0.176, 0.068, 0.165), (0.082, 0.050, 0.085)))]
    return out


SHOES = {
    'boots_brown': lambda: boots('#7a4a2d', '#4a2e20', '#9c6a44', '#e8c998'),
    'boots_black': lambda: boots('#3b3742', '#232029', '#5a5566', '#c9c4d6'),
    'sneakers_red': lambda: [*shoe('#e0503f', WHITE, WHITE), *[Piece(WHITE, tris=90, bones='legs').add(torus((s * 0.171, 0.165, 0.0), 0.072, 0.024)) for s in SIDES]],
    'sandals': lambda: [*[skin(170, 'legs').add(ell((s * 0.174, 0.075, 0.055), (0.080, 0.050, 0.135)), ell((s * 0.171, 0.10, -0.01), (0.07, 0.07, 0.07)), k=0.04) for s in SIDES],
                        *[Piece('#a9713f', tris=130, bones='legs').add(ell((s * 0.176, 0.028, 0.062), (0.104, 0.050, 0.180))).cut(half((0, -1, 0), (0, 0.002, 0)), half((0, 1, 0), (0, 0.042, 0)), k=0.006) for s in SIDES],
                        *[Piece('#7d4c2e', tris=80, bones='legs').add(path([(s * 0.176 - 0.078, 0.05, 0.10), (s * 0.176, 0.128, 0.10), (s * 0.176 + 0.078, 0.05, 0.10)], [0.018] * 3)) for s in SIDES]],
    'winged_boots': lambda: [*boots('#69bdf0', '#3f7fb5', WHITE, GOLD), *[Piece(WHITE, tris=130, bones='legs').add(*[path(bend((s * 0.26, 0.20 + i * 0.012, -0.02), (s * (0.34 + i * 0.012), 0.24 + i * 0.03, -0.06), (s * (0.34 + i * 0.03), 0.25 + i * 0.055, -0.14 - i * 0.015), 4), [0.026, 0.028, 0.022, 0.008], flat=((1, 0, 0), 0.5)) for i in range(3)], k=0.01) for s in SIDES]],
}


# ---- Hair ------------------------------------------------------------------------------------------------------------
def scalp(h, grow=0.0, line=0.0):
    """The cap of hair under the locks, with an arched hairline. line lifts or lowers it."""
    h.add(ell((0, 1.835, -0.045), (0.515 + grow, 0.462 + grow, 0.492 + grow)), ell((0, 1.62, -0.17), (0.46 + grow, 0.30, 0.34 + grow)), k=0.08)
    h.cut(ell((0, 1.56 + line, 0.50), (0.455, 0.44, 0.52)), k=0.03)
    h.cut(half((0, -1, -0.25), (0, 1.40, -0.2)), k=0.03)
    return h


def bang(x0, x1, y1, r=0.085, lift=0.035, y0=2.2, z0=0.22, out=0.60):
    """A lock from the crown over the forehead, ending just off the face at (x1, y1)."""
    return lock((x0, y0, z0), ((x0 + x1) / 2, 2.12, out), (x1, y1, face_z(x1, y1) + lift), r, 0.010, flat=((x1 * 0.8, 0.25, 1), 0.6))


def around(deg, y0, y1, reach, r=0.10, r0=0.44, dip=0.10, tip=0.012):
    """A lock at an angle round the head (0 front, 90 the hero's left, 180 back) from height y0 to y1."""
    a = math.radians(deg)
    s, c = math.sin(a), math.cos(a)
    return lock((s * r0, y0, c * r0 - 0.05), (s * (reach + dip * 0.5), (y0 + y1) / 2 + dip, c * (reach + dip * 0.5) - 0.05), (s * reach, y1, c * reach - 0.05), r, tip, flat=((s, 0.1, c), 0.62))


def h_spiky():
    """The hero of the loading picture: a mop of soft, wind-blown tufts."""
    h = scalp(hair(2300, 'head'))
    h.add(bang(-0.12, -0.375, 1.80, 0.10), bang(-0.08, -0.245, 1.755, 0.10), bang(-0.02, -0.12, 1.80, 0.10), bang(0.05, 0.02, 1.755, 0.105), bang(0.10, 0.155, 1.815, 0.10), bang(0.15, 0.275, 1.765, 0.10), bang(0.20, 0.395, 1.79, 0.095), k=0.012)
    for s in SIDES:
        h.add(around(s * 60, 2.05, 1.56, 0.515, 0.088), around(s * 80, 2.02, 1.50, 0.555, 0.095, dip=0.13), k=0.014)
        h.add(lock((s * 0.36, 2.10, 0.06), (s * 0.66, 2.10, 0.12), (s * 0.645, 1.76, 0.10), 0.115, 0.010), lock((s * 0.34, 2.14, -0.10), (s * 0.66, 2.18, -0.10), (s * 0.71, 1.93, -0.04), 0.115, 0.010), k=0.016)
    for i, d in enumerate((106, 130, 154, 180, 206, 230, 254)):  # the back, in two ruffled layers
        h.add(around(d, 1.93, 1.40 + 0.06 * (i % 2), 0.55 + 0.06 * (i % 2), 0.125, dip=0.16), k=0.016)
    for i, d in enumerate((98, 122, 146, 170, 194, 218, 242, 266)):
        h.add(around(d, 2.12, 1.70 + 0.07 * (i % 2), 0.68 - 0.04 * (i % 2), 0.125, 0.32, 0.20), k=0.016)
    for a, b, c, r in (((0.04, 2.18, 0.10), (0.00, 2.44, 0.26), (-0.22, 2.40, 0.36), 0.115), ((0.10, 2.18, 0.08), (0.20, 2.46, 0.20), (0.05, 2.52, 0.30), 0.110), ((0.18, 2.16, 0.06), (0.42, 2.38, 0.16), (0.40, 2.34, 0.30), 0.115),
                       ((-0.14, 2.18, 0.04), (-0.38, 2.42, 0.10), (-0.46, 2.30, 0.22), 0.115), ((0.0, 2.2, -0.06), (0.06, 2.50, -0.08), (-0.10, 2.58, 0.00), 0.110), ((0.12, 2.18, -0.10), (0.30, 2.46, -0.12), (0.27, 2.52, -0.02), 0.105),
                       ((-0.14, 2.18, -0.10), (-0.34, 2.44, -0.16), (-0.42, 2.44, -0.06), 0.105), ((0.05, 2.2, -0.2), (0.12, 2.46, -0.34), (0.04, 2.42, -0.52), 0.120), ((0.24, 2.13, -0.18), (0.50, 2.30, -0.26), (0.54, 2.18, -0.42), 0.120),
                       ((-0.24, 2.13, -0.18), (-0.50, 2.30, -0.26), (-0.55, 2.18, -0.40), 0.120), ((-0.10, 2.18, -0.24), (-0.20, 2.38, -0.44), (-0.20, 2.24, -0.62), 0.120), ((0.17, 2.16, -0.28), (0.30, 2.30, -0.48), (0.30, 2.12, -0.64), 0.120)):
        b, c = (b[0], b[1] - 0.07, b[2]), (c[0] * 1.05, c[1] - 0.10, c[2] * 1.05)
        h.add(lock(a, b, c, r, 0.010), k=0.016)
    return [h]


def h_short():
    h = scalp(hair(1800, 'head'))
    h.add(bang(-0.18, -0.30, 1.90, 0.10, y0=2.18), bang(-0.14, -0.12, 1.865, 0.105, y0=2.2), bang(-0.10, 0.07, 1.855, 0.11, y0=2.2), bang(-0.02, 0.24, 1.865, 0.11, y0=2.2), bang(0.10, 0.385, 1.85, 0.10, y0=2.17), k=0.014)
    for s in SIDES:
        h.add(around(s * 66, 2.02, 1.68, 0.50, 0.08), around(s * 88, 2.0, 1.66, 0.53, 0.09), k=0.014)
    for i, d in enumerate((115, 142, 168, 192, 218, 245)):
        h.add(around(d, 2.0, 1.45 + 0.03 * (i % 2), 0.47, 0.13, dip=0.14), k=0.02)
    h.add(lock((0.02, 2.2, -0.02), (0.10, 2.36, 0.02), (0.20, 2.35, 0.14), 0.09, 0.01), lock((-0.10, 2.2, -0.1), (-0.12, 2.36, -0.12), (-0.02, 2.38, -0.02), 0.09, 0.01), k=0.02)
    return [h]


def fringe(h, y=1.80, xs=(-0.36, -0.22, -0.075, 0.075, 0.22, 0.36), r=0.092):
    for i, x in enumerate(xs):
        h.add(bang(x * 0.45, x, y + 0.03 * abs(x) + 0.018 * (i % 2), r), k=0.012)
    return h


def h_bob():
    h = fringe(scalp(hair(2000, 'head')))
    for s in SIDES:
        h.add(*[around(s * d, 2.04, 1.385 + 0.018 * (i % 2), 0.50, 0.115, dip=0.17, tip=0.03) for i, d in enumerate((58, 78, 98, 120, 142, 164))], k=0.02)
    h.add(around(180, 2.04, 1.40, 0.5, 0.13, dip=0.17, tip=0.03), k=0.02)
    return [h, *[Piece(RED, tris=70, bones='head').add(ell((0.40, 2.0, 0.27), (0.055, 0.032, 0.03), (0, 0.9, 0.5)), ell((0.45, 1.945, 0.235), (0.05, 0.03, 0.03), (0, 0.9, -0.5)), k=0.01)]]


def h_long():
    h = fringe(scalp(hair(2700)), 1.795)
    for s in SIDES:  # two strands in front of the shoulders
        h.add(lock((s * 0.42, 2.0, 0.20), (s * 0.60, 1.62, 0.30), (s * 0.40, 1.02, 0.27), 0.095, 0.012, ((s, 0, 0.6), 0.7), 9), around(s * 84, 2.02, 1.42, 0.53, 0.11, dip=0.15), k=0.014)
    for i, x in enumerate((-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42)):  # down the back, a little wavy
        h.add(lock((x * 0.85, 2.02, -0.38 + abs(x) * 0.35), (x * 1.30, 1.45, -0.62 + abs(x) * 0.30), (x * 1.05 + 0.04 * (-1) ** i, 0.74 + 0.10 * abs(x) + 0.05 * (i % 2), -0.36 + abs(x) * 0.1), 0.135, 0.014, ((x, 0, -1), 0.7), 9), k=0.022)
    return [h]


def h_ponytail():
    h = fringe(scalp(hair(2300)), 1.80)
    for s in SIDES:
        h.add(around(s * 60, 2.04, 1.44, 0.50, 0.07), around(s * 88, 2.0, 1.62, 0.50, 0.08), k=0.014)
    for x, z, y in ((0, -1.02, 1.12), (0.13, -0.90, 1.22), (-0.13, -0.92, 1.18), (0.05, -0.80, 1.08), (-0.06, -0.78, 1.20)):
        h.add(lock((x * 0.3, 2.10, -0.52), (x * 1.4, 2.20, z * 1.02), (x * 1.2, y, z * 0.86), 0.125, 0.012, None, 9), k=0.022)
    return [h, Piece(RED, tris=120, bones='head').add(torus((0, 2.085, -0.545), 0.070, 0.032, (1.0, 0, 0))),
            Piece(RED, tris=170, bones='head').add(ell((0.105, 2.17, -0.52), (0.105, 0.062, 0.032), (0.2, 0, 0.5)), ell((-0.105, 2.17, -0.52), (0.105, 0.062, 0.032), (0.2, 0, -0.5)), k=0.015)]


def h_buns():
    h = fringe(scalp(hair(2300, 'head')), 1.80)
    for s in SIDES:
        h.add(around(s * 60, 2.04, 1.40, 0.51, 0.07), around(s * 86, 2.0, 1.64, 0.50, 0.08), k=0.014)
        h.add(ell((s * 0.36, 2.27, -0.10), 0.165), k=0.012)
        h.add(torus((s * 0.36, 2.27, -0.10), 0.125, 0.062, (0.3, 0, s * -0.6)), k=0.008)
    return [h, *[Piece(RED, tris=110, bones='head').add(torus((s * 0.30, 2.165, -0.085), 0.105, 0.026, (0.15, 0, s * -0.65))) for s in SIDES]]


def balls(h, pts, r, k=0.02):
    for i, p in enumerate(pts):
        h.add(ell(p, r * (0.9 + 0.2 * ((i * 7) % 5) / 4)), k=k)
    return h


def h_curly():
    h = scalp(hair(2600, 'head'))
    pts = []
    for y, n, off in ((2.24, 6, 0.3), (2.12, 11, 0.0), (1.96, 12, 0.3), (1.78, 10, 0.0), (1.60, 8, 0.4)):
        for i in range(n):
            a = off + i * 2 * PI / n
            rr = 0.535 * math.sqrt(max(0.05, 1 - ((y - 1.80) / 0.53) ** 2))
            x, z = math.sin(a) * rr, math.cos(a) * rr - 0.04
            if z > 0.12 and y < 1.93:
                continue
            pts.append((x, y, z))
    pts += [(x, 1.93 - 0.25 * x * x, face_z(x, 1.90) + 0.02) for x in (-0.33, -0.19, -0.05, 0.10, 0.24, 0.36)]
    return [balls(h, pts, 0.118, 0.012)]


def h_afro():
    h = hair(1900, 'head').add(ell((0, 1.98, -0.08), (0.70, 0.60, 0.62)), k=0.05)
    h.cut(ell((0, 1.50, 0.52), (0.46, 0.50, 0.56)), k=0.05).cut(half((0, -1, -0.1), (0, 1.48, 0)), k=0.10)
    h.lumps(lambda p: 0.020 * np.sin(p[..., 0] * 26) * np.sin(p[..., 1] * 26 + 1) * np.sin(p[..., 2] * 26 + 2))
    return [h]


def h_braid():
    h = fringe(scalp(hair(2600)), 1.795)
    h.add(around(-60, 2.04, 1.42, 0.51, 0.075), around(60, 2.04, 1.55, 0.50, 0.075), *[around(d, 2.02, 1.52, 0.47, 0.12, dip=0.14) for d in (-88, -115, -142, -168, 166, 140, 114, 90)], k=0.02)
    pts = [(0.44, 1.50, 0.06), (0.45, 1.38, 0.12), (0.41, 1.265, 0.18), (0.36, 1.15, 0.225), (0.32, 1.035, 0.25), (0.29, 0.93, 0.255)]
    for i, (x, y, z) in enumerate(pts):
        r = 0.092 - 0.006 * i
        h.add(ell((x + 0.028, y, z), (r, r * 0.86, r * 0.85), (0, 0, 0.55)), ell((x - 0.028, y - 0.045, z), (r, r * 0.86, r * 0.85), (0, 0, -0.55)), k=0.006)
    h.add(lock((0.28, 0.86, 0.255), (0.27, 0.78, 0.27), (0.29, 0.70, 0.25), 0.06, 0.01), k=0.01)
    return [h, Piece(RED, tris=110, bones='chest').add(torus((0.28, 0.865, 0.255), 0.040, 0.022))]


def h_buzz():
    return [scalp(hair(800, 'head'), -0.012, 0.015)]


def h_hijab():
    """A soft headscarf: smooth over the head, a rounded opening for the face, folds at the neck and a tail over the shoulder."""
    window = ell((0, 1.665, 0.52), (0.340, 0.372, 0.42))
    c = Piece(cloth_paint, tint=True, tris=1900, shade=None, bones='hair')
    c.add(ell((0, 1.80, -0.05), (0.565, 0.515, 0.535)), ell((0, 1.54, 0.0), (0.535, 0.37, 0.505)), cap((0, 1.30, -0.02), (0, 1.12, -0.02), 0.33, 0.345), k=0.12)
    c.add(ell((0, 1.05, -0.06), (0.40, 0.20, 0.32)), k=0.10)
    # Folds under the chin and down the chest.
    c.add(*[path(bend((-0.36, 1.46 - i * 0.075, 0.16), (0.02, 1.16 - i * 0.075, 0.52 - i * 0.02), (0.37, 1.42 - i * 0.075, 0.14), 9), [0.02, 0.035, 0.045, 0.05, 0.05, 0.05, 0.045, 0.035, 0.02]) for i in range(3)], k=0.030)
    c.cut(window, k=0.045)
    c.cut(half((0, -1, 0), (0, 0.93, 0)), k=0.05).cut(Prim(lambda p: shirt('#fff', grow=-0.01).dist(p), (-0.4, 0.4, -0.3), (0.4, 1.15, 0.3)), k=0.01)
    band = Piece(lambda v, n: grey(np.full(len(v), 0.80)), tint=True, tris=420, shade=None, bones='head')  # the under-scarf, a shade darker
    band.add(ell((0, 1.80, -0.03), (0.515, 0.482, 0.487)), ell((0, 1.60, 0.0), (0.468, 0.36, 0.43)), k=0.1).cut(ell((0, 1.655, 0.52), (0.330, 0.345, 0.42)), k=0.02).keep(ell((0, 1.655, 0.50), (0.42, 0.42, 0.48)), k=0.01)
    tail = Piece(cloth_paint, tint=True, tris=360, shade=None, bones='chest').add(path(bend((0.20, 1.26, 0.27), (0.46, 1.10, 0.30), (0.33, 0.70, 0.27), 7), [0.06, 0.085, 0.10, 0.11, 0.115, 0.115, 0.09], flat=((0.3, 0.1, 1), 0.30)))
    back = Piece(cloth_paint, tint=True, tris=420, shade=None, bones='hair').add(path(bend((0, 1.45, -0.42), (0, 1.10, -0.55), (0, 0.72, -0.36), 6), [0.34, 0.36, 0.36, 0.35, 0.33, 0.24], flat=((0, 0.2, 1), 0.16)))
    return [c, band, tail, back]


HAIR = {'spiky': h_spiky, 'short': h_short, 'bob': h_bob, 'long': h_long, 'ponytail': h_ponytail, 'buns': h_buns, 'curly': h_curly, 'afro': h_afro, 'braid': h_braid, 'buzz': h_buzz, 'hijab': h_hijab}


# ---- On the head -----------------------------------------------------------------------------------------------------
def on_head(*pieces):
    for p in pieces:
        p.bones = 'head'
    return list(pieces)


def flower(at, r=0.075, petal='#fbd3de', heart=GOLD, rot=(0.1, 0.5, 0), n=5):
    m = euler(rot)
    c = v3(at)
    p = Piece(petal, tris=330, shade=(0.9, 1.05))
    for i in range(n):
        a = i * 2 * PI / n + 0.3
        p.add(ell(c + m @ v3(math.cos(a) * r, math.sin(a) * r, 0), (r * 0.72, r * 0.72, r * 0.26), rot), k=0.010)
    return [p, Piece(heart, tris=60, shade=None).add(ell(c + m @ v3(0, 0, r * 0.22), (r * 0.36, r * 0.36, r * 0.25), rot))]


def ring_band(c, y, r=0.565, w=0.034, tilt=0.0, tris=260, z=0.97):
    return Piece(c, tris=tris).add(torus((0, y, -0.045), r, w, (tilt, 0, 0), (1, 1, z)))


ACCESSORIES = {
    'flower': lambda: on_head(*flower((0.45, 2.02, 0.30), 0.082, '#fff2f5', GOLD, (0.0, 0.85, 0)), *flower((0.50, 1.88, 0.27), 0.05, '#f58fb0', GOLD, (0.1, 0.95, 0))),
    'glasses': lambda: on_head(*[Piece('#5a3a2a', tris=170, shade=None).add(torus((s * 0.20, 1.665, face_z(s * 0.2, 1.665) + 0.035), 0.122, 0.0135, (PI / 2, 0, s * -0.30), (1, 1, 1.02))) for s in SIDES], Piece('#5a3a2a', tris=40, shade=None).add(path(bend((-0.082, 1.68, 0.485), (0, 1.71, 0.51), (0.082, 1.68, 0.485), 5), [0.0125] * 5)),
                               *[Piece('#5a3a2a', tris=40, shade=None).add(cap((s * 0.315, 1.68, 0.395), (s * 0.50, 1.69, 0.06), 0.012)) for s in SIDES]),
    'grad_cap': lambda: on_head(Piece('#35313f', tris=260).add(cyl((0, 2.20, -0.05), 0.42, 0.10, 0.03, top=0.38)), Piece('#403b4c', tris=130).add(box((0, 2.325, -0.05), (0.43, 0.022, 0.43), 0.016, (0.0, PI / 4, 0))), Piece(GOLD, tris=40).add(ell((0, 2.355, -0.05), 0.03)),
                                Piece(GOLD, tris=130).add(path(bend((0, 2.355, -0.05), (0.30, 2.38, 0.17), (0.40, 2.12, 0.27), 6), [0.013] * 6), cap((0.40, 2.12, 0.27), (0.405, 1.99, 0.275), 0.028, 0.040), k=0.01)),
    'headband': lambda: on_head(ring_band(RED, 2.02, 0.548, 0.036, -0.22), Piece(RED, tris=170).add(path(bend((0.10, 1.90, -0.60), (0.24, 1.86, -0.74), (0.26, 1.62, -0.70), 5), [0.03, 0.05, 0.055, 0.055, 0.03], flat=((0.3, 0, 1), 0.35)), path(bend((0.06, 1.90, -0.60), (0.08, 1.80, -0.76), (0.04, 1.55, -0.68), 5), [0.03, 0.05, 0.055, 0.055, 0.03], flat=((0, 0, 1), 0.35)))),
    'star_clip': lambda: on_head(star(GOLD, (-0.40, 1.985, 0.345), 0.098, 0.022, 110, (-0.25, -0.72, 0.2)), star('#fff3c4', (-0.40, 1.985, 0.352), 0.055, 0.024, 60, (-0.25, -0.72, 0.2))),
    'leaf_crown': lambda: on_head(ring_band('#6b8f3a', 2.10, 0.50, 0.024, -0.12), *[Piece('#86bf4f' if i % 2 else '#6fae4a', tris=60).add(ell((math.sin(a) * 0.52, 2.135 + 0.06 * math.cos(a), math.cos(a) * 0.51 - 0.045), (0.035, 0.082, 0.016), (-0.35 * math.cos(a), a, 0.55 * (-1) ** i))) for i, a in enumerate(np.linspace(-PI, PI, 15)[:-1])]),
    'wizard_hat': lambda: on_head(Piece('#4a4796', tris=380).add(cyl((0, 2.125, -0.05), 0.80, 0.020, 0.018)).lumps(lambda p: 0.030 * np.sin(np.arctan2(p[..., 0], p[..., 2]) * 3) * smooth(0.35, 0.8, np.hypot(p[..., 0], p[..., 2]))), Piece('#5552ab', tris=420).add(path(bend((0, 2.10, -0.05), (0.0, 2.75, -0.12), (0.26, 2.93, -0.30), 8), [0.47, 0.40, 0.32, 0.245, 0.175, 0.115, 0.07, 0.03])).cut(half((0, -1, 0), (0, 2.12, 0))),
                                  Piece('#f08a3c', tris=190).add(torus((0, 2.185, -0.052), 0.440, 0.040, squash=(1, 1.2, 1))), Piece(GOLD, tris=70).add(box((0, 2.19, 0.41), (0.058, 0.052, 0.018), 0.012)), star(GOLD, (-0.12, 2.47, 0.26), 0.065, 0.016, 60, (-0.45, -0.3, 0))),
    'woodcutter_hat': lambda: on_head(Piece('#c8412f', tris=380).add(ell((0, 2.08, -0.05), (0.545, 0.34, 0.525))).cut(half((0, -1, 0), (0, 2.02, 0))), Piece('#fbf1de', tris=300).add(torus((0, 2.05, -0.045), 0.515, 0.062, squash=(1, 1.05, 0.965))), Piece('#fbf1de', tris=130).add(ell((0, 2.44, -0.05), 0.085)).lumps(lambda p: 0.012 * np.sin(p[..., 0] * 60) * np.sin(p[..., 1] * 60) * np.sin(p[..., 2] * 60))),
    'herb_crown': lambda: on_head(ring_band('#4f8f3a', 2.10, 0.505, 0.026, -0.12), *[q for i, a in enumerate((-1.2, -0.6, 0, 0.6, 1.2)) for q in flower((math.sin(a) * 0.54, 2.14 + 0.05 * math.cos(a), math.cos(a) * 0.54 - 0.03), 0.046, ('#f58fb0', '#fff2f5', '#ffd15c')[i % 3], GOLD if i % 3 != 2 else '#e8743a', (-0.2, a, 0))]),
    'holiday_sunhat': lambda: on_head(Piece('#eccb82', tris=420).add(cyl((0, 2.10, -0.05), 0.82, 0.020, 0.018)).lumps(lambda p: 0.028 * np.sin(np.arctan2(p[..., 0], p[..., 2]) * 4) * smooth(0.4, 0.85, np.hypot(p[..., 0], p[..., 2]))), Piece('#f2d592', tris=260).add(ell((0, 2.12, -0.05), (0.47, 0.30, 0.46))).cut(half((0, -1, 0), (0, 2.09, 0))), Piece(RED, tris=200).add(torus((0, 2.165, -0.05), 0.455, 0.032, squash=(1, 1.4, 0.98))), *flower((0.33, 2.22, 0.32), 0.065, '#fff2f5', GOLD, (-0.3, 0.8, 0))),
    'lion_dance_hat': lambda: on_head(Piece('#dd3b2f', tris=420).add(ell((0, 2.06, -0.05), (0.56, 0.42, 0.54))).cut(half((0, -1, 0), (0, 2.02, 0))), Piece('#fff3d8', tris=360).add(torus((0, 2.04, -0.045), 0.525, 0.060, squash=(1, 1.0, 0.965))).lumps(lambda p: 0.012 * np.sin(np.arctan2(p[..., 0], p[..., 2]) * 26)),
                                      *[q for s in SIDES for q in (Piece(WHITE, tris=110).add(ell((s * 0.20, 2.30, 0.31), (0.105, 0.105, 0.075))), Piece(INK, tris=50, shade=None).add(ell((s * 0.19, 2.295, 0.375), (0.048, 0.055, 0.025))), Piece(GOLD, tris=110).add(path(bend((s * 0.09, 2.38, 0.33), (s * 0.22, 2.50, 0.32), (s * 0.35, 2.40, 0.24), 5), [0.02, 0.032, 0.034, 0.03, 0.014])), Piece(GOLD, tris=110).add(ell((s * 0.44, 2.40, -0.05), (0.05, 0.11, 0.08), (0, 0, s * -0.6))))],
                                      Piece('#2fae7a', tris=60).add(ell((0, 2.26, 0.43), (0.055, 0.045, 0.045))), Piece(GOLD, tris=90).add(cap((0, 2.42, 0.10), (0, 2.60, 0.06), 0.06, 0.02))),
    'golden_crown': lambda: on_head(Piece(GOLD, tris=360).add(cyl((0, 2.20, -0.05), 0.40, 0.085, 0.02, top=0.43)).cut(cyl((0, 2.24, -0.05), 0.365, 0.12, 0.01, top=0.40)), *[Piece(GOLD, tris=70).add(cap((math.sin(a) * 0.405, 2.26, math.cos(a) * 0.405 - 0.05), (math.sin(a) * 0.44, 2.40, math.cos(a) * 0.44 - 0.05), 0.062, 0.010), ell((math.sin(a) * 0.445, 2.41, math.cos(a) * 0.445 - 0.05), 0.028), k=0.01) for a in np.arange(6) * PI / 3],
                                    *[Piece(c, tris=40, shade=(0.95, 1.1)).add(ell((math.sin(a) * 0.42, 2.20, math.cos(a) * 0.42 - 0.05), 0.036)) for a, c in ((0, RED), (0.7, '#57b8ee'), (-0.7, '#57b8ee'))]),
}


# ---- In the right hand (modelled upright at the origin, then put in the hand) -----------------------------------------
def rod(c, y0, y1, r, tris=110):
    return Piece(c, tris=tris).add(cap((0, y0, 0), (0, y1, 0), r))


def gem(c, y, rx, ry, tris=80, x=0.0, glow=1):
    def f(p):
        q = np.abs(p) / v3(rx, ry, rx)
        return (q.sum(-1) - 1) * min(rx, ry) * 0.55
    def facets(_):
        V, N, T = [], [], []
        for sx in (1, -1):
            for sy in (1, -1):
                for sz in (1, -1):
                    k = len(V)
                    V += [(sx * rx, 0, 0), (0, sy * ry, 0), (0, 0, sz * rx)]
                    n = np.array([sx / rx, sy / ry, sz / rx])
                    N += [n / np.linalg.norm(n)] * 3
                    T.append((k, k + 1, k + 2) if sx * sy * sz > 0 else (k, k + 2, k + 1))
        return np.array(V, F), np.array(N, F), np.array(T)
    from sculpt import _placed, with_exact
    return Piece(c, tris=tris, glow=glow, shade=(0.82, 1.1)).add(with_exact(_placed(f, (x, y, 0), None, v3(rx, ry, rx)), facets, (x, y, 0), None))


TURN, UPRIGHT = (0, PI, -PI / 4), (0, PI, -PI / 2)
WEAPONS = {
    'wooden_sword': (TURN, lambda: [Piece('#e0b988', tris=170).add(box((0, 0.42, 0), (0.060, 0.32, 0.024), 0.022), ell((0, 0.74, 0), (0.058, 0.09, 0.024)), k=0.03), Piece('#b98a56', tris=60).add(box((0, 0.42, 0), (0.010, 0.25, 0.028), 0.006)), Piece(LEATHER, tris=100).add(box((0, 0.10, 0), (0.145, 0.030, 0.038), 0.024)), rod('#8a5a3b', -0.08, 0.08, 0.030), Piece(RED, tris=50).add(ell((0, -0.11, 0), 0.042))]),
    'steel_sword': (TURN, lambda: [Piece('#dfe7f0', tris=170).add(box((0, 0.48, 0), (0.062, 0.38, 0.018), 0.014), ell((0, 0.87, 0), (0.058, 0.11, 0.018)), k=0.03), Piece('#b3c0d0', tris=60).add(box((0, 0.46, 0), (0.012, 0.33, 0.022), 0.006)), Piece(GOLD, tris=130).add(path(bend((-0.17, 0.15, 0), (0, 0.07, 0), (0.17, 0.15, 0), 5), [0.022, 0.030, 0.034, 0.030, 0.022])), rod('#35557f', -0.09, 0.08, 0.029), Piece(GOLD, tris=50).add(ell((0, -0.12, 0), 0.042)), Piece('#57b8ee', tris=30, glow=1).add(ell((0, 0.105, 0.034), 0.022))]),
    'short_bow': ((0, 0, 0), lambda: [Piece('#a8683a', tris=230).add(path([(-0.40, -0.10, 0), (-0.30, 0.02, 0), (-0.15, 0.085, 0), (0, 0.045, 0), (0.15, 0.085, 0), (0.30, 0.02, 0), (0.40, -0.10, 0)], [0.013, 0.024, 0.030, 0.034, 0.030, 0.024, 0.013])), Piece('#f6ead2', tris=30, shade=None).add(cap((-0.395, -0.098, 0), (0.395, -0.098, 0), 0.006)), Piece(LEATHER, tris=70).add(cap((-0.055, 0.052, 0), (0.055, 0.052, 0), 0.040)), *[Piece(RED, tris=40).add(cap((s * 0.29, 0.024, 0), (s * 0.315, 0.012, 0), 0.032)) for s in SIDES]]),
    'apprentice_staff': (UPRIGHT, lambda: [Piece('#8a5a3b', tris=260).add(path([(0, -0.42, 0), (0.012, 0.0, 0), (-0.008, 0.4, 0), (0, 0.80, 0)], [0.030, 0.032, 0.034, 0.042]), path(bend((0, 0.78, 0), (0.17, 0.90, 0), (0.09, 1.10, 0), 5), [0.040, 0.034, 0.028, 0.022, 0.012]), path(bend((0, 0.78, 0), (-0.17, 0.90, 0), (-0.09, 1.10, 0), 5), [0.040, 0.034, 0.028, 0.022, 0.012]), k=0.02), Piece('#6fd4ff', tris=130, glow=1).add(ell((0, 0.965, 0), 0.092)), Piece(GOLD, tris=70).add(torus((0, 0.74, 0), 0.040, 0.018))]),
    'quill': (TURN, lambda: [Piece('#fbf6ea', tris=230).add(path([(0, 0.05, 0), (0.02, 0.22, 0), (0.05, 0.40, 0), (0.10, 0.62, 0)], [0.018, 0.072, 0.080, 0.012], flat=((0, 0, 1), 0.22))), Piece('#d9cdb4', tris=50).add(path([(0, -0.08, 0), (0.02, 0.22, 0), (0.09, 0.58, 0)], [0.013, 0.013, 0.006])), Piece(INK, tris=30).add(cap((0, -0.06, 0), (0, -0.13, 0), 0.015, 0.004))]),
    'golden_quill': (TURN, lambda: [Piece('#f6c64a', tris=260).add(path([(0, 0.05, 0), (0.02, 0.24, 0), (0.05, 0.46, 0), (0.12, 0.74, 0)], [0.018, 0.085, 0.092, 0.012], flat=((0, 0, 1), 0.22))), Piece('#fff0bd', tris=50).add(path([(0, -0.08, 0), (0.02, 0.24, 0), (0.10, 0.68, 0)], [0.014, 0.014, 0.006])), Piece(INK, tris=30).add(cap((0, -0.06, 0), (0, -0.13, 0), 0.015, 0.004)), gem('#fff6d8', 0.60, 0.045, 0.065, 40, 0.16), gem('#fff6d8', 0.34, 0.035, 0.05, 40, -0.12)]),
    'crystal_wand': (TURN, lambda: [rod('#f6efe2', -0.10, 0.34, 0.026), Piece(GOLD, tris=80).add(torus((0, 0.35, 0), 0.036, 0.018)), gem('#f58fc0', 0.50, 0.090, 0.150, 90), gem('#ffc4de', 0.44, 0.045, 0.080, 40, 0.09), gem('#ffc4de', 0.43, 0.045, 0.075, 40, -0.09)]),
    'crystal_staff': (UPRIGHT, lambda: [Piece('#8a5a3b', tris=170).add(path([(0, -0.42, 0), (0.012, 0.0, 0), (-0.008, 0.4, 0), (0, 0.84, 0)], [0.030, 0.032, 0.034, 0.040])), Piece(GOLD, tris=110).add(torus((0, 0.82, 0), 0.050, 0.022)), gem('#6fd4ff', 1.02, 0.095, 0.185, 90), gem('#a9e6ff', 0.93, 0.050, 0.095, 50, 0.085), gem('#a9e6ff', 0.91, 0.045, 0.085, 50, -0.08)]),
    'sparkler_wand': (TURN, lambda: [rod('#c9ced9', -0.10, 0.46, 0.018), star('#ffd15c', (0, 0.60, 0), 0.145, 0.028, 130), star('#fff3c4', (0, 0.60, 0), 0.075, 0.032, 60), *[Piece(c, tris=30, glow=1).add(ell((x, y, 0), 0.026)) for x, y, c in ((0.19, 0.72, '#fff6d8'), (-0.18, 0.74, '#ffb347'), (0.05, 0.84, '#fff6d8'), (-0.20, 0.52, '#ffb347'))]]),
}


# ---- On the back -----------------------------------------------------------------------------------------------------
def straps(c=LEATHER):
    out = []
    for s in SIDES:
        body = shirt(c, grow=0.024)
        out.append(Piece(c, tris=130).add(body.as_prim()).keep(box((s * 0.145, 0.90, 0.0), (0.025, 0.27, 0.4), 0.01, (0, 0, s * 0.10)), k=0.006))
    return out


def on_back(*pieces):
    for p in pieces:
        p.bones = p.bones or 'chest'
    return list(pieces)


BACKPACKS = {
    'satchel': lambda: [strap('#7d4c2e', (0.17, 1.10), (-0.21, 0.64)), *[p for p in on_back(*[_hip(p) for p in (Piece('#b07a48', tris=220).add(box((-0.275, 0.56, 0.0), (0.055, 0.105, 0.13), 0.035)), Piece('#8f5b34', tris=130).add(box((-0.300, 0.60, 0.0), (0.045, 0.068, 0.136), 0.03)), Piece(GOLD, tris=50).add(ell((-0.345, 0.555, 0.0), (0.016, 0.024, 0.024))))])]],
    'explorer': lambda: on_back(Piece('#96643f', tris=360).add(box((0, 0.88, -0.315), (0.205, 0.215, 0.115), 0.075)), Piece('#b07a48', tris=220).add(box((0, 1.035, -0.325), (0.215, 0.085, 0.130), 0.06)), Piece('#7d4c2e', tris=150).add(box((0, 0.80, -0.435), (0.120, 0.090, 0.035), 0.028)), *[Piece('#5f3a25', tris=60).add(box((s * 0.105, 0.98, -0.440), (0.018, 0.075, 0.022), 0.01)) for s in SIDES], *[Piece(GOLD, tris=40).add(box((s * 0.105, 0.925, -0.462), (0.024, 0.020, 0.010), 0.006)) for s in SIDES],
                                 Piece('#7fae5a', tris=200).add(cyl((0, 1.185, -0.315), 0.085, 0.235, 0.04, (0, 0, PI / 2))), *[Piece('#5f3a25', tris=70).add(torus((s * 0.13, 1.185, -0.315), 0.084, 0.014, (0, 0, PI / 2))) for s in SIDES], *straps()),
    'book_bag': lambda: on_back(Piece('#4b82c8', tris=320).add(box((0, 0.86, -0.305), (0.195, 0.195, 0.105), 0.065)), Piece('#6ba0df', tris=130).add(box((0, 0.80, -0.415), (0.125, 0.085, 0.028), 0.024)), *[Piece(c, tris=60).add(box((x, y, -0.300), (0.032, 0.085, 0.075), 0.010, (0, 0, r))) for x, y, c, r in ((-0.115, 1.085, '#d8433b', 0.1), (-0.035, 1.105, '#f0b63a', -0.05), (0.045, 1.095, '#59a85a', 0.06), (0.125, 1.075, '#8a63c7', -0.12))], star(GOLD, (0, 0.80, -0.445), 0.052, 0.008, 60, (0, PI, 0)), *straps('#35557f')),
    'scroll_case': lambda: on_back(Piece('#c98f55', tris=220).add(cyl((0, 0.93, -0.275), 0.082, 0.335, 0.03, (0, 0, 0.62))), *[Piece('#7d4c2e', tris=100).add(cyl((0 + x, 0.93 + y, -0.275), 0.092, 0.032, 0.014, (0, 0, 0.62))) for x, y in ((-0.175, 0.245), (0.175, -0.245))], Piece('#fff3d8', tris=90).add(cyl((-0.215, 1.225, -0.275), 0.055, 0.075, 0.02, (0, 0, 0.62))), Piece(RED, tris=70).add(torus((-0.215, 1.225, -0.275), 0.052, 0.014, (0, 0, 0.62))), strap('#7d4c2e', (0.16, 1.10), (-0.20, 0.66))),
    'rattan_pack': lambda: on_back(Piece(lambda v, n: rgb('#d2a463')[None] * (0.86 + 0.14 * np.sign(np.sin(v[:, 1] * 95) * np.sin(np.arctan2(v[:, 0], v[:, 2] + 0.3) * 13)))[:, None], tris=900).add(cyl((0, 0.90, -0.325), 0.185, 0.235, 0.05, top=0.225)), *[Piece('#8f5b34', tris=170).add(torus((0, y, -0.325), r, 0.022)) for y, r in ((0.70, 0.190), (1.13, 0.224))], *[Piece(c, tris=70).add(ell(p, r)) for p, r, c in (((-0.08, 1.17, -0.30), 0.075, '#e0503f'), ((0.06, 1.18, -0.36), 0.080, '#f2a33a'), ((0.02, 1.19, -0.25), 0.065, '#86bf4f'))], *straps()),
    'owl_pack': lambda: on_back(Piece('#a8744a', tris=420).add(ell((0.24, 1.22, -0.27), (0.150, 0.180, 0.135)), *[cap((0.24 + d, 1.36, -0.27), (0.24 + d * 1.35, 1.45, -0.27), 0.04, 0.012) for d in (-0.085, 0.085)], k=0.03), Piece('#f3dcb8', tris=130).add(ell((0.24, 1.17, -0.165), (0.095, 0.110, 0.045))), *[Piece('#8a5a38', tris=100).add(ell((0.24 + d, 1.19, -0.27), (0.035, 0.115, 0.095), (0, 0, d))) for d in (-0.145, 0.145)],
                                *[q for d in (-0.055, 0.055) for q in (Piece(WHITE, tris=70, shade=None).add(ell((0.24 + d, 1.285, -0.155), (0.052, 0.054, 0.025))), Piece(INK, tris=40, shade=None).add(ell((0.24 + d * 0.9, 1.285, -0.133), (0.026, 0.030, 0.014))))], Piece(GOLD, tris=40).add(cap((0.24, 1.255, -0.135), (0.24, 1.228, -0.122), 0.018, 0.006)), *scarf_mini((0.24, 1.10, -0.27)), Piece('#96643f', tris=200).add(box((0.04, 0.90, -0.30), (0.19, 0.16, 0.10), 0.06)), *straps()),
}


def _hip(p):
    p.bones = 'hips'
    return p


def scarf_mini(at):
    return [Piece(RED, tris=120).add(torus(at, 0.115, 0.034, squash=(1, 0.9, 0.92)))]


# ---- Into the kit ----------------------------------------------------------------------------------------------------
def main():
    import wardrobe as more  # the second half of the wardrobe; it uses the helpers above
    kit = Kit()
    rig = rest_pose()
    slot = rig['handslot.r']

    def put(name, pieces):
        kit.add(name, build(pieces, weights))
    put('head', [HEAD, *ears()])
    put('hands', hands())
    put('arms', arms())
    put('legs', legs_skin())
    for part, table, extra in (('top', TOPS, more.TOPS), ('bottom', BOTTOMS, more.BOTTOMS), ('shoes', SHOES, more.SHOES), ('hairStyle', HAIR, more.HAIR), ('accessory', ACCESSORIES, more.ACCESSORIES), ('backpack', BACKPACKS, more.BACKPACKS)):
        for name, make in {**table, **extra}.items():
            put(f'{part}:{name}', make())
    for name, (frame, make) in {**WEAPONS, **more.WEAPONS}.items():
        m = build(make(), lambda v, p: (np.full(len(v), B['handslot.r']), np.full(len(v), B['handslot.r']), np.ones(len(v))))
        r = slot[:3, :3] @ euler(frame)
        m['v'] = (m['v'] @ r.T + slot[:3, 3]).astype(F)
        m['n'] = (m['n'] @ r.T).astype(F)
        kit.add(f'weapon:{name}', m)
    # The face is drawn on a sheet that follows the front of the head.
    kit.add_face('face', *patch(HEAD, -0.42, 0.42, 1.36, 2.02, 18, 14, 0.005))
    kit.save('src/world3d/art/hero-kit.json', bones=BONES, rest=[[round(float(x), 6) for x in np.linalg.inv(rig[b]).T.flatten()] for b in BONES])


if __name__ == '__main__':
    main()
