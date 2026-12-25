"""Clay shapes for the game: Paina, trees, rocks and goblins. Soft shapes that melt together, meshed, simplified in Blender,
with contact shadow baked into the colour of every point.
blender -b -P clay.py -- KIT.json SCULPT.json [names...]      (needs numpy and scikit-image in Blender's Python)
Space is the game's own: Y up, -Z is the front."""
import bpy, sys, math, json, base64, random, os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from skimage.measure import marching_cubes
A = sys.argv[sys.argv.index('--') + 1:]
KIT_F, SCULPT_F, ONLY = A[0], A[1], A[2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
kit = json.load(open(KIT_F)) if os.path.exists(KIT_F) else {}
sculpt = json.load(open(SCULPT_F)) if os.path.exists(SCULPT_F) and ONLY else {}
want = lambda n: not ONLY or any(n.startswith(o) for o in ONLY)
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
def rgb(h): return np.array([((v / 255 + .055) / 1.055) ** 2.4 if v > 10 else v / 255 / 12.92 for v in ((h >> 16) & 255, (h >> 8) & 255, h & 255)])
def smooth(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
VIOLET = np.array([.50, .30, .56])  # what a crease turns toward

# ---------- shapes ----------
def rot(rx=0, ry=0, rz=0):
    c, s = math.cos, math.sin
    X = np.array([[1, 0, 0], [0, c(rx), -s(rx)], [0, s(rx), c(rx)]]); Y = np.array([[c(ry), 0, s(ry)], [0, 1, 0], [-s(ry), 0, c(ry)]]); Z = np.array([[c(rz), -s(rz), 0], [s(rz), c(rz), 0], [0, 0, 1]]); return Y @ X @ Z
def E(c, r, col, k=.03, R=None, cut=None):  # ball or egg. cut: (normal, offset) keeps the side below that plane
    c = np.array(c, float); r = np.array([r] * 3 if np.isscalar(r) else r, float); M = None if R is None else rot(*R)
    def d(p):
        q = p - c
        if M is not None: q = q @ M
        k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); o = np.where(k1 < 1e-6, -r.min(), k0 * (k0 - 1) / np.maximum(k1, 1e-6))
        if cut: o = smax(o, q @ np.array(cut[0], float) - cut[1], .02)
        return o
    return dict(d=d, col=rgb(col), k=k, lo=c - r.max(), hi=c + r.max())
def C(a, b, ra, rb, col, k=.03):  # tapered stick
    a, b = np.array(a, float), np.array(b, float); v = b - a; m = max(ra, rb)
    def d(p): t = np.clip(((p - a) @ v) / (v @ v), 0, 1); return np.linalg.norm(p - a - t[..., None] * v, axis=-1) - (ra + (rb - ra) * t)
    return dict(d=d, col=rgb(col), k=k, lo=np.minimum(a, b) - m, hi=np.maximum(a, b) + m)
def T(c, R0, r, col, k=.01, R=None, s=(1, 1)):  # ring lying flat, s stretches it in x and z
    c = np.array(c, float); M = None if R is None else rot(*R)
    def d(p):
        q = p - c
        if M is not None: q = q @ M
        return np.hypot(np.hypot(q[..., 0] / s[0], q[..., 2] / s[1]) - R0, q[..., 1]) - r
    m = R0 * max(s) + r; return dict(d=d, col=rgb(col), k=k, lo=c - m, hi=c + m)
def path(pts, r0, r1, col, k=.03): n = len(pts) - 1; return [C(pts[i], pts[i + 1], r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n, col, k if i == 0 else .05) for i in range(n)]
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def field(L, p):
    o = np.full(p.shape[:-1], 1e9)
    for s in L: o = smin(o, s['d'](p), s['k'])
    return o

def build(fn, lo, hi, step, tris, color, ao_dist, ao_pow=1.0, floor=None):
    """fn(points)->distance. Returns positions, normals, triangles, colours."""
    lo, hi = np.array(lo) - step * 2.5, np.array(hi) + step * 2.5; ax = [np.arange(l, h, step) for l, h in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
    v, f, _, _ = marching_cubes(fn(g).astype(np.float32), 0, spacing=(step,) * 3); v = v + lo
    m = bpy.data.meshes.new('m'); m.from_pydata(v.tolist(), [], f.tolist()); m.update(); o = bpy.data.objects.new('m', m); sc.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    if len(f) > tris: md = o.modifiers.new('d', 'DECIMATE'); md.ratio = tris / len(f); md.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier=md.name)
    m = o.data; P = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', P); P = P.reshape(-1, 3).astype(float); I = np.array([list(p.vertices) for p in m.polygons], np.int64); bpy.data.objects.remove(o)
    def grad(P, e): return np.stack([fn(P + np.eye(3)[i] * e) - fn(P - np.eye(3)[i] * e) for i in range(3)], -1)
    for _ in range(2): N = grad(P, step * .4); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); P = P - N * np.clip(fn(P), -step, step)[:, None]
    N = grad(P, step * .8); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    fnm = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); flip = (fnm * N[I].mean(1)).sum(1) < 0; I[flip] = I[flip][:, ::-1]
    t = BVHTree.FromPolygons(P.tolist(), I.tolist()); rnd = random.Random(3); D = []
    for i in range(56): z = math.sqrt((i + .5) / 56); a = i * 2.39996; r = math.sqrt(1 - z * z); D.append((r * math.cos(a), r * math.sin(a), z))
    ao = np.ones(len(P))
    for i in range(len(P)):
        n = Vector(N[i]); q = n.to_track_quat('Z', 'Y'); p = Vector(P[i]) + n * ao_dist * .015; s = 0
        for k in D:
            d = q @ Vector(k); h = t.ray_cast(p, d, ao_dist)
            if h[0] is not None: s += 1 - (h[3] / ao_dist) ** 2
        ao[i] = 1 - s / 56
    ao = .30 + .70 * np.clip(ao, 0, 1) ** ao_pow; col = color(P, N); col = col * (VIOLET + (1 - VIOLET) * ao[:, None]); return P, N, I, col
def pack(dst, name, P, N, I, col):
    s = float(np.abs(P).max()); dst[name] = dict(s=round(s, 5), p=b64(np.round(P / s * 32767).astype(np.int16)), n=b64(np.round(N * 127).astype(np.int8)), c=b64(np.round(np.sqrt(np.clip(col, 0, 1)) * 255).astype(np.uint8)), i=b64(I.astype(np.uint16))); print('MODEL', name, len(P), 'points', len(I), 'triangles')
def parts(dst, name, L, step, tris, ao_dist, ao_pow=1.0, tint=None, sharp=70):
    lo = np.min([s['lo'] for s in L], 0); hi = np.max([s['hi'] for s in L], 0)
    def color(P, N):
        w = np.stack([np.maximum(s['d'](P), 0) for s in L], -1); w = np.exp(-(w - w.min(-1, keepdims=True)) * sharp); w = w ** 2; c = (w @ np.stack([s['col'] for s in L])) / np.maximum(w.sum(-1, keepdims=True), 1e-9); return c if tint is None else tint(P, N, c)
    pack(dst, name, *build(lambda p: field(L, p), lo, hi, step, tris, color, ao_dist, ao_pow))

# ---------- blossom: heaps of soft lobes ----------
CROWNS = [[[0, 11.6, 0, 3.4, 2.5], [3.3, 10, .8, 2.7, 1.9], [-2.7, 10.3, 2, 2.6, 1.9], [-1.6, 9.7, -2.9, 2.7, 1.8], [2, 9.5, -2.9, 2.1, 1.5], [.9, 9.3, 3.5, 2.2, 1.5]], [[.4, 12.4, .2, 2.9, 2.2], [2.6, 10.4, 2, 2.7, 1.9], [-3.3, 10.8, .4, 2.9, 2], [.6, 10, -3.1, 2.8, 1.9], [-1.2, 9.4, 3.3, 2.1, 1.4], [4.1, 9.3, -1.2, 1.9, 1.3]], [[-.6, 11.2, -.2, 3.6, 2.3], [3.5, 10.6, -.6, 2.8, 2], [-3.6, 9.5, 1.4, 2.4, 1.6], [.5, 9.7, 3.2, 2.8, 1.8], [-1.6, 9.6, -3.3, 2.3, 1.6], [2.6, 9.0, -3.3, 1.7, 1.2]]]
SLIM = [[0, 4.5, 0, 1.55, 1.2], [1.05, 3.8, .5, 1.1, .8], [-.9, 3.9, -.5, 1.15, .85], [.1, 3.6, -1.1, .85, .62]]
SHRUB = [[0, .42, 0, .72, .62], [.62, .26, .2, .5, .42], [-.52, .28, .3, .52, .44], [.05, .22, -.58, .48, .38]]
def crown(name, puffs, seed, step, near, far, lobes):
    r = random.Random(seed); L = []; y0 = min(q[1] - q[4] for q in puffs); y1 = max(q[1] + q[4] for q in puffs); size = max(q[3] for q in puffs)
    for x, y, z, R, Y in puffs:
        L.append(E((x, y, z), (R * .86, Y * .82, R * .86), 0xffffff, k=size * .10))
        for i in range(lobes):
            t = (i + .5) / lobes; e = 1 - t * 1.25; h = math.sqrt(max(0, 1 - e * e)); a = i * 2.39996 + r.random() * .6; s = R * r.uniform(.34, .50)
            L.append(E((x + math.cos(a) * h * R * .70, y + e * Y * .70, z + math.sin(a) * h * R * .70), (s, s * .88, s), 0xffffff, k=size * .07))
    def tint(P, N, c): t = smooth(y0, y1, P[:, 1])[:, None]; u = (N[:, 1:2] * .5 + .5); return (.74 + .20 * t + .06 * u) * np.concatenate([np.ones_like(t), .82 + .18 * t, .94 + .02 * t], 1)
    parts(kit, name, L, step, near, size * .85, 1.15, tint)
    parts(kit, name + 'Far', L, step * 1.7, far, size * .85, 1.15, tint)
for k in range(3):
    if want('crown'): crown(f'crown{k}', CROWNS[k], 11 + k, .15, 4200, 700, 9)
if want('slim'): crown('slim', SLIM, 31, .07, 1700, 360, 8)
if want('shrub'): crown('shrub', SHRUB, 41, .035, 1100, 240, 7)

# ---------- paineira trunks: one swollen body that runs into its limbs ----------
SAGE = 0xa9cf9a
if want('trunk'):
    for k in range(3):
        r = random.Random(70 + k); bx = lambda h: .22 * math.sin(h * .42 + k * 2); bz = lambda h: .18 * math.cos(h * .36 + k) - .18 * math.cos(k)
        rad = lambda h: .62 + (.30 - .62) * min(1, max(0, h / 8.2)) + .40 * math.exp(-(((h / 8.2 - .30) / .20) ** 2)); hs = [-1.2, .0, .8, 1.6, 2.4, 3.2, 4.2, 5.4, 6.6, 7.8]; L = [C((bx(a), a, bz(a)), (bx(b), b, bz(b)), rad(a), rad(b), SAGE, .3) for a, b in zip(hs, hs[1:])]
        for i in range(5): a = i / 5 * math.tau + k; L.append(C((math.cos(a) * .35, .75, math.sin(a) * .35), (math.cos(a) * 1.15, -.25, math.sin(a) * 1.15), .30, .16, SAGE, .35))
        for p in CROWNS[k]: e = (p[0] * .82, p[1] - p[4] * .2, p[2] * .82); m = ((bx(7.4) + e[0]) / 2 + r.uniform(-.2, .2), (7.4 + e[1]) / 2 - .30, (bz(7.4) + e[2]) / 2); L += [C((bx(7.4), 7.3, bz(7.4)), m, .27, .20, SAGE, .35), C(m, e, .20, .13, SAGE, .12)]
        tint = lambda P, N, c: c * np.stack([.80 + .30 * smooth(0, 8, P[:, 1]), .88 + .12 * smooth(0, 8, P[:, 1]), .92 + 0 * P[:, 1]], -1)
        parts(kit, f'trunk{k}', L, .085, 2600, 1.6, 1.2, tint); parts(kit, f'trunk{k}Far', L, .12, 420, 1.6, 1.2, tint)

# ---------- rocks: round boulders worn flat on a few sides ----------
def rock(name, seed, n, s, tris, step, kk=.16, base=.60):
    r = random.Random(seed); s = np.array(s); pl = []
    for i in range(n): v = np.array([r.random() - .5, (r.random() - .35) * .7, r.random() - .5]); pl.append((v / np.linalg.norm(v), base + r.random() * .22))
    def fn(p):
        q = p / s; d = np.linalg.norm(q, axis=-1) - 1
        for v, o in pl: d = smax(d, q @ v - o, kk)
        return d * s.min()
    m = max(s) * 1.05; pack(kit, name, *build(fn, [-m] * 3, [m] * 3, step, tris, lambda P, N: np.ones((len(P), 3)) * (.80 + .20 * smooth(-.6, .5, P[:, 1:2] / s[1])), 1, 1))
if want('rock'):
    for i, a in enumerate(((5, 9, (1.15, .85, .95)), (6, 10, (.95, 1.05, 1.0)), (7, 9, (1.2, .7, 1.1)))): rock(f'rock{i}', *a, 700, .06); rock(f'pebble{i}', *a, 90, .12)
    rock('cliff0', 8, 12, (1, 1.15, .8), 1500, .045, .10); rock('cliff1', 9, 13, (.9, 1.3, .85), 1500, .045, .10); rock('menhir', 12, 8, (.52, 1.08, .36), 800, .035, .22, .68)

# ---------- Paina ----------
if want('paina'):
    W_, CREAM, PINK, ROSE, HONEY, SCARF = 0xfffaf4, 0xffefdf, 0xff9cc0, 0xf4638f, 0xe9a94f, 0xe8663f
    G5 = 2.39996; ball = [E((0, .88, 0), (.63, .66, .59), W_, .1)]
    for i in range(26):  # cotton: a few big soft lobes, none on the face
        y = 1 - 2 * (i + .5) / 26; h = math.sqrt(1 - y * y); a = i * G5; x, z = math.cos(a) * h, math.sin(a) * h
        if z < -.35 and -.45 < y < .72 and abs(x) < .78: continue
        r = .27 + .05 * math.sin(i * 5.1); ball.append(E((x * (.79 - r), .88 + y * (.82 - r), z * (.75 - r)), r, W_, .06))
    ball += [E((0, 1.0, -.27), (.47, .39, .345), CREAM, .10), E((0, 1.49, -.33), .15, W_, .05), E((.21, 1.44, -.29), .135, W_, .05), E((-.21, 1.44, -.29), .135, W_, .05), E((.03, 1.61, -.13), (.17, .15, .17), W_, .06)]
    F = lambda P, N, c: c + (rgb(0xffbdd4) - c) * (.75 * smooth(.50, .20, P[:, 1]))[:, None]
    parts(kit, 'paina_ball', ball, .034, 7000, .55, 1.15, F, sharp=45)
    def front(x, y, z=-1.6):  # where the surface is, seen from the front
        for _ in range(80): z += max(float(field(ball, np.array([x, y, z]))) * .7, 0)
        return round(z, 4)
    print('FACE eye', front(.19, 1.06), 'cheek', front(.31, .91), 'nose', front(0, .975), 'mouth', front(0, .92))
    def wrap(p):  # a band of cloth that lies on the cotton and follows its lobes
        o = field(ball, p) - .035; t = np.abs((p[..., 1] - .775) * math.cos(.2) - p[..., 2] * math.sin(.2)) - .062; return np.hypot(np.maximum(o, 0), np.maximum(t, 0)) + np.minimum(np.maximum(o, t), 0) - .045
    parts(kit, 'paina_scarf', [dict(d=wrap, col=rgb(SCARF), k=.02, lo=np.array([-.85, .4, -.85]), hi=np.array([.85, 1.15, .85])), E((.23, .90, .70), (.130, .110, .105), SCARF, .03)], .026, 3000, .3, 1.0)
    fl = lambda L, m: [dict(s, d=(lambda d: lambda p: d(p * np.array([1, 1, 1 / m])) * m)(s['d'])) for s in L]
    parts(kit, 'paina_scarfend', fl([C((0, 0, 0), (0, -.44, 0), .085, .125, SCARF), C((-.10, -.50, 0), (.10, -.50, 0), .055, .055, 0xf7a04e, .02)], .42), .016, 700, .15, 1, lambda P, N, c: np.where((np.abs(P[:, 1] + .33) < .035)[:, None], rgb(0xf7a04e), c))
    T_ = [E((0, 0, .25), (.245, .24, .25), W_, .12)] + [E((math.cos(i * G5) * h * .13, y * .13, .25 + math.sin(i * G5) * h * .13), .165, W_, .10) for i in range(9) for y in [1 - 2 * (i + .5) / 9] for h in [math.sqrt(1 - y * y)]]
    parts(kit, 'paina_tail', T_, .020, 2000, .3, 1, lambda P, N, c: (lambda a: a + (rgb(ROSE) - a) * smooth(.40, .60, P[:, 2])[:, None])(c + (rgb(PINK) - c) * smooth(.18, .40, P[:, 2])[:, None]))
    parts(kit, 'paina_foot', [E((0, 0, -.07), (.175, .135, .235), ROSE)] + [E((x, .01, -.27), .055, 0xff86aa, .02) for x in (-.085, 0, .085)], .02, 600, .2)
    for nm, l in (('paina_arm', .30), ('paina_armlong', .46)): parts(kit, nm, [C((0, 0, 0), (0, -l, 0), .13, .115, W_), E((0, -l - .04, 0), (.118, .110, .118), ROSE, .02), C((-.05, -l + .02, -.07), (-.075, -l - .03, -.115), .042, .040, ROSE, .02)], .018, 800, .2, 1, None, 90)
    o = .04; HN = [q for s in (1, -1) for p in [lambda a, b, c: (s * (.17 + a), 1.56 + b, c - .02)] for q in (C(p(0, -.05, 0), p(.10, .20, .02), .062, .052, HONEY, o), C(p(.10, .20, .02), p(.16, .44, 0), .052, .042, HONEY, o), C(p(.10, .20, .02), p(.27, .33, -.03), .046, .040, HONEY, o), E(p(.16, .46, 0), .052, 0xffdca4, o), E(p(.28, .34, -.03), .048, 0xffdca4, o))]
    parts(kit, 'paina_horns', HN, .017, 1300, .2)
    parts(kit, 'paina_ear', [E((.16, .12, 0), (.145, .31, .085), W_, .03, R=(0, 0, -.85)), E((.17, .125, -.055), (.080, .20, .045), PINK, .03, R=(0, 0, -.85))], .02, 700, .25, 1, lambda P, N, c: c + (rgb(ROSE) - c) * smooth(.22, .40, np.abs(P[:, 0]))[:, None], 90)

if want('hut'):  # a goblin tent: one crooked cone of patched cloth
    pts = [(0, -.3, 0), (.02, .9, .10), (.10, 2.1, .16), (.32, 3.3, .02), (.66, 4.2, -.14), (.95, 4.85, -.05)]; rs = [1.95, 1.62, 1.12, .62, .32, .13]
    L = [C(a, b, ra, rb, 0x7a62c4, .12) for a, b, ra, rb in zip(pts, pts[1:], rs, rs[1:])] + [T((0, .05, 0), 1.86, .16, 0x5b4699, .15)]
    pa = [(.9, 2.3, .55, 0xf08a4a), (-1.7, 1.2, .5, 0x9a7fe0), (2.6, 1.0, .6, 0x5b4699), (-.6, 3.0, .4, 0x5b4699), (2.0, 3.2, .4, 0x9a7fe0), (.1, 2.9, .35, 0xf2b53a)]
    def cloth(P, N, c):
        a = np.arctan2(-P[:, 0], -P[:, 2])
        for pa_, h, w, col in pa: d = np.maximum(np.abs((a - pa_ + math.pi) % (2 * math.pi) - math.pi) * (1.9 - .38 * h), np.abs(P[:, 1] - h)); c = np.where((d < w * .6)[:, None], rgb(col), c)
        return c
    parts(kit, 'hut', L, .085, 2600, 1.2, 1.1, cloth)

# ---------- goblins ----------
BONE, WOOD, DARK, BOOT = 0xf3e3c2, 0xa8704a, 0x2a1638, 0x5b3340
GOB = dict(  # skin, cloth, trousers, torso width, arm width
    scamp=(0x9a86ec, 0xf0703a, 0x8a2f45, 1, 1), thief=(0xc67ae2, 0xf2b53a, 0x5a3f86, 1, 1), slinger=(0x6fa2ee, 0xf08a4a, 0x8a4a35, 1, 1), bomber=(0xe07cb8, 0xe8554a, 0x6a2f5a, 1, 1),
    brute=(0x7f92e6, 0xe8663a, 0x7a3040, 1.45, 1.6), shaman=(0x74d2da, 0xf0c25a, 0x6a4a9a, 1, 1), ogre=(0x9080da, 0xe05c3a, 0x6a2c48, 1.6, 1.8))
def dim(h, k): return sum(int(((h >> s) & 255) * k) << s for s in (16, 8, 0))
def goblin(n, sk, cl, tr, tw, aw):
    big = tw > 1; sd, cd = dim(sk, .82), dim(cl, .78)
    # head: a wide soft egg, long ears, bulb of a nose
    H = [E((0, .165, .0), (.215, .175, .185), sk), E((0, .085, -.055), (.150, .095, .125), sk, .06), E((0, .125, -.200), (.048, .043, .052), dim(sk, 1.0), .025)]
    if big: H += [E((0, .055, -.075), (.175, .085, .125), sk, .05)]
    for s in (-1, 1):
        H += [C((s * .17, .17, .01), (s * .33, .235, .045), .062, .036, sk, .05), C((s * .33, .235, .045), (s * .43, .285, .075), .036, .012, 0xf07a9a if not big else sd, .04), E((s * .255, .195, -.018), (.075, .030, .020), 0xf08aa6, .012, R=(0, s * -.25, s * .42))]
    H += [C((-.055, .045 if not big else .03, -.172 if not big else -.188), (.055, .045 if not big else .03, -.172 if not big else -.188), .010, .010, DARK, .004)]  # mouth
    for s in (-1, 1): H += [C((s * .045, .045, -.176), (s * .047, .078, -.180), .012, .005, BONE, .004)] if not big else [C((s * .075, .035, -.185), (s * .085, .115, -.215), .020, .007, BONE, .006)]
    # body: short tunic that flares, belt, scarf
    B = [C((0, .20, 0), (0, .10, 0), .100, .135, cl, .06), E((0, .055, 0), (.170, .085, .155), cl, .05), T((0, .098, 0), .143, .018, cd, .008, s=(1.02, .98)), E((0, .098, -.152), (.030, .026, .016), 0xffd27a, .005), T((0, .235, 0), .088, .036, 0xfff0d8 if n in ('scamp', 'bomber', 'ogre') else dim(cl, .9), .02), E((0, .27, 0), (.075, .06, .075), sk, .02)]
    if big: B += [E((0, .20, 0), (.150, .12, .13), cl, .06), E((0, .09, -.03), (.175, .13, .165), cl, .06), E((0, -.02, 0), (.135, .075, .11), tr, .03)]
    # arm: puffed sleeve, mitten
    M = [C((0, -.01, 0), (.012, -.13, -.005), .042 * aw ** .5, .060 * aw ** .5, cl, .03), T((.013, -.165, -.006), .036 * aw ** .5, .016, cd, .01), C((.012, -.16, -.005), (.012, -.25, -.015), .030 * aw ** .5, .033 * aw ** .5, sk, .015), E((.012, -.295, -.025), (.050 * aw ** .4, .056 * aw ** .4, .050 * aw ** .4), sk, .03), C((-.012, -.28, -.05), (-.022, -.31, -.085), .021, .018, sk, .015)]
    # leg: baggy trousers over a small boot
    G = [C((0, .00, 0), (.008, -.13, 0), .066 * tw ** .5, .074 * tw ** .5, tr, .03), T((.008, -.175, 0), .046 * tw ** .5, .015, dim(tr, .75), .01), C((.008, -.17, 0), (.008, -.225, 0), .038 * tw ** .8, .042 * tw ** .8, BOOT, .01), E((.008, -.235, -.035), (.050 * tw ** .7, .036, .085 * tw ** .3), BOOT, .02, cut=((0, -1, 0), .030))]
    R_ = list(M)
    if n == 'scamp':  # a floppy pointed cap
        H += [E((0, .245, .015), (.205, .115, .185), cl, .012, cut=((0, -1, 0), .02)), T((0, .245, .012), .186, .030, cd, .012, s=(1.08, .98)), C((0, .30, .02), (.03, .43, .06), .135, .075, cl, .06), C((.03, .43, .06), (.10, .50, .13), .075, .035, cl, .04), E((.12, .49, .165), .042, 0xfff0d8, .01)]
        R_ += [C((.012, -.30, -.02), (.012, -.33, -.25), .020, .030, WOOD, .01), E((.012, -.335, -.30), (.060, .056, .075), WOOD, .04)]
    if n == 'thief':  # hood and a mask, sack on the back
        H += [E((0, .20, .045), (.225, .175, .175), 0x4b3a78, .012, cut=((0, -.35, -1), .075)), C((0, .32, .07), (.03, .37, .21), .09, .03, 0x4b3a78, .05), T((0, .175, .0), .190, .026, 0x3a2b62, .01, R=(.05, 0, 0), s=(1.07, .97))]
        B += [E((0, .24, .23), (.165, .185, .145), 0xc89a62, .02), C((0, .38, .20), (.02, .47, .19), .055, .075, 0xc89a62, .03), T((0, .405, .20), .052, .018, 0x8a4a35, .008)]
    if n == 'slinger':  # an acorn cap
        H += [E((0, .235, .01), (.235, .150, .215), 0x9a5f3c, .012, cut=((0, -1, 0), .0)), T((0, .238, .01), .205, .030, 0x7a4630, .014, s=(1.08, 1.0)), C((0, .37, .01), (.03, .46, .02), .026, .018, 0x7a4630, .02)]
        R_ += [E((.012, -.33, -.085), (.066, .058, .062), 0xb9b0d0, .01)]; B += [E((.165, .04, .04), (.060, .070, .060), 0x9a5f3c, .015)]
    if n == 'bomber':  # a gourd for a hat
        H += [E((0, .40, .01), (.205, .150, .200), 0xf08a30, .012), E((0, .585, .015), (.125, .115, .125), 0xf6a040, .06), C((.0, .69, .015), (.035, .83, .01), .024, .016, 0x5a7a3a, .02), T((0, .285, .005), .168, .024, 0x8a3a35, .01)]
    if n == 'brute':
        H += [E((0, .225, .02), (.225, .165, .205), BONE, .012, cut=((0, -1, 0), .015)), T((0, .222, .018), .200, .024, 0xcaa87a, .012, s=(1.07, 1.0))]
        for s in (-1, 1): H += path([(s * .19, .28, .0), (s * .33, .30, -.03), (s * .40, .39, -.05), (s * .39, .50, -.06)], .055, .014, BONE); B += [E((s * .235, .25, 0), (.115, .085, .115), 0xcaa87a, .02, R=(0, 0, -s * .5))]
        R_ += [C((.012, -.30, .02), (.012, -.36, -.32), .030, .040, WOOD, .01), E((.012, -.375, -.42), (.105, .100, .150), WOOD, .05)] + [E((.012 + math.cos(a) * .10, -.375 + math.sin(a) * .095, -.44 + .05 * (i % 2)), .028, BONE, .012) for i, a in enumerate(np.arange(6) * math.tau / 6)]
    if n == 'shaman':  # a mushroom with a face
        H += [E((0, .255, .01), (.375, .235, .375), 0x8a4fb0, .015, cut=((0, -1, 0), .0)), E((0, .262, .01), (.335, .030, .335), 0xf0d8e8, .02)]
        B += [C((0, .05, 0), (0, -.12, 0), .150, .205, cl, .05), T((0, -.135, 0), .195, .022, cd, .01)]; R_ += [C((.012, -.62, -.05), (.012, .26, -.06), .020, .020, WOOD, .01)] + path([(.012, .24, -.06), (.075, .30, -.06), (.065, .38, -.06), (.0, .40, -.06)], .020, .012, WOOD)
    if n == 'ogre':  # moss for hair
        H += [E((0, .245, .035), (.200, .125, .185), 0x4aa06a, .02, cut=((0, -1, 0), .02))] + [E((math.cos(a) * .15, .275 + .03 * (i % 2), .04 + math.sin(a) * .13), .060, 0x5cb474, .025) for i, a in enumerate(np.arange(7) * math.tau / 7)] + [E((0, .36, .04), .075, 0x6cc47e, .03)]
        for s in (-1, 1): B += [E((s * .245, .255, .02), (.125, .095, .120), 0x4aa06a, .02)]
        R_ += [C((.012, -.30, .06), (.012, -.38, -.50), .034, .050, WOOD, .01), E((.012, -.40, -.66), (.115, .110, .210), WOOD, .06), T((.012, -.385, -.50), .070, .020, 0xb9b0d0, .008, R=(math.pi / 2 - .13, 0, 0))]
    W = lambda L: [dict(s, d=(lambda d: lambda p: d(p / np.array([tw ** .75, 1, tw ** .35])))(s['d']), lo=s['lo'] * np.where(s['lo'] < 0, tw, 1), hi=s['hi'] * tw) for s in L] if big else L
    parts(sculpt, n + '_head', H, .0125, 3000, .22, 1.1, sharp=160); parts(sculpt, n + '_body', W(B), .0125, 1500, .20, 1.1, sharp=160)
    parts(sculpt, n + '_arm', M, .009, 700, .12, 1.0, sharp=200); parts(sculpt, n + '_armR', R_, .010, 1000, .12, 1.0, sharp=200); parts(sculpt, n + '_leg', G, .009, 560, .12, 1.0, sharp=200)
for n, a in GOB.items():
    if want(n): goblin(n, *a)

json.dump(kit, open(KIT_F, 'w'), separators=(',', ':')); json.dump(sculpt, open(SCULPT_F, 'w'), separators=(',', ':')); print('SIZE', os.path.getsize(KIT_F), os.path.getsize(SCULPT_F))
