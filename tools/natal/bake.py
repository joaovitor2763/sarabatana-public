"""From a sculpted model to a piece of scenery: light shapes with one painted picture.

    python3 tools/natal/bake.py NAME built.json [near mid far tex]

built.json holds the meshes of tools/natal/3d/NAME (one body for each colour, Z up, front to -Y). It writes a/prop_NAME.json, .jpg and _low.jpg, as tools/blender/props.py does:
one unit high, standing on y = 0 round the origin of the model, looking along -z. What the light shapes lose (folds, twist of a rope, lumps of snow) is painted into the picture.
"""
import base64, json, os, sys
import numpy as np, xatlas, fast_simplification as fs
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)


def load(path):
    d, out = json.load(open(path)), []; b = lambda s, t: np.frombuffer(base64.b64decode(s), t)
    for o in d['bodies']:
        s = d['shapes'][o['shape']]; p, i = b(s['positions'], '<f4').reshape(-1, 3), b(s['indices'], '<u4').reshape(-1, 3)
        _, first, back = np.unique(np.round(p, 4), axis=0, return_index=True, return_inverse=True); back = back.ravel(); i = back[i]; i = i[(i[:, 0] != i[:, 1]) & (i[:, 1] != i[:, 2]) & (i[:, 0] != i[:, 2])]
        p = p[first].astype(float) * [-1, 1, 1]; p = p[:, [0, 2, 1]]; out.append(dict(name=o['id'].split('#')[-1], p=p, i=i, c=np.array([int(o['color'][k:k + 2], 16) for k in (1, 3, 5)]) / 255.))
    low = min(o['p'][:, 1].min() for o in out); high = max(o['p'][:, 1].max() for o in out)
    d0 = min(o['p'][:, 1].min() for o in out); e = os.path.join(os.path.dirname(path), 'flat.json'); more = json.load(open(e)) if os.path.exists(e) else dict(k=1, flat=[], dim=None)
    for o in out:  # stones that lie apart are not all of one colour
        g = connected_components(coo_matrix((np.ones(len(o['i']) * 2), (np.r_[o['i'][:, 0], o['i'][:, 1]], np.r_[o['i'][:, 1], o['i'][:, 2]])), shape=(len(o['p']),) * 2), directed=False)[1]; o['n_'] = int(g.max()) + 1; r = np.random.default_rng(5); o['tint'] = 1 + ((r.random((g.max() + 1, 1)) - .5) * .26 + (r.random((g.max() + 1, 3)) - .5) * .06)[g] * (o['name'] in ('stone', 'pillar'))
    for q in more['flat']: out.append(crystal(q, more['k']))
    low = min(low, d0)
    for o in out:
        o['dim'] = np.ones(len(o['p'])); m = more['dim']
        if m: p = o['p'] / more['k']; o['dim'] = 1 - (1 - m['low']) * np.clip((p[:, 2] - m['a']) / (m['b'] - m['a']), 0, 1) ** .8 * (np.hypot(p[:, 0] / m['x'], p[:, 1] / m['y']) < 1.12)
        for a in ('n',): o.setdefault(a, None)
    marks = [o for o in out if o['name'].startswith('paint')]; cages = [o for o in out if o['name'].startswith('cage')]; out = [o for o in out if not o['name'].startswith(('paint', 'cage'))]
    print('height', round((high - low) / more['k'], 3))
    global MARKS, MM; MARKS, MM = marks, (high - low, low)
    for o in cages: q = (o['p'] - [0, low, 0]) / (high - low); [x.__setitem__('cage', (q, o['i'], normals(q, o['i']))) for x in out if x['name'] == o['name'][5:]]; [x.__setitem__('behind', 1) for x in out if x['name'] in ('glow', 'weave')]  # a smooth shape that takes the place of a finely cut one: the cuts, and what shines through them, are painted on it
    for o in marks: o['p'] = (o['p'] - [0, low, 0]) / (high - low); o['n'] = normals(o['p'], o['i']); o['tree'] = cKDTree(o['p'])
    for o in out:
        if 'low' in o: o['low'] = ((o['low'][0] - [0, low, 0]) / (high - low),) + o['low'][1:]
        o['p'] = (o['p'] - [0, low, 0]) / (high - low); o['n'] = normals(o['p'], o['i']) if o['n'] is None else o['n']
    return out


def crystal(q, k, m=10):
    """a six sided piece of ice with flat planes, cut fine so that light and shade can be read off it"""
    n, h, r = q['n'], q['h'], q['r']; ring = lambda y, r: np.array([[np.cos((i + .5) / n * 2 * np.pi) * r, y, np.sin((i + .5) / n * 2 * np.pi) * r] for i in range(n)]); a, b, top = ring(0, r * q['small']), ring(h * (1 - q['tip']), r), np.array([0, h, 0.]); P, N, F, at, low = [], [], [], 0, []
    for i in range(n):
        j = (i + 1) % n
        for A, B, C, D in ((a[i], a[j], b[j], b[i]), (b[i], b[j], top + (b[j] - b[j] * [0, 1, 0]) * .02, top + (b[i] - b[i] * [0, 1, 0]) * .02)):
            v = np.cross(B - A, D - A); v = -v / np.linalg.norm(v); v = v if v @ ((A + B) / 2 * [1, 0, 1]) > 0 else -v; u, w = np.meshgrid(np.linspace(0, 1, m), np.linspace(0, 1, m)); u, w = u.ravel()[:, None], w.ravel()[:, None]; g = (A * (1 - u) + B * u) * (1 - w) + (D * (1 - u) + C * u) * w; x = np.arange((m - 1) * m).reshape(m - 1, m)[:, :-1].ravel()
            for G, S, M in ((g, F, m), (np.array([A, B, D, C]), low, 2)):
                y = np.array([0]) if M == 2 else x; t = np.vstack([np.stack([y, y + M, y + 1], 1), np.stack([y + 1, y + M, y + M + 1], 1)]); z = np.cross(G[t[0, 1]] - G[t[0, 0]], G[t[0, 2]] - G[t[0, 0]]); S.append((G, t if z @ v > 0 else t[:, ::-1], np.repeat(v[None], len(G), 0)))
    def join(S): c = np.cumsum([0] + [len(s[0]) for s in S]); return np.vstack([s[0] for s in S]), np.vstack([s[1] + c[i] for i, s in enumerate(S)]), np.vstack([s[2] for s in S])
    l, t = np.radians(q['lean']), np.radians(q['to']); down = np.diag([1, -1, -1.]) if q['down'] else np.eye(3); c, s = np.cos(l), np.sin(l); Z = np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]); Y = np.array([[np.cos(t), 0, np.sin(t)], [0, 1, 0], [-np.sin(t), 0, np.cos(t)]]); M = np.diag([-1, 1, 1.]) @ Y @ Z @ down; out = {}
    (p, i, v), (lp, li, ln) = join(F), join(low); put = lambda p: (p @ M.T + np.array(q['at']) * [-1, 1, 1]) * k; flip = lambda i: i[:, ::-1] if np.linalg.det(M) < 0 else i
    return dict(name='crystal', p=put(p), i=flip(i), n=v @ M.T, c=np.array([int(q['colour'][z:z + 2], 16) for z in (1, 3, 5)]) / 255., tint=np.ones((len(p), 3)), low=(put(lp), flip(li), ln @ M.T))


def normals(p, i):
    f = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); n = np.zeros_like(p); [np.add.at(n, i[:, k], f) for k in range(3)]; return unit(n)


class Rays:
    def __init__(s, bodies): s.scene = rs.EmbreeScene(); s.m = [TriangleMesh(s.scene, o['p'].astype(np.float32), o['i'].astype(np.int32)) for o in bodies]
    def far(s, a, d): return s.scene.run(a.astype(np.float32), d.astype(np.float32), query='DISTANCE')


def shade(o, rays, n=96, reach=.35):
    """how open each point is to the sky and to its surroundings"""
    g = np.random.default_rng(3); k = np.arange(n) + .5; f = np.arccos(1 - 2 * k / n); a = np.pi * (1 + 5 ** .5) * k; S = np.stack([np.cos(a) * np.sin(f), np.cos(f), np.sin(a) * np.sin(f)], 1)
    p, m = o['p'], o['n']; near = np.zeros(len(p)); wide = np.zeros(len(p)); w = np.zeros(len(p)); q = np.zeros(len(p))
    for d in S:
        c = m @ d; on = np.where(c > .05)[0]; h = rays.far(p[on] + m[on] * .0025, np.repeat(d[None], len(on), 0)); h = np.where(h < 0, 9, h); up = c[on] * (.55 + .45 * d[1]) + .02
        near[on] += np.minimum(h / .045, 1) * c[on]; q[on] += c[on]; wide[on] += np.minimum(h / reach, 1) * up; w[on] += up
    return near / np.maximum(q, 1e-6), wide / np.maximum(w, 1e-6)


def noise(p, f, seed=0):
    p = np.asarray(p) * f + seed * 17.31; i = np.floor(p).astype(np.int64); t = p - i; t = t * t * (3 - 2 * t); out = 0
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1):
                h = (i[:, 0] + x) * 73856093 ^ (i[:, 1] + y) * 19349663 ^ (i[:, 2] + z) * 83492791; h = (h ^ (h >> 13)) * 1274126177 & 0x7fffffff
                out = out + (h % 65521) / 65521 * np.abs(1 - x - t[:, 0]) * np.abs(1 - y - t[:, 1]) * np.abs(1 - z - t[:, 2])
    return out - .5


def paint(name, c, p, n, near, wide, bend, f=None):
    """the colour of points p with normals n: felt, wood, snow, rope, stone, light"""
    f = f or {}; k = next((q for q in ('snow', 'glow', 'flame', 'lamp', 'ice', 'crystal', 'stone', 'pillar', 'vine', 'trunk', 'wood', 'weave', 'gourd', 'plank', 'rope', 'moss', 'leaves', 'rock', 'dark', 'gold') if name.startswith(q)), 'felt'); lum = np.ones(len(p)); c = np.repeat(c[None], len(p), 0) if c.ndim == 1 else c
    fibre = .6 * noise(p, 260, 1) + .5 * noise(p, 520, 2) + .3 * noise(p * [1, 3, 1], 180, 3); soft = noise(p, 9, 4) + .5 * noise(p, 22, 5); crease = np.clip(near, 0, 1)
    if k in ('stone', 'pillar'): k = 'rock'
    if k == 'vine': k = 'trunk'
    if k in ('flame', 'lamp'): h = np.clip((p[:, 1] - p[:, 1].min()) / max(1e-6, np.ptp(p[:, 1])), 0, 1)[:, None]; return np.clip(c * (1 - .12 * noise(p, 40)[:, None]) + [0, .04, 0], 0, 1)
    if k in ('ice', 'crystal'):
        v = noise(p + noise(p, 9)[:, None] * .05, 26, 3); e = np.clip(1 - np.abs(v) * 14, 0, 1) * .16; g = .5 + .5 * n[:, 1]; return np.clip(c * (.74 + .34 * g + .10 * soft)[:, None] * (.55 + .45 * wide ** .7)[:, None] + (e + .10 * g ** 3 + .10 * np.clip(bend, 0, 1))[:, None] * [.8, .95, 1.], 0, 1)
    if k == 'glow': t = np.clip(1.35 - 1.5 * near, 0, 1)[:, None]; return np.clip((c * (1 - t) + np.array([1., .62, .20]) * t) * (1 + .10 * soft[:, None]), 0, 1)
    if k in ('trunk', 'wood', 'plank', 'weave', 'gourd'):
        q = p * [1, .10, 1] if k in ('trunk', 'wood') else p; g = noise(q + noise(p, 6, 7)[:, None] * .03, 75, 8) + .6 * noise(q, 170, 9); lum += .30 * g + .10 * soft + .06 * fibre; c = c * (1 + np.stack([.05 * soft, 0 * soft, -.08 * soft], 1))
    elif k == 'snow': lum += .030 * fibre + .02 * soft; t = np.clip(1.25 - 1.25 * wide * (.55 + .45 * near), 0, 1)[:, None]; c = c * (1 - t) + c * np.array([.66, .74, .96]) * t
    elif k == 'moss': lum += .30 * noise(p, 130, 11) + .20 * fibre + .10 * soft + 1.0 * bend; c = c * (1 + np.stack([.10 * soft, 0 * soft, 0 * soft], 1))
    elif k == 'rock': lum += .16 * noise(p, 34, 12) + .10 * noise(p, 90, 13) + .07 * fibre + .10 * soft; c = c * (1 + np.stack([.05 * soft, 0 * soft, -.05 * soft], 1))
    elif k == 'leaves': lum += .10 * fibre + .14 * soft + .10 * n[:, 1]; c = c * (1 + np.stack([.14 * soft, .02 * soft, -.05 * soft], 1))
    else: lum += .13 * fibre + .06 * soft
    lum += np.clip(bend, -.16, .16) * (.5 if k == 'snow' else 1.3); lum *= .42 + .58 * crease ** .9 if k != 'snow' else .84 + .16 * crease; lum *= (.60 + .40 * wide ** .8) if k != 'snow' else 1
    t = (1 - crease)[:, None] * (k != 'snow'); c = c * (1 - t * np.array([.02, .16, .20]))  # a crease is warmer than what lies in the light
    return np.clip(c * lum[:, None] * f.get('bright', 1.16 if k != 'snow' else 1.0), 0, 1)


DRAWN, MARKS, MM = None, [], (1, 0)


def drawn(c, p, n):
    """what the drawing knows and the model does not: grain, felt, soft light, taken from it where the two agree. DRAWN: picture, x of the middle, y of the ground, pixels for one mm"""
    pic, x0, y0, k = DRAWN; q = p * MM[0]; X, Y = x0 - q[:, 0] * k, y0 - (q[:, 1] + 0) * k; at = lambda a: np.stack([nd.map_coordinates(a[:, :, i], [Y, X], order=1, mode='nearest') for i in range(a.shape[2])], 1)
    open_ = RAYS.far(p + n * .003, np.repeat(np.array([[0, 0, -1.]]), len(p), 0)) < 0; w = np.clip((-n[:, 2] - .22) / .35, 0, 1) * open_; rgb, a = pic[:, :, :3], pic[:, :, 3:]; soft = lambda z: np.dstack([nd.gaussian_filter(rgb[:, :, i] * a[:, :, 0], z) / np.maximum(nd.gaussian_filter(a[:, :, 0], z), .02) for i in range(3)])
    d, s, b = at(rgb), at(soft(3)), at(soft(16)); w = w * np.clip(at(nd.minimum_filter(a, (5, 5, 1)))[:, 0] * 20 - 19, 0, 1); hue = lambda v: v / np.maximum(v.sum(1, keepdims=True), .05); same = np.clip(1.9 - np.abs(hue(s) - hue(c)).sum(1) / .11, 0, 1); w = (w * same)[:, None]
    fine = np.clip(d / np.maximum(b, .05), .62, 1.45); l = c * fine; return np.clip(c * (1 - w) + (l * .55 + (d * 1.06) * .45) * w, 0, 1)


def pack(p, n, uv, tri):
    s = float(np.abs(p).max()); b = lambda a: base64.b64encode(a.tobytes()).decode(); assert len(p) < 65536
    return dict(s=round(s, 5), p=b(np.round(p / s * 32767).astype('<i2')), n=b(np.round(np.clip(n, -1, 1) * 127).astype('i1')), uv=b(np.round(np.clip(uv, 0, 1) * 65535).astype('<u2')), i=b(tri.astype('<u2')))


clean = lambda i: i[(i[:, 0] != i[:, 1]) & (i[:, 1] != i[:, 2]) & (i[:, 0] != i[:, 2])]


def thin(p, i, want, agg):
    p, i = fs.simplify(p.astype(np.float32), i.astype(np.int32), target_count=want, agg=agg); i = clean(i); u, j = np.unique(i, return_inverse=True); return p[u].astype(float), j.reshape(-1, 3)


def light(bodies, rays, count, area):
    """fewer triangles, none of them out of sight; each keeps the number of its body"""
    keep = []
    for k, o in enumerate(bodies):
        i = o['i']
        if 'behind' in o: keep.append(i[:0]); continue
        if 'cage' in o: keep.append(o['cage'][1]); continue
        seen = (o['wide'][i].max(1) > .012); keep.append(i[seen])
    size = np.array([1e-9 if 'low' in o or not len(i) else area(dict(p=o['cage'][0]) if 'cage' in o else o, i) for o, i in zip(bodies, keep)]); size = size ** .62; full = np.array([len(i) for i in keep]); share = size / size.sum(); share = np.minimum(share, full / count); share = share / share.sum(); P, N, F, B, at = [], [], [], [], 0
    for k, (o, i) in enumerate(zip(bodies, keep)):
        if 'low' in o: q, i, n = o['low']; P.append(q); N.append(n); F.append(i + at); B.append(np.full(len(i), k)); at += len(q); continue
        if not len(i): continue
        if 'cage' in o: o = dict(p=o['cage'][0], n=o['cage'][2], tree=cKDTree(o['cage'][0]))
        want = max(int(count * share[k]), 12, o.get('n_', 0) * (44 if count > 9000 else 14 if count > 3000 else 0)); u, j = np.unique(i, return_inverse=True); p, i = o['p'][u], j.reshape(-1, 3)
        for g in (3, 6, 8, 10):
            if len(i) > want * 1.15: p, i = thin(p, i, want, g)
        if len(i) > want * 1.15:  # what will not fold any further is gathered into cells
            for c in np.geomspace(.004, .06, 14):
                a, b = np.unique(np.floor(p / c), axis=0, return_inverse=True); b = b.ravel(); q = np.stack([np.bincount(b, p[:, x]) for x in range(3)], 1) / np.bincount(b)[:, None]; j = np.unique(np.sort(b[i], 1), axis=0, return_index=True)[1]; j = b[i[j]]; j = clean(j)
                if len(j) <= want * 1.1: break
            p, i = q, j
        if not len(i): continue
        n = o['n'][o['tree'].query(p)[1]]; P.append(p); N.append(n); F.append(i + at); B.append(np.full(len(i), k)); at += len(p)
    return np.vstack(P), np.vstack(N), np.vstack(F), np.concatenate(B)


def spot(o, s, at, X, Y, im, on, flat, force):
    """paint the spots s of the picture after the body o, at these places"""
    d, j = o['tree'].query(at, 4, workers=-1); g = 1 / (d + 1e-4) ** 2; g /= g.sum(1)[:, None]; mix = lambda v: (v[j] * (g[:, :, None] if v.ndim > 1 else g)).sum(1); hn = unit(mix(o['n'])); bend = ((hn - flat) * [.0, .55, -.25]).sum(1); col = np.repeat(o['c'][None], len(at), 0)
    for z in MARKS:
        dd, jj = z['tree'].query(at, 5, workers=-1); inside = ((at[:, None] - z['p'][jj]) * z['n'][jj]).sum(2).mean(1); dd = dd[:, 0]; col = col + (z['c'] - col) * (np.clip(.5 - inside / .0016, 0, 1) * (dd < .05) * (o['name'] in ('trunk', 'bow', 'wood', 'mush')))[:, None]
    im[Y[s], X[s]] = np.clip(paint(o['name'], col, at, hn, mix(o['near']), mix(o['wide']), bend * force) * mix(o['tint']) * mix(o['dim'])[:, None], 0, 1); on[Y[s], X[s]] = True


def picture(bodies, p, n, tri, own, w, h, pad):
    """unfold, then paint each spot of the picture after the detailed model"""
    co, po = xatlas.ChartOptions(), xatlas.PackOptions(); co.max_iterations = 2; co.normal_deviation_weight = 1.4; po.padding = pad; po.resolution = 0
    area = np.linalg.norm(np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]]), axis=1).sum() / 2; d = np.sqrt(w * h * .68 / area)
    for _ in range(12):
        a = xatlas.Atlas(); a.add_mesh(p.astype(np.float32), tri.astype(np.uint32), n.astype(np.float32)); po.texels_per_unit = d; a.generate(co, po); k = max(a.width / w, a.height / h)
        if k <= 1: break
        d *= min(.985, 1 / k)
    print('   picture', a.width, a.height, 'of', w, h, 'filled', round(float(a.utilization), 2)); back, f, uv = a[0]; uv = uv * [a.width / w, a.height / h]; p, n = p[back], n[back]
    im = np.zeros((h, w, 3), np.float32); on = np.zeros((h, w), bool); X, Y, T, U = [], [], [], []
    q = uv[f] * [w, h] - .5
    for t in range(len(f)):
        A, B, C = q[t]; x0, y0 = np.maximum(np.floor(q[t].min(0)).astype(int), 0); x1, y1 = np.minimum(np.ceil(q[t].max(0)).astype(int), [w - 1, h - 1]); D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])
        if abs(D) < 1e-9: continue
        y, x = np.mgrid[y0:y1 + 1, x0:x1 + 1]; x = x.ravel(); y = y.ravel(); b = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / D; c = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / D; k = (b > -.02) & (c > -.02) & (b + c < 1.02); X.append(x[k]); Y.append(y[k]); T.append(np.full(k.sum(), t)); U.append(np.stack([1 - b[k] - c[k], b[k], c[k]], 1))
    X, Y, T, U = map(np.concatenate, (X, Y, T, U)); e = p[f[T]]; m = (e * U[:, :, None]).sum(1); mn = unit((n[f[T]] * U[:, :, None]).sum(1)); own = own[T]
    for k, o in enumerate(bodies):
        s = np.where(own == k)[0]
        if not len(s): continue
        if 'cage' in o:
            h = RAYS.scene.run((m[s] + mn[s] * .012).astype(np.float32), (-mn[s]).astype(np.float32), query='INTERSECT', output=1); hit = m[s] + mn[s] * .012 - mn[s] * np.clip(h['tfar'], 0, .06)[:, None]
            for z, q in enumerate(bodies):
                t = np.where(h['geomID'] == z)[0]
                if len(t): spot(q, s[t], hit[t], X, Y, im, on, mn[s[t]], 1.7)
            continue
        spot(o, s, m[s], X, Y, im, on, mn[s], .8)
    if DRAWN is not None: im[Y, X] = drawn(im[Y, X], m, mn)
    y, x = nd.distance_transform_edt(~on, return_distances=False, return_indices=True); return p, n, uv, f, im[y, x]


if __name__ == '__main__':
    name, src = sys.argv[1:3]; near, mid, far, tex = (list(map(int, sys.argv[3:7])) + [16000, 4600, 1400, 1280][len(sys.argv[:7]) - 3:]); bodies = load(src); rays = RAYS = Rays(bodies)
    if len(sys.argv) > 7: DRAWN = [np.asarray(Image.open(sys.argv[7]).convert('RGBA')).astype(np.float32) / 255, *map(float, sys.argv[8:11])]
    for o in bodies: o['near'], o['wide'] = shade(o, rays); o['tree'] = cKDTree(o['p'])
    tri = lambda o, i: np.linalg.norm(np.cross(o['p'][i[:, 1]] - o['p'][i[:, 0]], o['p'][i[:, 2]] - o['p'][i[:, 0]]), axis=1).sum() * (.6 + .4 * min(3, len(i) / 9000)) ; out = {}; im = np.zeros((tex, tex * 3 // 2, 3), np.float32)
    for lod, count, w, pad in (('near', near, tex, 3), ('mid', mid, tex // 2, 2), ('far', far, 512, 2)):  # the near shape has the left of the picture, the middle one the upper right
        p, n, uv, f, pic = picture(bodies, *light(bodies, rays, count, tri), w, w, pad)
        if lod == 'near': im[:, :tex] = pic; uv = uv * [2 / 3, 1]
        elif lod == 'mid': im[:w, tex:] = pic; uv = uv * [1 / 3, .5] + [2 / 3, 0]
        else: Image.fromarray((pic * 255).astype(np.uint8)).save(os.path.join(ROOT, f'a/prop_{name}_low.jpg'), quality=86)
        out[lod] = pack(p, n, uv, f); print(name, lod, len(p), 'vertices', len(f), 'triangles')
    json.dump(out, open(os.path.join(ROOT, f'a/prop_{name}.json'), 'w'), separators=(',', ':')); Image.fromarray((im * 255).astype(np.uint8)).save(os.path.join(ROOT, f'a/prop_{name}.jpg'), quality=88)
