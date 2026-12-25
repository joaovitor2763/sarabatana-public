"""Models for the game, written to one JSON the loader understands.
blender -b -P models.py -- OUT.json [PREVIEW_DIR] [names...]
Blender space here: X right, Y forward, Z up. The game wants Y up and -Z forward, so (x, y, z) -> (x, z, -y)."""
import bpy, bmesh, sys, math, json, base64, random, os
import numpy as np
from mathutils import Vector, noise
from skimage.measure import marching_cubes
A = sys.argv[sys.argv.index('--') + 1:]
OUT, PREV, ONLY = A[0], (A[1] if len(A) > 1 and A[1] != '-' else ''), A[2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
out = json.load(open(OUT)) if os.path.exists(OUT) and ONLY else {}
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
lin = lambda h: tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (0, 2, 4))

def mesh_obj(name, v, f, smooth_=True):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(p) for p in v], [], [tuple(q) for q in f]); m.validate(); m.update()
    o = bpy.data.objects.new(name, m); sc.collection.objects.link(o)
    if smooth_: m.shade_smooth()
    return o
def apply(o, *mods):
    bpy.context.view_layer.objects.active = o
    for typ, kw in mods:
        md = o.modifiers.new('m', typ)
        for k, val in kw.items(): setattr(md, k, val)
        bpy.ops.object.modifier_apply(modifier=md.name)
    return o
def decimate(o, tris):
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris: apply(o, ('DECIMATE', dict(ratio=tris / n, use_collapse_triangulate=True)))
    apply(o, ('TRIANGULATE', {})); o.data.shade_smooth(); return o
def arrays(o):
    m = o.data; n = len(m.vertices); P = np.empty(n * 3, np.float32); N = np.empty(n * 3, np.float32)
    m.vertices.foreach_get('co', P); m.vertices.foreach_get('normal', N); I = np.array([list(p.vertices) for p in m.polygons], np.uint32)
    return P.reshape(-1, 3), N.reshape(-1, 3), I
def ao(P, N, I, dist=1.0, rays=48, power=1.0):
    from mathutils.bvhtree import BVHTree
    t = BVHTree.FromPolygons([tuple(p) for p in P], [tuple(map(int, f)) for f in I]); rnd = random.Random(3); d = []
    for _ in range(rays):
        z = rnd.random(); a = rnd.random() * math.tau; r = math.sqrt(1 - z * z); d.append((r * math.cos(a), r * math.sin(a), z))
    o = np.ones(len(P))
    for i in range(len(P)):
        n = Vector(N[i]).normalized(); q = n.to_track_quat('Z', 'Y'); p = Vector(P[i]) + n * dist * .012; s = 0
        for k in d:
            h = t.ray_cast(p, q @ Vector(k), dist)
            if h[0] is not None: s += 1 - h[3] / dist
        o[i] = 1 - s / rays
    return np.clip(o, 0, 1) ** power
def save(name, P, N, I, C, **extra):
    conv = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], -1)
    P, N = conv(P), conv(N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6)); s = float(np.abs(P).max())
    d = dict(s=round(s, 5), p=b64(np.round(P / s * 32767).astype(np.int16)), n=b64(np.round(N * 127).astype(np.int8)), c=b64(np.round(np.sqrt(np.clip(C, 0, 1)) * 255).astype(np.uint8)), i=b64(I.astype(np.uint16)))
    if 'comb' in extra: f = conv(extra['comb']); d['f'] = b64(np.round(np.clip(f, -1, 1) * 127).astype(np.int8)); d['l'] = b64(np.round(np.clip(extra['length'], 0, 2) * 127).astype(np.uint8))
    out[name] = d; print('MODEL', name, len(P), 'verts', len(I), 'tris')
def want(n): return not ONLY or n in ONLY

# ---------- soft shapes from blended ellipsoids ----------
def ell(p, c, r):
    q = p - np.array(c); r = np.array(r); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cap(p, a, b, ra, rb):
    a, b = np.array(a), np.array(b); d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def blob(name, fn, lo, hi, step, tris):
    ax = [np.arange(l, h, step) for l, h in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1); v, f, _, _ = marching_cubes(fn(g), 0, spacing=(step,) * 3)
    return decimate(mesh_obj(name, v + np.array(lo), f[:, ::-1]), tris)

# ---------- rock spires for the misty valley ----------
def spire(seed, H, R, tris, lean, twin):
    rnd = random.Random(seed); off = Vector((seed * 13.7, seed * 5.1, 0)); n, m = 144, 150; V = []
    knobs = [(rnd.random() * math.tau, rnd.uniform(.25, .8), rnd.uniform(.12, .3)) for _ in range(5)]
    for j in range(m):
        t = j / (m - 1); base = (1 - t) ** .55 * .72 + .34 * (1 - t) ** 3 + .10 * (1 - t ** 8)
        for i in range(n):
            a = i / n * math.tau; c, s = math.cos(a), math.sin(a); z = t * H; q = Vector((c * 1.7, s * 1.7, t * 1.1)) + off
            flute = noise.fractal(Vector((c * 3.4, s * 3.4, t * .9)) + off, 1, 2.1, 5); crack = abs(noise.noise(Vector((c * 5.5, s * 5.5, t * 1.6)) + off))
            r = R * base * (1 + .34 * noise.noise(q) + .24 * flute - .22 * max(0, .16 - crack) / .16)
            st = z / (H * .085) + noise.noise(q * 1.3) * 1.4; r *= 1 + .055 * (abs((st % 1) - .5) * 2) ** 2  # ledges
            for ka, kh, kr in knobs: r += R * kr * max(0, math.cos(a - ka)) ** 6 * float(smooth(.0, .06, kh - t)) * .55
            V.append((c * r + lean * z * t, s * r, z * (1 + .05 * noise.noise(q * 2.2)) + (noise.noise(Vector((c * 2, s * 2, 9)) + off) * H * .10 * t)))
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)]
    V.append((lean * H, 0, H * 1.01)); F += [((m - 1) * n + i, (m - 1) * n + (i + 1) % n, len(V) - 1) for i in range(n)]
    o = mesh_obj('spire', V, F)
    if twin:
        k = twin; V2 = [(x * k + R * .95, y * k + R * .25, z * k * .92) for x, y, z in V]; o2 = mesh_obj('s2', V2, F); bpy.context.view_layer.objects.active = o; o.select_set(True); o2.select_set(True); bpy.ops.object.join()
    decimate(o, tris); P, N, I = arrays(o); A_ = ao(P, N, I, R * 1.1, 40, 1.4); bpy.data.objects.remove(o); return P, N, I, A_
for k, a in enumerate(((3, 10, 2.6, 2600, .02, .62), (8, 10, 3.6, 2600, -.03, 0), (15, 10, 1.9, 2000, .05, .5), (23, 10, 4.6, 3000, 0, .7))):
    if want('spire'): P, N, I, o_ = spire(*a); save(f'spire{k}', P, N, I, np.repeat(o_[:, None], 3, 1))

# ---------- small things built from tubes and leaves ----------
class Kit:
    def __init__(s): s.v, s.f, s.c = [], [], []
    def tube(s, pts, r0, r1, col, seg=5, close=True):
        pts = [Vector(p) for p in pts]; b = len(s.v); up = None
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            if up is None: up = t.orthogonal().normalized()
            up = (up - t * up.dot(t)).normalized(); w = t.cross(up); r = r0 + (r1 - r0) * i / (len(pts) - 1)
            for k in range(seg): a = k / seg * math.tau; s.v.append(p + (up * math.cos(a) + w * math.sin(a)) * r); s.c.append(col)
        for i in range(len(pts) - 1):
            for k in range(seg): k2 = (k + 1) % seg; s.f.append((b + i * seg + k, b + i * seg + k2, b + (i + 1) * seg + k2, b + (i + 1) * seg + k))
    def raw(s, v, f, c): b = len(s.v); s.v += [Vector(p) for p in v]; s.c += (c if isinstance(c, list) else [c] * len(v)); s.f += [tuple(b + i for i in q) for q in f]
    def done(s, name, dist, power=1.3, rays=40):
        o = mesh_obj(name, s.v, s.f); apply(o, ('TRIANGULATE', {})); o.data.shade_smooth(); P, N, I = arrays(o); k = ao(P, N, I, dist, rays, power); C = np.array(s.c)[:len(P)] * k[:, None]; save(name, P, N, I, C); bpy.data.objects.remove(o)
jit = lambda r, c, k=.25: tuple(x * r.uniform(1 - k, 1 + k) for x in c)
if want('leafwing'):  # Paina's glider: a folded embauba leaf, ribs meeting at the middle
    K = Kit(); r = random.Random(2); g1, g2, rib = lin('7d9a34'), lin('b7bd5a'), lin('d8c98a'); LB = 9
    for k in range(LB):
        a = (k - (LB - 1) / 2) * .40 + math.pi / 2; side = abs(k - (LB - 1) / 2) / ((LB - 1) / 2); L = 1.05 + .62 * side ** 1.3; d = Vector((-math.cos(a), math.sin(a), 0)); s_ = Vector((-d.y, d.x, 0)); V, C, F = [], [], []; m = 9
        for j in range(m):
            t = j / (m - 1); w = .30 * math.sin(math.pi * min(1, t * .86 + .10)) ** .8 * (1.02 if t < .98 else .1); z = .16 * math.sin(t * math.pi * .55) - .42 * t * t * (.35 + side * .3)
            for q in (-1, -.5, 0, .5, 1): p = d * L * t + s_ * w * q; V.append((p.x, p.y, z - abs(q) * .055 * (1 - t * .3))); e = 1 - .25 * abs(q); C.append(tuple((g1[i] * (1 - t * .5) + g2[i] * t * .5) * e for i in range(3)))
        for j in range(m - 1):
            for q in range(4): b = j * 5 + q; F.append((b, b + 1, b + 6, b + 5))
        K.raw(V, F, C); K.tube([Vector(V[j * 5 + 2]) - Vector((0, 0, .012)) for j in range(m)], .018, .004, rib, 5)
    K.done('leafwing', .25, .6)
if want('brom'):  # bromeliad: gold rosette with a magenta heart
    K = Kit(); r = random.Random(4); y0, y1, gr = lin('f0d23c'), lin('c8a020'), lin('4c7a26'); mg = lin('d6408f')
    for k in range(26):
        lay = k / 26; a = k * 2.39996; L = .62 - .34 * lay; up = .35 + 1.15 * lay; d = Vector((math.cos(a), math.sin(a), 0)); s_ = Vector((-d.y, d.x, 0)); V, C, F = [], [], []; m = 6
        for j in range(m):
            t = j / (m - 1); w = .055 * (1 - t ** 2.2) + .003; p = d * L * (t * math.cos(up * .6) + .02) + Vector((0, 0, L * (math.sin(up) * t * 1.25 - .62 * t * t * (1.15 - lay)))); col = [gr[i] * (1 - min(1, t * 2.2 + lay)) + (y0[i] if t > .5 else y1[i]) * min(1, t * 2.2 + lay) for i in range(3)]
            for q in (-1, 0, 1): V.append(p + s_ * w * q + Vector((0, 0, .022 * abs(q) * (1 - t)))); C.append(tuple(c * (.8 if q == 0 else 1) for c in col))
        for j in range(m - 1):
            for q in range(2): b = j * 3 + q; F.append((b, b + 1, b + 4, b + 3))
        K.raw(V, F, C)
    for k in range(9): a = k * 2.39996; q = .012 + k * .006; K.tube([(math.cos(a) * q, math.sin(a) * q, .10), (math.cos(a) * q * 2.4, math.sin(a) * q * 2.4, .27 - k * .010)], .022, .003, jit(r, mg, .2), 4)
    K.done('brom', .3, 1.0)

json.dump(out, open(OUT, 'w'), separators=(',', ':')); print('SIZE', os.path.getsize(OUT))
