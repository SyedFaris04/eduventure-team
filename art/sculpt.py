"""The sculpting toolkit behind every EDUVENTURE model.

A model is a list of pieces. A piece is one colour of "clay": simple shapes blended smoothly together (a signed
distance field), turned into a mesh, thinned out, and snapped back onto the exact surface. Pieces are written to a small
JSON "kit" that the game reads (src/world3d/art/kit.ts). Nothing here is downloaded: every shape is our own.

Needs: pip install numpy scikit-image fast-simplification
"""
import base64
import json
import math

import fast_simplification
import numpy as np
from skimage.measure import marching_cubes

F = np.float32
PI = math.pi
QUALITY = 1.0  # scales every piece's triangle budget


def v3(*a):
    return np.array(a[0] if len(a) == 1 else a, dtype=F)


def euler(rot):
    """Rotation matrix for three.js Euler XYZ angles."""
    x, y, z = rot
    cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (rx @ ry @ rz).astype(F)


def rgb(c):
    if isinstance(c, str):
        c = c.lstrip('#')
        return np.array([int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)], dtype=F)
    return np.array(c, dtype=F)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Prim:
    """One shape: a distance function, and the box it lives in (so big grids stay quick)."""

    exact = None  # ready-made mesh for plain boxes, cylinders and gems: crisp, and only a few triangles

    def __init__(self, fn, lo, hi, thin=9.0):
        self.fn, self.lo, self.hi, self.thin = fn, v3(lo), v3(hi), float(thin)  # thin: its slimmest half-size


def _placed(fn, c, rot, reach, thin=None):
    c = v3(c)
    thin = float(np.min(reach)) if thin is None else thin
    if rot is None:
        return Prim(lambda p: fn(p - c), c - reach, c + reach, thin)
    m = euler(rot)
    r = float(np.linalg.norm(reach))
    r = np.minimum(r, np.abs(m) @ v3(reach)) if np.ndim(reach) else r
    return Prim(lambda p: fn((p - c) @ m), c - r, c + r, thin)


def ell(c, r, rot=None):
    """Ellipsoid with half-sizes r (a number makes a ball)."""
    r = v3([r] * 3) if np.isscalar(r) else v3(r)

    def f(p):
        a = np.linalg.norm(p / r, axis=-1)
        b = np.linalg.norm(p / (r * r), axis=-1)
        return a * (a - 1) / np.maximum(b, 1e-6)

    def ball(tris):
        n = int(np.clip(round(math.sqrt(tris) * 1.0), 6, 30))
        rows = max(4, int(round(n * 0.55)))
        v, m, t = _turned_mesh([(max(math.sin(a), 1e-3), -math.cos(a), math.sin(a), -math.cos(a)) for a in np.linspace(0, PI, rows + 1)], n)
        m = v / r
        return v * r, m / np.linalg.norm(m, axis=1, keepdims=True), t
    return with_exact(_placed(f, c, rot, r), ball, c, rot)


def cap(a, b, ra, rb=None):
    """A sausage from a to b whose radius goes from ra to rb."""
    rb = ra if rb is None else rb
    a, b = v3(a), v3(b)
    ab = b - a
    n = float(ab @ ab) or 1e-9

    def f(p):
        t = np.clip(((p - a) @ ab) / n, 0, 1)
        return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
    m = max(ra, rb)
    prim = Prim(f, np.minimum(a, b) - m, np.maximum(a, b) + m, min(ra, rb) if min(ra, rb) > 0.5 * m else 0.6 * m)

    def sausage(tris):
        k = int(np.clip(round(math.sqrt(tris * 0.8)), 5, 22))
        e = max(1, int(round(k / 6)))
        long = math.sqrt(n)
        rows = [(max(ra * math.sin(q), 1e-3), -ra * math.cos(q), math.sin(q), -math.cos(q)) for q in np.linspace(0, PI / 2, e + 1)] + [(max(rb * math.cos(q), 1e-3), long + rb * math.sin(q), math.cos(q), math.sin(q)) for q in np.linspace(0, PI / 2, e + 1)]
        v, nn, t = _turned_mesh(rows, k)
        y = ab / max(long, 1e-6)
        x = np.cross(y, v3(0, 0, 1) if abs(y[2]) < 0.9 else v3(1, 0, 0))
        x = x / np.linalg.norm(x)
        rot = np.stack([x, y, np.cross(x, y)])
        return (v @ rot + a).astype(F), (nn @ rot).astype(F), t
    prim.exact = sausage
    return prim


def box(c, half, r=0.02, rot=None):
    """Box with half-sizes and rounded edges."""
    h = v3(half)
    r = min(r, float(h.min()) * 0.99)

    def f(p):
        q = np.abs(p) - (h - r)
        return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
    return with_exact(_placed(f, c, rot, h), lambda tris: _box_mesh(h.astype(float), r, tris), c, rot)


def cyl(c, rad, half, r=0.02, rot=None, top=None):
    """Upright cylinder (or cone when `top` differs), rounded edges."""
    top = rad if top is None else top
    r = min(r, half * 0.99, max(rad, top) * 0.99)

    def f(p):
        t = np.clip((p[..., 1] + half) / (2 * half), 0, 1)
        d = np.hypot(p[..., 0], p[..., 2]) - (rad + (top - rad) * t - r)
        slope = math.cos(math.atan2(abs(rad - top), 2 * half))
        d = d * slope
        h = np.abs(p[..., 1]) - (half - r)
        return np.hypot(np.maximum(d, 0), np.maximum(h, 0)) + np.minimum(np.maximum(d, h), 0) - r
    m = max(rad, top)
    return with_exact(_placed(f, c, rot, v3(m, half, m)), lambda tris: _cyl_mesh(rad, top, half, r, tris), c, rot)


def _box_mesh(h, r, tris):
    """A box with rounded edges as a plain mesh."""
    small = tris <= 30
    V, N, T = [], [], []
    for axis in range(3):
        for s in (1, -1):
            u, w = (axis + 1) % 3, (axis + 2) % 3
            g = (-1.0, 1.0) if small else (-1.0, -0.999, 0.999, 1.0)
            k = len(V)
            for a in g:
                for b in g:
                    p = np.zeros(3)
                    p[axis] = s * h[axis]
                    p[u] = np.sign(a) * (h[u] if abs(a) == 1 else h[u] - r)
                    p[w] = np.sign(b) * (h[w] if abs(b) == 1 else h[w] - r)
                    if small:
                        n = np.zeros(3)
                        n[axis] = s
                    else:
                        core = np.clip(p, -(h - r), h - r)
                        n = p - core
                        n = n / np.linalg.norm(n)
                        p = core + n * r
                    V.append(p), N.append(n)
            m = len(g)
            for i in range(m - 1):
                for j in range(m - 1):
                    q = (k + i * m + j, k + (i + 1) * m + j, k + (i + 1) * m + j + 1, k + i * m + j + 1)
                    q = q if s > 0 else q[::-1]
                    T += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
    return np.array(V, F), np.array(N, F), np.array(T)


def _turned_mesh(profile, n):
    """A mesh turned round the y axis from (radius, height, normal out, normal up) rows."""
    V, N, T = [], [], []
    for r, y, nr, ny in profile:
        for i in range(n):
            a = i * 2 * PI / n
            V.append((math.sin(a) * r, y, math.cos(a) * r)), N.append((math.sin(a) * nr, ny, math.cos(a) * nr))
    for j in range(len(profile) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            T += [(a, b, b + n), (a, b + n, a + n)]
    return np.array(V, F), np.array(N, F), np.array(T)


def _cyl_mesh(rad, top, half, r, tris):
    n = int(np.clip(tris / 7, 8, 26))
    slope = math.atan2(rad - top, 2 * half)
    nr, ny = math.cos(slope), math.sin(slope)
    rows = [(1e-4, -half, 0, -1), (max(rad - r, 1e-4), -half, 0, -1), (rad, -half + r, nr, ny), (top, half - r, nr, ny), (max(top - r, 1e-4), half, 0, 1), (1e-4, half, 0, 1)]
    return _turned_mesh(rows, n)


def with_exact(prim, make, c, rot):
    m = euler(rot) if rot is not None else np.eye(3, dtype=F)

    def exact(tris):
        v, n, f = make(tris)
        return (v @ m.T + v3(c)).astype(F), (n @ m.T).astype(F), f
    prim.exact = exact
    return prim


def torus(c, big, small, rot=None, squash=(1, 1, 1)):
    """Ring lying flat (hole up), then stretched by squash."""
    s = v3(squash)

    def f(p):
        q = p / s
        return (np.hypot(np.hypot(q[..., 0], q[..., 2]) - big, q[..., 1]) - small) * float(s.min())
    def ring(tris):
        k = int(np.clip(round(math.sqrt(tris * 1.7)), 10, 40))
        j = max(4, int(round(tris / (2 * k))))
        V, N, T = [], [], []
        for q in range(k):
            a = q * 2 * PI / k
            for w in range(j):
                t = w * 2 * PI / j
                V.append(((big + small * math.cos(t)) * math.sin(a), small * math.sin(t), (big + small * math.cos(t)) * math.cos(a)))
                N.append((math.cos(t) * math.sin(a), math.sin(t), math.cos(t) * math.cos(a)))
                p0, p1, p2, p3 = q * j + w, ((q + 1) % k) * j + w, ((q + 1) % k) * j + (w + 1) % j, q * j + (w + 1) % j
                T += [(p0, p1, p2), (p0, p2, p3)]
        m = np.array(N, F) / s
        return np.array(V, F) * s, m / np.linalg.norm(m, axis=1, keepdims=True), np.array(T)
    return with_exact(_placed(f, c, rot, v3(big + small, small, big + small) * s, small * float(s.min())), ring, c, rot)


def path(points, radii, flat=None):
    """A tapering strand through points (hair locks, tails, horns). flat=(direction, factor) squeezes it like a ribbon."""
    pts = [v3(p) for p in points]
    rad = list(radii)
    if flat:
        n = v3(flat[0])
        n = n / np.linalg.norm(n)
        squeeze = np.eye(3, dtype=F) + (1 / flat[1] - 1) * np.outer(n, n).astype(F)

    def f(p):
        d = None
        for i in range(len(pts) - 1):
            a, b, ra, rb = pts[i], pts[i + 1], rad[i], rad[i + 1]
            ab = b - a
            t = np.clip(((p - a) @ ab) / max(float(ab @ ab), 1e-9), 0, 1)
            q = p - a - t[..., None] * ab
            if flat:
                q = q @ squeeze
            e = np.linalg.norm(q, axis=-1) - (ra + (rb - ra) * t)
            d = e if d is None else np.minimum(d, e)
        return d * (flat[1] if flat else 1)
    m = max(rad)
    return Prim(f, np.min(pts, 0) - m, np.max(pts, 0) + m, m * (flat[1] if flat else 1))


def bend(a, b, c, n=7):
    """Points along the curve that starts at a, leans towards b and ends at c."""
    a, b, c = v3(a), v3(b), v3(c)
    return [(1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c for t in np.linspace(0, 1, n)]


def lock(a, b, c, r, tip=0.012, flat=None, n=7):
    """A lock of hair: thickest near a third of the way, sharp at the tip."""
    ts = np.linspace(0, 1, n)
    rad = [max(tip, r * (0.72 + 0.28 * math.sin(min(1, t / 0.35) * PI / 2)) * (1 - smooth(0.35, 1.02, t))) for t in ts]
    return path(bend(a, b, c, n), rad, flat)


def half(normal, at):
    """Everything on the far side of a plane (use with cut to slice)."""
    n = v3(normal)
    n = n / np.linalg.norm(n)
    a = v3(at)
    return Prim(lambda p: (a - p) @ n, [-99] * 3, [99] * 3)


def noise(amount, scale, seed=0):
    """Gentle lumps for rocks and leaves."""
    rng = np.random.default_rng(seed)
    d = rng.normal(size=(6, 3)).astype(F)
    ph = rng.uniform(0, 6.28, 6).astype(F)
    return lambda p: amount * np.sin((p @ d.T) * scale + ph).sum(-1) / 6


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


class Piece:
    """One colour of clay. colour: '#hex' or f(points, normals) -> rgb rows. tint: the game multiplies in a chosen colour
    (skin, hair, dye). tris: how many triangles to keep. shade: (bottom, top) brightness, a soft painted gradient."""

    def __init__(self, colour, tint=False, tris=500, shade=(0.88, 1.05), cell=None, bones=None, glow=0):
        self.colour, self.tint, self.tris, self.shade, self.cell, self.bones, self.glow = colour, tint, tris, shade, cell, bones, glow
        self.ops = []
        self.bump = None

    def add(self, *prims, k=0.03):
        for p in prims:
            self.ops.append(('+', p, k))
        return self

    def cut(self, *prims, k=0.01):
        for p in prims:
            self.ops.append(('-', p, k))
        return self

    def keep(self, *prims, k=0.01):
        for p in prims:
            self.ops.append(('&', p, k))
        return self

    def lumps(self, f):
        self.bump = f
        return self

    def dist(self, p):
        """Exact distance at a list of points."""
        d = np.full(p.shape[:-1], 9.0, F)
        for op, prim, k in self.ops:
            e = prim.fn(p)
            d = smin(d, e, k) if op == '+' else -smin(-d, e, k) if op == '-' else -smin(-d, -e, k)
        return d + self.bump(p) if self.bump else d

    def as_prim(self, grow=0.0):
        """This piece as a shape for another piece (a shirt over a body, a patch on a coat)."""
        lo = np.min([o[1].lo for o in self.ops if o[0] == '+'], 0)
        hi = np.max([o[1].hi for o in self.ops if o[0] == '+'], 0)
        return Prim(lambda p: self.dist(p) - grow, lo - grow, hi + grow)

    def bounds(self):
        lo = np.min([o[1].lo for o in self.ops if o[0] == '+'], 0)
        hi = np.max([o[1].hi for o in self.ops if o[0] == '+'], 0)
        for op, prim, _ in self.ops:
            if op == '&':
                lo, hi = np.maximum(lo, prim.lo), np.minimum(hi, prim.hi)
        return lo, hi

    def mesh(self):
        if len(self.ops) == 1 and self.ops[0][1].exact and not self.bump:
            return self.ops[0][1].exact(self.tris)
        lo, hi = self.bounds()
        size = float((hi - lo).max())
        # Fine enough for the slimmest shape in the piece, but never a grid of more than about five million points.
        thin = min(o[1].thin for o in self.ops if o[0] == '+')
        cell = self.cell or max(min(size / 72, thin * 0.7), 0.0025, (float(np.prod(hi - lo + 0.02)) / 5e6) ** (1 / 3))
        # Off the round numbers: a flat side lying exactly on the grid makes slivers that can't be thinned out.
        lo, hi = lo - cell * v3(3.37, 3.41, 3.29), hi + cell * 3
        n = np.ceil((hi - lo) / cell).astype(int) + 1
        ax = [lo[i] + np.arange(n[i], dtype=F) * cell for i in range(3)]
        d = np.full(n, 9.0, F)
        for op, prim, k in self.ops:
            pad = max(k * 2, cell * 3) + 0.02
            a = np.maximum(((prim.lo - pad - lo) / cell).astype(int), 0)
            b = np.minimum(((prim.hi + pad - lo) / cell).astype(int) + 2, n)
            if op == '&':
                a, b = np.zeros(3, int), n
            if (b <= a).any():
                continue
            sl = tuple(slice(a[i], b[i]) for i in range(3))
            p = np.stack(np.meshgrid(*[ax[i][sl[i]] for i in range(3)], indexing='ij'), -1).astype(F)
            e = prim.fn(p)
            d[sl] = smin(d[sl], e, k) if op == '+' else -smin(-d[sl], e, k) if op == '-' else -smin(-d[sl], -e, k)
        if self.bump:
            p = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(F)
            d = d + self.bump(p)
        if d.min() >= 0:
            raise ValueError(f'nothing left of this piece: colour {self.colour}, box {lo} to {hi}')
        v, f, _, _ = marching_cubes(d, 0.0, spacing=(cell,) * 3)
        v = v.astype(F) + lo
        f = f[:, ::-1]
        want = max(24, self.tris * QUALITY)
        for _ in range(8):  # flat, tilted sides need a few passes; the tiny shake keeps their triangles from locking up
            if len(f) <= want * 1.15:
                break
            v = v + np.random.default_rng(len(f)).uniform(-cell * 0.02, cell * 0.02, v.shape).astype(F)
            v, f = fast_simplification.simplify(v, f.astype(np.int64), target_reduction=1 - want / len(f), agg=7)
        v = v.astype(F)
        # Snap back onto the exact surface, then read exact normals from it.
        for _ in range(2):
            v = v - np.clip(self.dist(v), -cell, cell)[:, None] * self.normals(v)
        nrm = self.normals(v)
        # Outward faces.
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        if (np.einsum('ij,ij->i', fn, nrm[f[:, 0]]) > 0).mean() < 0.5:
            f = f[:, ::-1]
        ok = np.linalg.norm(fn, axis=1) > 1e-10
        return v, nrm, f[ok]

    def normals(self, v, e=0.004):
        g = np.stack([self.dist(v + v3(e if i == 0 else 0, e if i == 1 else 0, e if i == 2 else 0)) - self.dist(v - v3(e if i == 0 else 0, e if i == 1 else 0, e if i == 2 else 0)) for i in range(3)], -1)
        return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)

    def paint(self, v, n):
        c = self.colour(v, n) if callable(self.colour) else np.repeat(rgb(self.colour)[None], len(v), 0)
        if self.shade:
            lo, hi = v[:, 1].min(), v[:, 1].max()
            up = (v[:, 1] - lo) / max(hi - lo, 1e-6) * 0.65 + (n[:, 1] * 0.5 + 0.5) * 0.35
            c = c * (self.shade[0] + (self.shade[1] - self.shade[0]) * up)[:, None]
        return np.clip(c, 0, 1)


class Flat:
    """A ready-made mesh (planks, leaves): arrays of points, normals, faces and colours."""

    def __init__(self, v, n, f, c, tint=False, glow=0):
        self.data = (np.asarray(v, F), np.asarray(n, F), np.asarray(f), np.asarray(c, F))
        self.tint, self.glow, self.bones = tint, glow, None

    def mesh(self):  # QUALITY scales every triangle budget
        return self.data[:3]

    def paint(self, v, n):
        return np.clip(self.data[3], 0, 1)


def patch(piece, x0, x1, y0, y1, nx=14, ny=12, lift=0.006, front=2.0, clip=None):
    """A sheet laid on the front of a piece (looking along -z): the face is drawn on it. Returns points, normals, uv, faces."""
    xs, ys = np.linspace(x0, x1, nx), np.linspace(y0, y1, ny)
    g = np.array([[x, y, front] for y in ys for x in xs], F)
    for _ in range(60):  # walk towards the surface along -z
        d = piece.dist(g)
        g[:, 2] -= np.clip(d, -0.05, 0.12) * 0.7
        if np.abs(d).max() < 1e-4:
            break
    hit = np.abs(piece.dist(g)) < 0.01
    nrm = piece.normals(g)
    p = g + nrm * lift
    uv = np.array([[i / (nx - 1), j / (ny - 1)] for j in range(ny) for i in range(nx)], F)
    q = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]
    f = [t for a, b, c, d in q if hit[[a, b, c, d]].all() for t in ((a, b, c), (a, c, d))]
    return p, nrm, uv, np.array(f)


def build(pieces, bones=None):
    """All pieces as one mesh. bones(points, piece) -> (bone a, bone b, weight of a)."""
    V, N, C, T, I, B, G = [], [], [], [], [], [], []
    base = 0
    for pc in pieces:
        v, n, f = pc.mesh()
        V.append(v), N.append(n), C.append(pc.paint(v, n)), T.append(np.full(len(v), 1 if pc.tint else 0)), I.append(f + base)
        G.append(np.full(len(v), pc.glow))
        if bones:
            B.append(np.stack(bones(v, pc), -1))
        base += len(v)
    out = dict(v=np.concatenate(V), n=np.concatenate(N), c=np.concatenate(C), t=np.concatenate(T), g=np.concatenate(G), f=np.concatenate(I))
    if bones:
        out['b'] = np.concatenate(B)
    return out


def steps(cols):
    """Each number as its difference from the one before (small numbers pack well): zigzag, low bytes then high bytes."""
    d = np.diff(cols.astype(np.int32), prepend=0, axis=-1)
    z = ((d << 1) ^ (d >> 31)).astype(np.uint16)
    return np.concatenate([(z & 255).astype(np.uint8).ravel(), (z >> 8).astype(np.uint8).ravel()])


def reorder(m):
    """Numbers the points in the order the triangles first use them, so neighbours sit together."""
    f = np.asarray(m['f'])
    f = f[np.lexsort((np.sort(f, 1)[:, 1], f.min(1)))] if len(f) else f
    first = {}
    order = []
    for i in f.ravel():
        if i not in first:
            first[i] = len(order)
            order.append(i)
    order = np.array(order)
    out = {k: (np.vectorize(first.get)(f) if k == 'f' else np.asarray(a)[order]) for k, a in m.items()}
    return out


def moved(prim, by):
    by = v3(by)
    out = Prim(lambda p: prim.fn(p - by), prim.lo + by, prim.hi + by, prim.thin)
    if prim.exact:
        def exact(tris):
            v, n, f = prim.exact(tris)
            return v + by, n, f
        out.exact = exact
    return out


class Kit:
    """Many named meshes in one compact file."""

    def __init__(self):
        self.index, self.blob = {}, bytearray()

    def _put(self, arr):
        at = len(self.blob)
        self.blob += arr.tobytes()
        while len(self.blob) % 4:
            self.blob += b'\0'
        return at

    def add(self, name, m):
        m = reorder(m)
        v = m['v']
        lo, hi = v.min(0), v.max(0)
        q = np.round((v - lo) / np.maximum(hi - lo, 1e-6) * 4095)
        # `extra` per point: tint in bit 0, glow in bit 1.
        extra = (m['t'].astype(np.uint8) | (np.asarray(m['g']) > 0).astype(np.uint8) << 1)
        e = dict(n=len(v), i=int(m['f'].size), lo=[round(float(x), 5) for x in lo], hi=[round(float(x), 5) for x in hi])
        # Written column by column: similar numbers sit together, so the file compresses well.
        e['p'] = self._put(steps(q.T))
        e['m'] = self._put(steps(np.round(m['n'].T * 63)))
        e['c'] = self._put(steps(np.concatenate([np.round(m['c'].T * 255), extra[None]])))
        e['f'] = self._put(steps(m['f'].ravel()[None]))
        if 'b' in m:
            b = m['b']
            e['b'] = self._put(steps(np.stack([b[:, 0], b[:, 1], np.round(b[:, 2] * 63)])))
        self.index[name] = e
        return e

    def add_face(self, name, p, n, uv, f):
        lo, hi = p.min(0), p.max(0)
        q = np.round((p - lo) / np.maximum(hi - lo, 1e-6) * 4095)
        self.index[name] = dict(n=len(p), i=int(f.size), lo=[round(float(x), 5) for x in lo], hi=[round(float(x), 5) for x in hi],
                                p=self._put(steps(q.T)), m=self._put(steps(np.round(n.T * 63))),
                                u=self._put(steps(np.round(uv.T * 4095))), f=self._put(steps(f.ravel()[None])))

    def save(self, file, **more):
        with open(file, 'w', newline='\n') as fh:
            json.dump(dict(meshes=self.index, data=base64.b64encode(bytes(self.blob)).decode(), **more), fh, separators=(',', ':'))
            fh.write('\n')
        tris = sum(e['i'] // 3 for e in self.index.values())
        print(f'{file}: {len(self.index)} meshes, {tris} triangles, {len(self.blob) / 1024:.0f} KB')
