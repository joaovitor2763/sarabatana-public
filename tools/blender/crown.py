"""Round blossom: takes the lumpy crown off a generated tree and grows a new one in the same place out of clean, soft balls.

Used by props.py for entries with `crown`. The new shape takes its colour from a strip added under the painted picture: u runs from
deep shade to full light, so every ball is dark where it meets its neighbours and pale on top, and the light stays smooth at any distance.
"""
import bpy, numpy as np
from skimage.measure import marching_cubes

STRIP = 32  # rows added under a picture 1024 high


def pick(uv, px): return px[(uv[:, 1] * (px.shape[0] - 1)).astype(int).clip(0, px.shape[0] - 1), (uv[:, 0] * (px.shape[1] - 1)).astype(int).clip(0, px.shape[1] - 1)] / 255.


def balls(p, n, tri, count, seed=4, big=.125, k0=1.82):
    """covers the surface the old crown had with balls: each one stands for a patch of it, sunk a little below so that neighbours overlap"""
    r0 = np.random.default_rng(seed); a = np.linalg.norm(np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]]), axis=1); f = r0.choice(len(tri), 9000, p=a / a.sum()); w = r0.dirichlet((1, 1, 1), 9000)[..., None]; q, m = (p[tri[f]] * w).sum(1), (n[tri[f]] * w).sum(1); c = q[[0]]
    for _ in range(count - 1): c = np.vstack([c, q[np.linalg.norm(q[:, None] - c[None], axis=2).min(1).argmax()]])
    for _ in range(12): k = np.linalg.norm(q[:, None] - c[None], axis=2).argmin(1); c = np.stack([q[k == i].mean(0) for i in range(len(c))])
    out = []
    for i in range(count): s = q[k == i]; g = m[k == i].mean(0); r = np.clip(k0 * np.sqrt(((s - c[i]) ** 2).sum(1).mean()), .05, big) * r0.uniform(.92, 1.1); out.append([*(c[i] - g * r * .5), r])
    return np.array(out)


def sdf(q, B, k):
    d = np.linalg.norm(q[:, None] - B[None, :, :3], axis=2) - B[None, :, 3]; m = d.min(1); return m - k * np.log(np.exp(-(d - m[:, None]) / k).sum(1))


def grow(B, k, tris):
    lo, hi = (B[:, :3] - B[:, 3:]).min(0) - .02, (B[:, :3] + B[:, 3:]).max(0) + .02; h = (hi - lo).max() / 104; n = np.ceil((hi - lo) / h).astype(int) + 1
    q = np.stack(np.meshgrid(*[np.arange(m) for m in n], indexing='ij'), -1).reshape(-1, 3) * h + lo; f = np.concatenate([sdf(c, B, k) for c in np.array_split(q, 60)]).reshape(n)
    v, t, _, _ = marching_cubes(f, 0); v = v * h + lo; me = bpy.data.meshes.new('crown'); me.from_pydata(v.tolist(), [], t[:, ::-1].tolist()); o = bpy.data.objects.new('crown', me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(t)); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v = np.array([a.co[:] for a in e.vertices]); e.calc_loop_triangles(); t = np.array([a.vertices[:] for a in e.loop_triangles]); bpy.data.objects.remove(o)
    d = .002; grad = lambda x: np.stack([sdf(x + np.eye(3)[a] * d, B, k) - sdf(x - np.eye(3)[a] * d, B, k) for a in range(3)], 1); n = grad(v); n /= np.linalg.norm(n, axis=1, keepdims=True); v = v - n * sdf(v, B, k)[:, None]
    c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); f = (c * n[t[:, 0]]).sum(1) < 0; t[f] = t[f][:, ::-1]; return v, n, t


def light(v, n, B, k):
    """how open to the sky a point is: little in the seams between balls and underneath"""
    o = np.mean([np.clip(sdf(v + n * s + [0, s * .5, 0], B, k) / (s * 1.05), 0, 1) for s in (.02, .045, .09)], 0); return np.clip((.58 * o + .42 * (n[:, 1] * .5 + .5) - .22) / .74, 0, 1)


def flowers(B, V, NN, n, size, seed=9, sprigs=False):
    """open five-petalled flowers lying on the balls"""
    r = np.random.default_rng(seed); P, N, U, T = [], [], [], []; order = r.permutation(len(V)); at = []
    for i in order:
        if len(at) >= n: break
        if NN[i][1] < -.15 or any(np.linalg.norm(V[i] - V[j]) < .11 for j in at) or light(V[i:i + 1], NN[i:i + 1], B, .008)[0] < .6: continue
        at.append(i); z = NN[i]; x = np.cross(z, r.normal(size=3)); x /= np.linalg.norm(x); y = np.cross(z, x); s = size * r.uniform(.8, 1.2); b = sum(len(q) for q in P); pts, uv, tr = [V[i] + z * s * .10], [.985], []
        for a in range(5):
            w = a / 5 * 2 * np.pi; k0 = len(pts)
            for da, rr, up, u in ((-.20, .30, .12, .93), (-.52, .78, .26, .90), (0, 1.04, .34, .90), (.52, .78, .26, .90), (.20, .30, .12, .93)): pts.append(V[i] + (x * np.cos(w + da) + y * np.sin(w + da)) * s * rr + z * s * up); uv.append(u)
            tr += [[k0, k0 + 1, k0 + 4], [k0 + 1, k0 + 3, k0 + 4], [k0 + 1, k0 + 2, k0 + 3], [0, k0, k0 + 4]]
        bare = sprigs and len(at) % 3; w0 = r.uniform(0, 6.28)
        if bare: pts, uv, tr = [], [], []  # three leaves and no flower
        for a in range(3 if sprigs else r.integers(1, 3)):  # a leaf or two under it
            w = w0 + (a - 1) * .85 if sprigs else r.uniform(0, 6.28); e = x * np.cos(w) + y * np.sin(w); g = np.cross(z, e); k0 = len(pts); at_ = lambda l, o, h: V[i] + e * s * l + g * s * o + z * s * h  # folded along its rib, arched, round at the shoulder
            pts += [at_(.25, 0, .02), at_(.72, .36, .26), at_(.72, 0, .16), at_(.72, -.36, .26), at_(1.25, .46, .34), at_(1.25, 0, .22), at_(1.25, -.46, .34), at_(1.75, .28, .26), at_(1.75, 0, .17), at_(1.75, -.28, .26), at_(2.15, 0, .02)]; uv += [.943, .960, .943, .960, .963, .946, .963, .963, .950, .963, .960]
            tr += [[k0, k0 + 2, k0 + 1], [k0, k0 + 3, k0 + 2], [k0 + 7, k0 + 8, k0 + 10], [k0 + 8, k0 + 9, k0 + 10]]; tr += [[k0 + q[0], k0 + q[1], k0 + q[2]] for b_ in (0, 3) for q in ((b_ + 1, b_ + 2, b_ + 5), (b_ + 1, b_ + 5, b_ + 4), (b_ + 2, b_ + 3, b_ + 6), (b_ + 2, b_ + 6, b_ + 5))]
        if bare: P.append(np.array(pts)); N.append(np.tile(z, (len(pts), 1))); U.append(np.array(uv)); T.append(np.array(tr) + b); continue
        c0 = len(pts); pts.append(V[i] + z * s * .30); uv.append(.985)
        for a in range(6): w = a / 6 * 2 * np.pi; pts.append(V[i] + (x * np.cos(w) + y * np.sin(w)) * s * .24 + z * s * .16); uv.append(.985)
        tr += [[c0, c0 + 1 + a, c0 + 1 + (a + 1) % 6] for a in range(6)]; P.append(np.array(pts)); N.append(np.tile(z, (len(pts), 1))); U.append(np.array(uv)); T.append(np.array(tr) + b)
    return np.vstack(P), np.vstack(N), np.concatenate(U), np.vstack(T)


def leafy(px):
    """the same for a green tree: blue-green at the top of the strip melting into lime at the bottom, with their own sprigs and the pink of the flowers"""
    h, w = px.shape[:2]; rows = h * STRIP // 1024; u = np.linspace(0, 1, w); out = []
    for st, sprig in (([(0, (12, 54, 48)), (.25, (22, 86, 68)), (.5, (44, 122, 84)), (.72, (84, 156, 98)), (.88, (138, 192, 118))], (150, 200, 116)), ([(0, (58, 78, 18)), (.25, (88, 112, 26)), (.5, (124, 148, 38)), (.72, (158, 180, 58)), (.88, (196, 208, 96))], (196, 212, 92))):
        c = np.stack([np.interp(u, [q[0] for q in st], [q[1][a] for q in st]) for a in range(3)], 1); c[u > .885] = (255, 128, 150); c[u > .915] = (240, 96, 128); g = (u > .935) & (u <= .97); c[g] = np.array(sprig) * np.interp(u[g], [.941, .964], [.66, 1.06])[:, None]; c[u > .97] = (255, 190, 60); out.append(c)
    k = np.linspace(-.25, 1.25, rows).clip(0, 1)[:, None, None]; return np.vstack([px, (out[0] * (1 - k) + out[1] * k).clip(0, 255).astype(np.uint8)])


def hue(x, B):
    """0 blue-green, 1 lime: each ball has its own, and where two meet one melts into the other"""
    own = np.sin(B[:, 0] * 8 + 1) + np.sin(B[:, 2] * 7 + B[:, 1] * 12) <= .1; d = np.linalg.norm(x[:, None] - B[None, :, :3], axis=2) - B[:, 3]; w = np.exp(-(d - d.min(1, keepdims=True)) / .016); return (w * own).sum(1) / w.sum(1)


def strip(px):
    """the picture with the crown's shades below it: 0 to .88 shade to light, then petals, then the golden heart"""
    h, w = px.shape[:2]; rows = h * STRIP // 1024; u = np.linspace(0, 1, w)[:, None]; stops = [(0, (128, 30, 82)), (.22, (176, 52, 108)), (.45, (216, 84, 138)), (.66, (240, 116, 162)), (.80, (250, 146, 184)), (.88, (255, 172, 202))]
    c = np.stack([np.interp(u[:, 0], [s[0] for s in stops], [s[1][a] for s in stops]) for a in range(3)], 1); c[u[:, 0] > .885] = (255, 226, 232); c[u[:, 0] > .915] = (250, 196, 212); c[u[:, 0] > .935] = (104, 150, 44); c[u[:, 0] > .97] = (255, 206, 72); return np.vstack([px, np.repeat(c[None].astype(np.uint8), rows, 0)])


def crown(p, n, uv, tri, px, B, tris, blooms, size=.034, leaf=False, base=.42):
    """the same tree with the new crown; px is only read. Returns uv for the picture with its strip."""
    c = pick(uv, px); red = (c[:, 0] - c[:, 1]) / c[:, 0].clip(.02); old = (p[:, 1] > (base - .07 if leaf else base)) & ((c[:, 1] > c[:, 0] * .98) | (red > .36) & (c[:, 2] > c[:, 1])) if leaf else (p[:, 1] > .42) & ((red > .30) & (c[:, 2] > c[:, 1] * .92) | (red > .16) & (c[:, 0] > .72) & (c[:, 2] < .55)); keep = tri[~old[tri].any(1)]
    use, inv = np.unique(keep, return_inverse=True); p, n, uv, tri = p[use], n[use], uv[use], inv.reshape(-1, 3); f = 1024 / (1024 + STRIP); uv = uv * [1, f]; mid = (1 + f) / 2
    v, vn, t = grow(B, .005, tris); L = light(v, vn, B, .005); row = lambda x: mid + ((hue(x, B) - .5) * (1 - f) * .62 if leaf else 0); parts = [(p, n, uv, tri), (v, vn, np.stack([.005 + L * .87, np.zeros(len(v)) + row(v)], 1), t)]
    if blooms: a, b, u, q = flowers(B, v, vn, blooms, size, sprigs=leaf); parts.append((a, b, np.stack([u, np.zeros(len(a)) + row(a)], 1), q))
    at = np.cumsum([0] + [len(q[0]) for q in parts]); return np.vstack([q[0] for q in parts]), np.vstack([q[1] for q in parts]), np.vstack([q[2] for q in parts]), np.vstack([q[3] + a for q, a in zip(parts, at)])


def old_leaves(p, n, uv, tri, px, base): c = pick(uv, px); m = (c[:, 1] > c[:, 0] * 1.02) & (p[:, 1] > base); return p, n, tri[m[tri].all(1)]


def pink(p, n, uv, tri, px): c = pick(uv, px); m = ((c[:, 0] - c[:, 1]) / c[:, 0].clip(.02) > .36) & (c[:, 2] > c[:, 1]) & (p[:, 1] > .42); return p, n, tri[m[tri].all(1)]
