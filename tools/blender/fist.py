"""Close the right hand round what it holds: the open hand of the model is taken off at the wrist and a fist is built in its place.

  python3 tools/blender/fist.py             every figure below
  python3 tools/blender/fist.py krampus     only these

Runs last, on a/fig_<name>.json and its picture, and does nothing to a figure that has its fist already.
The fist turns on a round heel inside the sleeve, so the wrist can roll without wringing the skin. Its colours are the hand's own, kept as a small ramp in an empty corner of the picture.
"""
import base64, io, json, os, sys
import bpy, numpy as np
from PIL import Image, ImageDraw, JpegImagePlugin
from scipy import ndimage
from skimage.measure import marching_cubes

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
# handle radius, finger radius, heel radius, where the old hand is cut (from the wrist, along the hand), claws
FISTS = {'krampus': (.033, .0215, .047, .030, 1), 'breu': (.019, .0135, .027, .022, 0)}
for k, v in {'ogre': (.047, .021, .052, .040, 0), 'brute': (.043, .022, .052, .040, 0), 'shaman': (.024, .0145, .026, .030, 0), 'scamp': (.025, .0145, .024, .028, 0)}.items(): FISTS[k] = FISTS[k + '_natal'] = v
rad = np.radians


def chain(q, P, r):
    """distance to a string of balls of radius r[i] at P[i], joined up"""
    d = np.full(len(q), 9.)
    for a, b, ra, rb in zip(P, P[1:], r, r[1:]): ab = b - a; t = np.clip((q - a) @ ab / (ab @ ab), 0, 1); d = np.minimum(d, np.linalg.norm(q - a - t[:, None] * ab, axis=1) - ra - (rb - ra) * t)
    return d


def blend(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)


def shape(rh, tf, heel, H):
    """the fist round a handle that runs along z through 0; x is where the knuckles are, y the side of the palm. H is the wrist"""
    R = rh + tf * .86; on = lambda th, w, r=R: np.array([r * np.sin(rad(th)), -r * np.cos(rad(th)), w]); W = [(1.5 - i) * 1.84 * tf for i in range(4)]; end = [212, 222, 218, 204]
    fingers = [([on(t, w) for t in np.linspace(26, e, 14)], np.interp(np.linspace(0, 1, 14), [0, .3, .36, .62, .68, 1], [1.10, .98, 1.04, .95, .99, .86]) * tf * (1 if i < 3 else .9)) for i, (w, e) in enumerate(zip(W, end))]
    back = [([on(44, w), on(4, w * .97, R + tf * .15), H + [heel * .35, 0, w * .42]], np.array([1.12, 1.12, 1.15]) * tf) for w in W]
    tw = W[0]; thumb = ([H + [heel * .5, tf * .2, tw * .55], on(-62, tw + tf * .7, R + tf * .5), on(-100, tw + tf * 1.45, R + tf * .5), on(-135, tw + tf * 1.75, R + tf * .45), on(-165, tw + tf * 1.75, R + tf * .35), on(-192, tw + tf * 1.7, R + tf * .25)], np.array([1.45, 1.40, 1.16, 1.08, 1.06, .90]) * tf)

    def f(q):
        d = chain(q, [H - [heel * .7, 0, 0], H], [heel * .8, heel])
        for P, r in back: d = blend(d, chain(q, P, r), tf * .7)
        F = np.full(len(q), 9.)
        for P, r in fingers: F = blend(F, chain(q, P, r), tf * .16)
        d = blend(d, F, tf * .28); d = blend(d, chain(q, *thumb), tf * .55); hole = rh * .95 - np.hypot(q[:, 0], q[:, 1]); return np.where(np.abs(q[:, 2]) < tf * 6, np.maximum(d, hole), d)
    claws = []
    for P, r in fingers + [thumb]: a, b = P[-2], P[-1]; t = (b - a) / np.linalg.norm(b - a); o = np.array([b[0], b[1], 0]); o /= np.linalg.norm(o); claws.append((b + o * r[-1] * .62 + t * r[-1] * .35, t, o, r[-1]))
    return f, claws


def surface(f, lo, hi, step):
    n = np.ceil((hi - lo) / step).astype(int) + 1; g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * step for i in range(3)], indexing='ij'), -1); v, t, _, _ = marching_cubes(f(g.reshape(-1, 3)).reshape(n), 0, spacing=(step,) * 3, gradient_direction='ascent'); return v + lo, t[:, ::-1]


def thin(v, t, faces):
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('f'); me.from_pydata(v.tolist(), [], t.tolist()); o = bpy.data.objects.new('f', me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, faces / len(t)); bpy.ops.object.modifier_apply(modifier='d'); me = o.data; me.calc_loop_triangles()
    p = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', p); k = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', k); return p.reshape(-1, 3).astype(float), k.reshape(-1, 3)


def tufts(mid, axis, side, up, rows):
    """locks of fur round a wrist, laid like tiles: each a pointed leaf with a ridge. Rows of (how many, where the root is, where the tip is, radius at root and tip, width)"""
    P, N, T, K = [], [], [], []; s = np.array([0, .25, .55, .82, 1]); wide = np.array([.55, .95, 1, .62, .04]); base = 0
    for i, (count, a, b, ra, rb, w) in enumerate(rows):
        for k in range(count):
            z = 2 * np.pi * (k + .5 * (i % 2)) / count; o = np.cos(z) * side + np.sin(z) * up; e = -np.sin(z) * side + np.cos(z) * up; L = 1 + .16 * np.sin(k * 2.4 + i); line = mid + np.outer(a + (b - a) * s * L, axis) + np.outer(ra + (rb - ra) * s + .010 * np.sin(np.pi * s), o)
            for u, v in ((-.5, -.10), (0, .34), (.5, -.10), (0, -.45)): P.append(line + np.outer(wide * w * u, e) + np.outer(wide * w * v, o)); q = u * 1.7 * e + (1 if v > -.2 else -1) * o * .75; N.append(np.tile(q / np.linalg.norm(q), (5, 1))); K.append(np.clip(.25 + .65 * s + (.12 if u == 0 else -.18), 0, 1))
            for c in range(4):
                for j in range(4): x, y = base + c * 5 + j, base + (c + 1) % 4 * 5 + j; T += [[x, y, x + 1], [y, y + 1, x + 1]]
            base += 20
    return np.vstack(P), np.vstack(N), np.array(T), np.concatenate(K)


def slope(f, p, e): return (lambda g: g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9))(np.stack([f(p + d) - f(p - d) for d in np.eye(3) * e], 1))


def fist(name):
    path = os.path.join(ROOT, 'a', f'fig_{name}'); m = json.load(open(path + '.json')); rh, tf, heel, cut, claw = FISTS[name]
    if 'fist' in m: return print(name, 'has its fist')
    get = lambda s, t, k: np.frombuffer(base64.b64decode(s), t).reshape(-1, k); put = lambda a: base64.b64encode(a.tobytes()).decode(); ids = [b[0] for b in m['bones']]; h, fore = ids.index('handR'), ids.index('foreR'); B = np.array(m['bones'][h][2:8], float); H, d = B[:3], B[3:] - B[:3]; d /= np.linalg.norm(d)
    p, n, uv, j, w = get(m['p'], '<i2', 3) / 32767 * m['s'], get(m['n'], 'i1', 3), get(m['uv'], '<u2', 2), get(m['j'], 'u1', 4).copy(), get(m['w'], 'u1', 4).copy(); wide = m['wide']; I = get(m['i'], '<u4' if wide else '<u2', 3).astype(int); L = get(m['low']['i'], '<u2', 3).astype(int)
    a = np.array([0, 0, -1.]) - d * -d[2]; a /= np.linalg.norm(a); side = np.cross(a, d); C = d * (rh * .75 + tf * 2.6) + side * rh * .75; M = np.stack([d, side, a], 1)  # columns: knuckles, palm, thumb
    W = (w * (j == h)).sum(1) / 255; t = (p - H) @ d; gone = (W > .5) & (t > cut); off = lambda T: T[~gone[T].all(1)]; hand = I[gone[I].all(1)]
    im = Image.open(path + '.jpg'); kept = {'qtables': im.quantization, 'subsampling': JpegImagePlugin.get_sampling(im)}; im = im.convert('RGB'); S = im.size[0]; px = np.asarray(im).astype(float); at = lambda k: (uv[k] / 65535 * (S - 1)).astype(int); q = at(np.unique(hand)); c = px[q[:, 1], q[:, 0]]; lum = c.mean(1); mid = np.median(c[(lum > np.percentile(lum, 55 if claw else 25)) & (lum < np.percentile(lum, 97 if claw else 65))], 0); dark = np.median(c[lum < np.percentile(lum, 25)], 0); dark = np.minimum(dark, mid * .62) * .5 + mid * .30; high = np.minimum(mid * 1.10 + 6 if claw else mid * 1.04, 255)
    # what is left at the edge is drawn in under the round heel
    v = p - H; far0 = np.linalg.norm(v, axis=1); k = (W > .3) * np.clip((t - cut + .026) / .020, 0, 1); k = k * k * (3 - 2 * k); p = p.copy(); p += v * (np.minimum(1, heel * .86 / np.maximum(far0, 1e-6)) - 1)[:, None] * k[:, None]
    j[j == h] = fore; W4 = np.zeros((len(p), len(ids)), int); np.add.at(W4, (np.arange(len(p))[:, None], j), w); o = np.argsort(-W4, 1)[:, :4]; j, w = o.astype('u1'), np.take_along_axis(W4, o, 1).astype('u1')  # what is left of the old hand stays with the sleeve
    # an empty place in the picture for the ramp
    used = Image.new('L', (S, S)); dr = ImageDraw.Draw(used); [dr.polygon([tuple(x) for x in uv[f] / 65535 * S], 255, 255) for f in np.vstack([off(I), off(L)])]; free = ndimage.distance_transform_edt(np.pad(np.asarray(used) == 0, 1))[1:-1, 1:-1]; bw, bh = next((x, y) for x, y in ((120, 28), (96, 24), (72, 20), (56, 16), (40, 12)) if (ndimage.minimum_filter(np.asarray(used) == 0, (y, x), mode='constant')).any()); y, x = np.argwhere(ndimage.minimum_filter(np.asarray(used) == 0, (bh, bw), mode='constant'))[0]; x0, y0 = x - bw // 2, y - bh // 2
    g = np.linspace(0, 1, bw); u = np.clip((g - .06) / .62, 0, 1); ramp = np.where(u[:, None] < .6, dark + (mid - dark) * (u / .6)[:, None], mid + (high - mid) * ((u - .6) / .4)[:, None]); nail = np.array([74, 62, 60.]) + np.clip((g - .80) / .14, 0, 1)[:, None] * np.array([52, 46, 42.]); ramp = np.where(g[:, None] > .74, nail, ramp); px[y0:y0 + bh, x0:x0 + bw] = ramp; spot = lambda v, nails=0: np.stack([(x0 + bw * (.80 + .14 * v if nails else .06 + .62 * v)) / S, np.full(len(v), (y0 + bh * (.25 if claw else .5)) / S)], 1)
    if claw: far1 = np.linalg.norm(p - H - np.outer(t, d), axis=1); q = at((t > -.10) & (t < -.02) & (far1 < .12)); c = px[q[:, 1], q[:, 0]]; lum = c.mean(1); lowf, midf, topf = (np.median(c[(lum >= np.percentile(lum, x)) & (lum <= np.percentile(lum, x + 25))], 0) for x in (5, 40, 72)); px[y0 + bh // 2:y0 + bh, x0:x0 + bw] = np.stack([np.interp(g, [.06, .5, .94], [lowf[i], midf[i], topf[i]]) for i in range(3)], 1)
    f, claws = shape(rh, tf, heel, (-C) @ M); r = rh + tf * 3; hw = (-C) @ M; lo = np.minimum([-r] * 2 + [-tf * 6], hw - heel * 1.2); hi = np.maximum([r] * 2 + [tf * 7], hw + heel * 1.2); v, T = surface(f, lo, hi, tf / 3.2); P, N, U, new, far = [], [], [], [], []; base = len(p)
    def add(v, T, nrm, uv, near, away):
        nonlocal base; P.append(H + C + v @ M.T); N.append(nrm @ M.T); U.append(uv); [k.append(T + base) for k, on in ((new, near), (far, away)) if on]; base += len(v)
    for faces, near, away in ((1500 if claw else 1100, 1, 0), (420, 0, 1)):
        q, K = thin(v, T, faces); nn = slope(f, q, tf * .08); shade = np.clip(np.mean([f(q + nn * e * tf) / (e * tf) for e in (.35, .8, 1.4)], 0), 0, 1); add(q, K, nn, spot(.12 + .88 * shade ** 2), near, away)
    if claw:
        for c0, t0, o0, r0 in claws:
            s0 = np.cross(t0, o0); X = np.stack([t0, o0, s0], 1); E = np.array([1.05, .34, .72]) * r0; g0 = lambda q: (np.linalg.norm(((q - c0) @ X) / E * [1, 1, 1], axis=1) - 1) * E[1]; b = r0 * 1.4; cv, cT = surface(g0, c0 - b, c0 + b, r0 / 5); q, K = thin(cv, cT, 60); nn = slope(g0, q, r0 * .02); add(q, K, nn, spot(np.clip(.5 + .5 * ((q - c0) @ o0) / E[1], 0, 1), 1), 1, 1)
    own = sum(map(len, P))
    if claw:
        z = np.array(m['bones'][fore][2:8], float); x = z[3:] - z[:3]; x /= np.linalg.norm(x); e = np.cross(x, [0, 0, 1.]); e /= np.linalg.norm(e); fur = (np.abs(t + .02) < .02) & (np.linalg.norm(p - H - np.outer(t, d), axis=1) < .12); mid0 = (p[fur].min(0) + p[fur].max(0)) / 2; mid0 = mid0 - x * ((mid0 - H) @ x); rr = np.percentile(np.linalg.norm(p[fur] - mid0 - np.outer((p[fur] - mid0) @ x, x), axis=1), 60)
        v, nn, T, c = tufts(mid0, x, e, np.cross(x, e), [(11, -.075, .012, rr * .98, rr * 1.06, .058), (11, -.045, .036, rr * .94, rr * .92, .054)]); P.append(v); N.append(nn); U.append(np.stack([(x0 + bw * (.06 + .88 * c)) / S, np.full(len(c), (y0 + bh * .75) / S)], 1)); new.append(T + base); far.append(T + base); print('cuff', len(T), 'faces, radius', rr.round(3))
    k = sum(map(len, P)); p = np.vstack([p, *P]); n = np.vstack([n, *[np.round(x * 127).astype(int) for x in N]]); uv = np.vstack([uv, *[np.round(x * 65535).astype(int) for x in U]]); j = np.vstack([j, np.tile([h, 0, 0, 0], (own, 1)), np.tile([fore, 0, 0, 0], (k - own, 1))]); w = np.vstack([w, np.tile([255, 0, 0, 0], (k, 1))]); I, L = np.vstack([off(I), *new]), np.vstack([off(L), *far]); assert len(p) < 65536
    m.update(p=put(np.round(p / m['s'] * 32767).astype('<i2')), n=put(n.astype('i1')), uv=put(uv.astype('<u2')), j=put(j.astype('u1')), w=put(w.astype('u1')), i=put(I.astype('<u4' if wide else '<u2')), fist=[*np.round(C, 4).tolist(), *np.round(a, 4).tolist(), *np.round(d, 4).tolist()]); m['low']['i'] = put(L.astype('<u2')); json.dump(m, open(path + '.json', 'w'), separators=(',', ':')); Image.fromarray(px.clip(0, 255).astype('u1')).save(path + '.jpg', **kept)
    print(name, 'fist', k, 'corners,', len(hand), 'faces of the old hand gone, ramp', (bw, bh), 'at', (x0, y0), 'of', S, 'skin', mid.round(), os.path.getsize(path + '.json') // 1024, 'KB', os.path.getsize(path + '.jpg') // 1024, 'KB')


if __name__ == '__main__':
    for k in sys.argv[1:] or FISTS: fist(k)
