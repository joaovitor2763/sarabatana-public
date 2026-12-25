"""Scenery from tools/models3d/s_*.glb, made ready for the game: a detailed and a far shape with one painted picture.

    python3 tools/blender/props.py [name ...]   writes a/prop_<name>.json and .jpg
"""
import base64, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sys.argv, want = sys.argv[:1] + ['-'], sys.argv[1:]
from rig import load, crease, ROOT
import crown as cr

PROPS = {'factory': dict(near=20000, tex=2048, centre=(0, .3)), 'house_cone': dict(near=17700, mid=4600, far=1400, tex=1536), 'totem': dict(near=15900, mid=4600, far=1400, tex=1536), 'arch': dict(near=15300, mid=4600, far=1400, tex=1536), 'lily': dict(near=7500, mid=2800, far=900, tex=1024), 'spire': dict(near=14000, mid=4200, far=1300, tex=1536), 'burrow': dict(near=11000, mid=3800, far=1300, tex=1024, centre=(0, .1)), 'house_mushroom': dict(near=13000, mid=4200, far=1400, tex=1024), 'flower': dict(near=7000, mid=2600, far=800, tex=1024), 'shroomglow': dict(near=8000, mid=3400, far=1200, tex=1024), 'berry': dict(near=9000, mid=4200, far=1300, tex=1024), 'fern': dict(near=10000, mid=3000, far=1000, tex=1024), 'house_twin': dict(near=13000, mid=4200, far=1400, tex=1024), 'house_stump': dict(near=12500, mid=4000, far=1300, tex=1024), 'stump': dict(near=6000, mid=2200, far=800, tex=1024), 'house': dict(near=12000, mid=3600, far=1100, tex=1024), 'esteira': dict(near=7000, tex=1024), 'azevinho': dict(near=3600, mid=1300, far=420, tex=1024, light=True, lay=60, centre=(0, 9)), 'moita': dict(near=4000, mid=1500, far=500, tex=1024, light=True), 'presents': dict(near=8000, mid=3200, far=1000, tex=1536), 'sleigh': dict(near=9000, mid=3400, far=1100, tex=1536), 'snowman': dict(near=7500, mid=2600, far=800, tex=1024), 'bengala': dict(near=6000, mid=2200, far=700, tex=1024), 'fir_natal': dict(near=12000, tex=1536), 'fir': dict(near=9000, mid=3000, far=900, tex=1024), 'house_mushroom_neve': dict(near=18000, mid=4600, far=1400, tex=1536), 'house_cone_neve': dict(near=17700, mid=4600, far=1400, tex=1536), 'house_neve': dict(near=15000, mid=4600, far=1400, tex=1536), 'paineira': dict(thorns=True, near=16000, mid=4600, far=1200, round=1, tex=1024, crown=dict(balls=78, near=(10000, 30), mid=(4200, 14), far=(1050, 0))), 'tree': dict(near=15000, mid=4000, far=1300, round=1, tex=1024, crown=dict(leaf=.56, balls=84, near=(8500, 30), mid=(3400, 16), far=(850, 0))), 'mushroom': dict(near=8000, mid=3300, far=1900, tex=1024), 'lantern': dict(near=6500, mid=2600, far=1100, tex=1024), 'log': dict(near=6500, mid=2500, far=900, tex=1024, centre=(0, .5)), 'menhir': dict(near=6000, mid=2500, far=900, tex=1024), 'palm': dict(near=11000, mid=4500, far=2700, tex=1024), 'plants': dict(near=7500, mid=2400, far=420, tex=1024, centre=(0, .3)), 'hut': dict(reach=.05, force=.7, near=16000, mid=5000, far=1300, tex=1024, centre=(0, .5)), 'cliff': dict(reach=.05, force=.8, near=13000, mid=4200, far=1000, tex=1024, centre=(0, .9)), 'rock': dict(near=5000, mid=2300, far=650, round=1, tex=1024, centre=(.6, .9))}  # centre: the heights whose middle is the place it stands on


def pack(p, n, uv, tri):
    s = float(np.abs(p).max()); b = lambda a: base64.b64encode(a.tobytes()).decode(); assert len(p) < 65536
    return dict(s=round(s, 5), p=b(np.round(p / s * 32767).astype('<i2')), n=b(np.round(np.clip(n, -1, 1) * 127).astype('i1')), uv=b(np.round(np.clip(uv, 0, 1) * 65535).astype('<u2')), i=b(tri.astype('<u2')))


def thorns(p, n, uv, tri, px, top=.55, reach=.25):
    """The kapok's thorns come out of the light mesh as a handful of flat facets. Press them flat into the trunk, paint bark over their picture,
    and stand a smooth cone with a round tip in the place of each."""
    h, w = px.shape[:2]; px = px.copy(); at = lambda q: px[np.clip((q[:, 1] * h).astype(int), 0, h - 1), np.clip((q[:, 0] * w).astype(int), 0, w - 1)] / 255.
    t = uv[tri]; c = np.mean([at(t.mean(1))] + [at(t[:, k] * .4 + t.mean(1) * .6) for k in range(3)], 0); m = p[tri].mean(1)
    pale = (m[:, 1] > .03) & (m[:, 1] < top) & (np.hypot(m[:, 0], m[:, 2]) < reach) & (c.min(1) > .45) & (c[:, 0] > .72)
    _, weld = np.unique(np.round(p * 2e4).astype(int), axis=0, return_inverse=True); weld = weld.ravel(); T = weld[tri]; N = weld.max() + 1
    e = T[pale]; lab = connected_components(coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), shape=(N, N)), directed=False)[1]
    full = Image.new('L', (w, h)); a = ImageDraw.Draw(full); a.rectangle([0, h * 32 // 33 - 24, w, h], fill=255); [a.polygon([(x * w, y * h) for x, y in q], fill=255, outline=255) for q in t]
    free = nd.distance_transform_cdt(np.pad(np.asarray(full) == 0, 1))[1:-1, 1:-1]; fy, fx = np.unravel_index(free.argmax(), free.shape); print('room for ink', free.max()); ink = np.array([(fx + .5) / w, (fy + .5) / h])  # an empty spot of the picture for the thorns' own colour
    rad = lambda q: np.hypot(q[:, 0], q[:, 2]); C, near = [], np.zeros(len(p), bool)
    for l in np.unique(lab[e[:, 0]]):
        own = pale & (lab[T[:, 0]] == l); q = p[np.unique(tri[own])]; r = rad(q); tip = q[r.argmax()]; root = q[r <= np.percentile(r, 45)].mean(0); size = np.linalg.norm(tip - root); near |= np.linalg.norm(p - q.mean(0), axis=1) < .045
        if own.sum() > 1 and .012 < size < .08: C.append((root, tip, size))
    body = (p[:, 1] < top) & (rad(p) < reach); calm = body & ~near; calm[np.unique(tri[pale])] = False; S = cKDTree(p[calm]); ang = lambda q: np.arctan2(q[:, 2], q[:, 0])
    touch = np.where(near & body)[0]; d, i = S.query(p[touch], 24); k = 1 / (d + .012) ** 2; k /= k.sum(1)[:, None]; r1 = (np.percentile(rad(p[calm])[i], 40, axis=1) + (rad(p[calm])[i] * k).sum(1)) / 2; r0 = rad(p[touch]); up = r0 > r1 + .003
    v = touch[up]; f = (r1 / r0)[up]; p = p.copy(); n = n.copy(); p[v, 0] *= f; p[v, 2] *= f; nn = (n[calm][i[up]] * k[up][:, :, None]).sum(1); n[v] = nn / np.linalg.norm(nn, axis=1)[:, None]
    hit = np.zeros(len(p), bool); hit[v] = True; g = px / 255.; ins = np.zeros((h, w), bool)
    def over(k):
        im = Image.new('L', (w, h)); d = ImageDraw.Draw(im); [d.polygon([(x * w, y * h) for x, y in q], fill=255, outline=255) for q in t[k]]; return np.asarray(im) > 0
    some = hit[tri].sum(1); ins = over((some > 1) | pale) | over(some > 0) & (g[:, :, 0] > .60); mask = nd.binary_dilation(ins, iterations=3)
    bark = over(calm[tri].all(1)) & ~mask & (g[:, :, 0] < .60) & (g[:, :, 0] - g[:, :, 2] < .30) & (g[:, :, 1] > g[:, :, 0] * .74); y, x = nd.distance_transform_edt(~bark, return_distances=False, return_indices=True); px = px[:, :, :3].astype(np.float32)
    fill = np.dstack([nd.gaussian_filter(px[y, x][:, :, i], 5) for i in range(3)]); px = np.where(mask[:, :, None], fill, px).astype(np.uint8)
    q = min(int(free.max()) - 1, 19); px[fy - q:fy + q + 1, fx - q:fx + q + 1] = (255, 226, 204)
    P, Q, F, k = [p], [n], [], len(p); rim = [(0, 1.18), (.12, 1.0), (.45, .66), (.76, .33), (.93, .14)]; R = 14; g = np.linspace(0, 2 * np.pi, R + 1)[:-1]
    for root, tip, size in C:
        out = np.array([tip[0], 0, tip[2]]); out /= np.linalg.norm(out); a = (tip - root) / size + out; a /= np.linalg.norm(a); root = root - a * .012; size = size * 1.05 + .014; wide = min(max(.40 * size, .013), .021); s = np.cross(a, [0, 1, 0]); s /= np.linalg.norm(s); b = np.cross(s, a)
        P.append(np.array([root + a * u * size + (s * np.cos(x) + b * np.sin(x) * .8) * v * wide for u, v in rim for x in g] + [root + a * size]))
        o = np.array([a * (.40 + max(0, u - .7) * 2.2) + s * np.cos(x) + b * np.sin(x) for u, v in rim for x in g] + [a]); Q.append(o / np.linalg.norm(o, axis=1)[:, None])
        for i in range(len(rim) - 1): F += [q for j in range(R) for q in ((k + i * R + j, k + i * R + (j + 1) % R, k + i * R + R + j), (k + i * R + (j + 1) % R, k + i * R + R + (j + 1) % R, k + i * R + R + j))]
        i = len(rim) - 1; F += [(k + i * R + j, k + i * R + (j + 1) % R, k + len(P[-1]) - 1) for j in range(R)]; k += len(P[-1])
    F = np.array(F); P = np.vstack(P); Q = np.vstack(Q); f = P[F]; turn = (np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0]) * Q[F].sum(1)).sum(1) < 0; F[turn] = F[turn][:, ::-1]
    print('thorns', len(C), 'pressed', len(v)); return P, Q, np.vstack([uv, np.repeat(ink[None], len(P) - len(p), 0)]), np.vstack([tri, F]), px


for k in want or PROPS:
    f, out, low = PROPS[k], {}, []; done = lambda im: (cr.leafy if 'leaf' in f['crown'] else cr.strip)(np.asarray(im)) if 'crown' in f else np.asarray(im)
    for lod in [q for q in ('near', 'mid', 'far') if q in f]:
        own = os.path.join(ROOT, f'tools/models3d/s_{k}_{lod}.glb'); own = own if os.path.exists(own) else None  # a distant shape made for the purpose, with its own picture
        p, n, uv, tri, px = load(own or os.path.join(ROOT, f'tools/models3d/s_{k}.glb'), 99999 if own and 'light' not in f else f[lod], False, f.get('round', 0) if lod != 'far' and not own else 0)
        if 'lay' in f:  # drawn from above: laid on its back, so many degrees, and one metre wide
            c, s = np.cos(np.radians(f['lay'])), np.sin(np.radians(f['lay'])); R = np.array([[1, 0, 0], [0, c, s], [0, -s, c]]); p, n = p @ R, n @ R; p = p - [0, p[:, 1].min(), 0]; p = p / np.ptp(p[:, [0, 2]], axis=0).max()
        if lod == 'near': a, b = f.get('centre', (0, .06)); foot = p[(p[:, 1] >= a) & (p[:, 1] < b)][:, [0, 2]]; mid = (foot.min(0) + foot.max(0)) / 2; wide = max(np.hypot(*(p[(p[:, 1] > y) & (p[:, 1] < y + .02)][:, [0, 2]] - mid).T).mean() for y in np.arange(.02, .3, .02))  # it stands on the middle of its foot
        p = p - [mid[0], 0, mid[1]]
        if lod == 'near': full = p, n; paint = crease(p, n, uv, tri, px, f.get('reach', .16), f.get('force', 1))
        elif own: low.append(crease(p, n, uv, tri, px, f.get('reach', .16), f.get('force', 1))); uv = uv * [.5, 1] + [.5 * (len(low) - 1), 0]  # the two pictures lie side by side
        else: n = full[1][cKDTree(np.hstack([full[0], full[1] * .03])).query(np.hstack([p, n * .03]))[1]]  # the far shape borrows the light of the near one, so it does not look cut from facets
        if 'crown' in f:
            pic = low[-1] if own and lod != 'near' else paint
            if lod == 'near': leaf = f['crown'].get('leaf'); B = cr.balls(*(cr.old_leaves(p, n, uv, tri, pic, leaf) if leaf else cr.pink(p, n, uv, tri, pic)), f['crown']['balls'], **(dict(big=.10, k0=1.6) if leaf else {}))
            q = uv * [2, 1] - [len(low) - 1, 0] if own and lod != 'near' else uv; p, n, q, tri = cr.crown(p, n, q, tri, pic, B, *f['crown'][lod], *((.030, True, leaf) if leaf else ())); uv = (q + [len(low) - 1, 0]) * [.5, 1] if own and lod != 'near' else q
        if lod == 'near' and f.get('thorns'): tall = len(paint); p, n, uv, tri, paint = thorns(p, n, uv, tri, np.vstack([paint[:, :, :3], np.zeros((tall // 32,) + paint[:, :, :3].shape[1:], np.uint8)]).astype(np.uint8)); paint = paint[:tall]  # the crown's strip of colours will sit below the picture
        out[lod] = pack(p, n, uv, tri); print(k, lod, len(p), 'vertices', len(tri), 'triangles', 'trunk radius', round(float(wide), 3))
    json.dump(out, open(os.path.join(ROOT, f'a/prop_{k}.json'), 'w'), separators=(',', ':')); Image.fromarray(done(Image.fromarray(paint).resize((f['tex'],) * 2, Image.LANCZOS))).save(os.path.join(ROOT, f'a/prop_{k}.jpg'), quality=88)
    if low: Image.fromarray(np.hstack([done(Image.fromarray(q).resize((512, 512), Image.LANCZOS)) for q in low])).save(os.path.join(ROOT, f'a/prop_{k}_low.jpg'), quality=86)
