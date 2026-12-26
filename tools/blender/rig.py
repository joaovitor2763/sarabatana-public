"""Turn a textured figure (GLB, standing in an A-pose) into a skinned model the game can load.

  python3 tools/blender/rig.py            rig every figure listed in figures.json that has a GLB
  python3 tools/blender/rig.py hero scamp only these

figures.json holds the joints as pixels on the front drawing (tools/refs). The model was made from that drawing, so a joint
is found by going to the same place on the model and taking the middle of the body there. Each vertex then follows the bones
that are nearest when walking through the inside of the body, so an arm never pulls on the belly it hangs beside.
Writes a/fig_<name>.json (shape, bones, weights) and a/fig_<name>.jpg (colour). The figure faces -Z, stands on y = 0, height 1.
"""
import base64, io, json, os, sys
import bpy, numpy as np
from PIL import Image
from scipy import ndimage, sparse
import scipy.sparse.csgraph
from skimage.graph import MCP_Geometric

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
N = 112  # voxels along the height


def hollow(o):
    """the generator gives every part a second wall on the inside; take away what no one can see from outside, or limbs drag it through the skin"""
    import bmesh; from mathutils.bvhtree import BVHTree
    b = bmesh.new(); b.from_mesh(o.data); b.faces.ensure_lookup_table(); tree = BVHTree.FromBMesh(b); k = np.arange(40) + .5; h = 1 - 2 * k / 40; a = k * np.pi * (3 - 5 ** .5); s = np.sqrt(1 - h * h); D = np.stack([np.cos(a) * s, np.sin(a) * s, h], 1); size = max(o.dimensions); hid = np.zeros(len(b.faces), bool)
    for f in b.faces:
        c, n = f.calc_center_median(), f.normal; q = D @ np.array(n); hid[f.index] = all(tree.ray_cast(c + n * size * 2e-4, D[i])[0] is not None for i in np.argsort(-q) if q[i] > .08)
    for _ in range(3):  # a lone face follows its neighbours, so that folds in the hair stay whole
        v = np.array([np.mean([hid[g.index] for e in f.edges for g in e.link_faces if g is not f] or [hid[f.index]]) for f in b.faces]); hid = np.where(v > .6, True, np.where(v < .4, False, hid))
    left = np.ones(len(b.faces), bool)  # small patches go with what surrounds them: a hidden patch counts only when it is big
    for want, least in ((True, 150), (False, 60)):
        left[:] = True
        for f in b.faces:
            if not left[f.index] or hid[f.index] != want: continue
            heap, got = [f], []; left[f.index] = False
            while heap:
                x = heap.pop(); got.append(x.index)
                for e in x.edges:
                    for g in e.link_faces:
                        if left[g.index] and hid[g.index] == want: left[g.index] = False; heap.append(g)
            if len(got) < least: hid[got] = not want
    print(o.name, len(b.faces), 'faces,', hid.sum(), 'inside'); bmesh.ops.delete(b, geom=[f for f in b.faces if hid[f.index]], context='FACES'); b.to_mesh(o.data); b.free()


def load(path, tris, walls=True, round=0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path, merge_vertices=True)  # joined seams stay closed when limbs move
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for o in bpy.context.scene.objects: o.select_set(o in obs)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); b.to_mesh(o.data); b.free()  # else thinning the mesh opens cracks along the picture's seams
    if walls: hollow(o)
    if round: m = o.modifiers.new('r', 'SUBSURF'); m.levels = round; m.use_limit_surface = False; bpy.ops.object.modifier_apply(modifier='r')  # rounder outlines than the source has
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; bpy.ops.object.modifier_apply(modifier='d')
    me = o.data; me.calc_loop_triangles()
    img = next((nd.image for s in me.materials for nd in s.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED' for l in nd.inputs['Base Color'].links for nd in [l.from_node] if nd.type == 'TEX_IMAGE'), None) or max((i for i in bpy.data.images if i.size[0]), key=lambda i: i.size[0])
    px = np.empty(img.size[0] * img.size[1] * 4, np.float32); img.pixels.foreach_get(px)
    px = (np.clip(px.reshape(img.size[1], img.size[0], 4)[::-1, :, :3], 0, 1) * 255 + .5).astype(np.uint8)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    vn = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('normal', vn); vn = vn.reshape(-1, 3)
    uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    lt = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', lt)
    lv = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv)
    # Blender: figure faces -Y, up Z. Game: faces -Z, up Y.
    G = lambda a: np.stack([-a[:, 0], a[:, 2], a[:, 1]], 1)
    key = np.concatenate([lv[lt][:, None].astype(np.int64), np.round(uv[lt] * 65535).astype(np.int64)], 1)
    u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    p = G(co); lo, hi = p.min(0), p.max(0); s = hi[1] - lo[1]
    p = (p - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) / s
    v = u[:, 0]
    return p[v], G(vn)[v], uv[lt][first] * [1, -1] + [0, 1], inv.reshape(-1, 3), px


def solid(p, tri):
    """voxels inside the figure"""
    lo, hi = p.min(0) - 3 / N, p.max(0) + 3 / N; dim = np.ceil((hi - lo) * N).astype(int) + 1; g = np.zeros(dim, bool)
    a, b, c = p[tri[:, 0]], p[tri[:, 1]], p[tri[:, 2]]
    k = np.ceil(np.maximum(np.linalg.norm(b - a, axis=1), np.linalg.norm(c - a, axis=1)) * N * 1.5).astype(int) + 1  # steps, so that big triangles leave no gaps
    for n in np.unique(k):
        m = k == n; i, j = np.meshgrid(np.arange(n + 1) / n, np.arange(n + 1) / n); ok = i + j <= 1.0001; i, j = i[ok][None, :, None], j[ok][None, :, None]
        q = np.round((a[m][:, None] + (b - a)[m][:, None] * i + (c - a)[m][:, None] * j - lo) * N).astype(int).reshape(-1, 3); g[q[:, 0], q[:, 1], q[:, 2]] = True
    # inside = the skin is met in at least five of the six directions; this forgives small holes in the skin
    hit = np.zeros(dim, np.int8)
    for ax in range(3): hit += np.maximum.accumulate(g, ax); hit += np.flip(np.maximum.accumulate(np.flip(g, ax), ax), ax)
    return g | ndimage.binary_opening(hit >= 5, iterations=1), lo


def place(spec, p, g, lo):
    im = np.asarray(Image.open(os.path.join(ROOT, 'tools/refs', spec['ref'])).getchannel('A')) > 128
    ys, xs = np.where(im); top, bot, cx, H = ys.min(), ys.max(), (xs.min() + xs.max()) / 2, ys.max() - ys.min()
    def at(q):
        x, y = -(q[0] - cx) / H, (bot - q[1]) / H
        i = np.clip(np.round((np.array([x, y, 0]) - lo) * N).astype(int), 0, np.array(g.shape) - 1)
        col = np.zeros(g.shape[2], bool)
        for r in range(8):  # the nearest column that is inside the body
            col = g[max(0, i[0] - r):i[0] + r + 1, max(0, i[1] - r):i[1] + r + 1].any((0, 1))
            if col.any(): break
        z = np.where(col)[0]
        lab = np.split(z, np.where(np.diff(z) > 1)[0] + 1); run = max(lab, key=len) if len(z) else [0]
        zz = q[2] if len(q) > 2 else (run[0] + run[-1]) / 2 / N + lo[2]
        return np.array([x, y, zz])
    cxm = spec.get('cx', cx); bones = []
    for name, par, a, b in spec['bones']:
        if name.endswith('*'):  # written for the figure's right side (left in the drawing), mirrored for the other
            m = lambda q: [2 * cxm - q[0], *q[1:]]; pn = par[:-1] if par.endswith('*') else None
            bones += [(name[:-1] + 'R', pn + 'R' if pn else par, at(a), at(b)), (name[:-1] + 'L', pn + 'L' if pn else par, at(m(a)), at(m(b)))]
        else: bones.append((name, par, at(a), at(b)))
    return bones


def weights(p, g, lo, bones, soft, reach, under, f_soft=.015):
    D = []
    cost = np.where(g, 1., 60.)
    for name, _, a, b in bones:
        t = np.linspace(0, 1, 40)[:, None]; q = np.clip(np.round((a + (b - a) * t - lo) * N).astype(int), 0, np.array(g.shape) - 1)
        d, _ = MCP_Geometric(cost).find_costs(np.unique(q, axis=0)); i = np.clip(np.round((p - lo) * N).astype(int), 0, np.array(g.shape) - 1)
        d = np.where(g, d, np.inf); D.append(ndimage.minimum_filter(d, 3)[i[:, 0], i[:, 1], i[:, 2]] / N)
    D = np.stack(D, 1); D = np.where(np.isfinite(D), D, 9.)
    w = 1 / (D + .012) ** soft
    for i, (name, _, a, b) in enumerate(bones):  # a limb that hangs against the body only moves what lies this close to its own line
        R = reach.get(name[:-1] + '*')
        if R:
            t = np.clip(((p - a) @ (b - a)) / max(1e-9, (b - a) @ (b - a)), 0, 1)[:, None]; k = np.clip((np.linalg.norm(p - a - (b - a) * t, axis=1) / R - 1) / .5, 0, 1); w[:, i] *= 1 - k * k * (3 - 2 * k)
        if name[:-1] + '*' in under: w[:, i] *= np.clip((under[name[:-1] + '*'] - p[:, 1]) / f_soft, 0, 1)  # a scarf above the shoulder stays put
    w /= w.sum(1, keepdims=True); o = np.argsort(-w, 1)[:, :4]; w4 = np.take_along_axis(w, o, 1); w4[w4 < .04] = 0; w4 /= w4.sum(1, keepdims=True)
    return o, w4


def smooth(tri, p, o, w, nb, rounds):
    """let neighbours agree, so that joints bend instead of folding"""
    _, same = np.unique(np.round(p * 20000).astype(int), axis=0, return_inverse=True); same = same.ravel(); n = same.max() + 1
    W = np.zeros((len(p), nb)); np.put_along_axis(W, o, w, 1); V = np.zeros((n, nb)); c = np.bincount(same, minlength=n)[:, None]; np.add.at(V, same, W); V /= c
    t = same[tri]; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); deg = np.bincount(e[:, 0], minlength=n)[:, None] + 1e-9
    from scipy.sparse import coo_matrix
    A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr()
    for _ in range(rounds): V = V * .4 + (A @ V) / deg * .6
    W = V[same]; o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); return o, w / w.sum(1, keepdims=True)


def lobe(p, tri, a, b, core, far, ball=None, stop=None):
    """an ear or an arm on the line a-b: cut from the body along the shortest loop round its root, between the skin past `far` on that line
    and the core of the body (nearer the middle than `core`). Returns its vertices, each one's walk from the cut, and the way along the line"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components, maximum_flow, breadth_first_order, dijkstra
    d = (b - a) / np.linalg.norm(b - a); t = (p - a) @ d; _, first, s = np.unique(np.round(p * 20000).astype(int), axis=0, return_index=True, return_inverse=True); s = s.ravel(); q, tq = p[first], t[first]; n = len(q); T = s[tri]
    e = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); e = e[e[:, 0] != e[:, 1]]; L = np.linalg.norm(q[e[:, 0]] - q[e[:, 1]], axis=1); g = lambda w, k=slice(None): coo_matrix((np.concatenate([w[k], w[k]]), (np.concatenate([e[k, 0], e[k, 1]]), np.concatenate([e[k, 1], e[k, 0]]))), (n, n)).tocsr()
    side = q[:, 0] * np.sign(a[0]); on = (tq > far) & (side > core); _, lab = connected_components(g(np.ones(len(L)), on[e].all(1)), directed=False); near = np.where(on)[0]; tip = lab == lab[near[np.argmin(np.linalg.norm(q[near] - b, axis=1))]]
    if ball: r = np.linalg.norm(q - b, axis=1); tip = lab == -1; k = np.where(r < ball[0])[0]; _, lab = connected_components(g(np.ones(len(L)), (r < ball[0])[e].all(1)), directed=False); tip = lab == lab[k[np.argmin(r[k])]]  # a closed hand: the skin near its middle against all that is farther off
    # an edge costs the length of skin it crosses, that is its two triangles' share of it
    cap = np.round(np.sqrt(L * L.mean()) * 1e6).astype(np.int32); big = np.int32(1e9); rest = (side < core) | (tq < -.03) | (stop[first] if stop is not None else False) if ball is None else r > ball[1]; u, v = np.where(tip)[0], np.where(rest)[0]; G = coo_matrix((np.concatenate([cap, cap, np.full(len(u) + len(v), big)]), (np.concatenate([e[:, 0], e[:, 1], np.full(len(u), n), v]), np.concatenate([e[:, 1], e[:, 0], u, np.full(len(v), n + 1)]))), (n + 2, n + 2)).tocsr()
    F = maximum_flow(G, n, n + 1).flow; R = G - F; R.data[R.data < 0] = 0; R.eliminate_zeros(); got = np.zeros(n + 2, bool); got[breadth_first_order(R, n, return_predecessors=False)] = True; m = got[:n]; edge = e[m[e[:, 0]] != m[e[:, 1]]]; rim = np.unique(edge[m[edge]]); rim = rim[tq[rim] < far] if stop is not None else rim  # where a tip only leans on something it is not rooted
    walk = dijkstra(g(L, m[e].all(1) if ball is None else ~m[e].all(1)), indices=rim if ball is None else np.unique(edge), min_only=True); walk[~np.isfinite(walk)] = 0 if ball is None else 9; print('  cut', len(rim), 'long at', q[rim].mean(0).round(3), 'way along', tq[rim].min().round(3), tq[rim].max().round(3), 'takes', m.sum(), 'of', n); return m[s], walk[s], t


def neck(f, bones, p, o, w):
    """above the scarf everything belongs to the head, below it to the chest: a face must not stretch when the head turns"""
    ids = [q[0] for q in bones]; W = np.zeros((len(p), len(bones))); np.put_along_axis(W, o, w, 1); h, c = ids.index('head'), ids.index('chest'); lo, hi = f['neck']; up = np.clip((p[:, 1] - lo) / (hi - lo), 0, 1); up = up * up * (3 - 2 * up)
    both = W[:, h] + W[:, c] + sum(W[:, i] for i, q in enumerate(ids) if q[:3] in ('arm', 'han', 'gri', 'hip')) * (p[:, 1] > lo); W[p[:, 1] > lo] *= np.array([q[:3] == 'ear' for q in ids]); W[:, h] = both * up; W[:, c] = both * (1 - up); W /= W.sum(1, keepdims=True)
    o = np.argsort(-W, 1)[:, :4]; return o, np.take_along_axis(W, o, 1)


def stiff(f, bones, p, o, w):
    """what is strapped on does not bend with the limbs beside it: inside each box, [bone, x, y, z, soft edge], everything follows that one bone"""
    ids = [q[0] for q in bones]; W = np.zeros((len(p), len(bones))); np.put_along_axis(W, o, w, 1)
    for name, *box, soft in f['stiff']:
        k = np.min([np.clip(np.minimum(p[:, i] - lo, hi - p[:, i]) / soft, 0, 1) for i, (lo, hi) in enumerate(box)], 0); k = k * k * (3 - 2 * k); W *= (1 - k)[:, None]; W[:, ids.index(name)] += k
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); return o, w / w.sum(1, keepdims=True)


def strapped(load, bones, p, uv, px, tri, o, w):
    """a load on the back, told apart from the dark fur by its colour: all of it goes with one bone, and so, less and less, does the fur round it. Nothing is cut, so nothing tears. [bone, x, y, z, how much redder than blue, brighter than, how far the fur gives way], and for straps in front how many corners a piece has at least"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.spatial import cKDTree
    ids = [q[0] for q in bones]; (name, *box, red, light, give), least = load[:7], load[7:]; c = px[(uv[:, 1] * (px.shape[0] - 1)).astype(int).clip(0, px.shape[0] - 1), (uv[:, 0] * (px.shape[1] - 1)).astype(int).clip(0, px.shape[1] - 1)].astype(float)[:, :3]
    s = np.all([(p[:, i] > lo) & (p[:, i] < hi) for i, (lo, hi) in enumerate(box)], 0); key = np.unique(np.round(p * 20000).astype(int), axis=0, return_inverse=True)[1].ravel(); m = s & ((c[:, 0] > c[:, 2] * red) | (c.max(1) > light)); W = np.zeros((len(p), len(bones))); np.put_along_axis(W, o, w, 1); m &= (W[:, ids.index('head')] < .5) | (not least)  # a wooden mask is no strap
    e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); e = np.vstack([e, e[:, ::-1]])
    for _ in range(2):  # a dark gap in the weave belongs to the weave: most of its neighbours decide
        n = np.zeros(key.max() + 1); t = n.copy(); np.add.at(n, key[e[:, 0]], m[e[:, 1]]); np.add.at(t, key[e[:, 0]], 1); m = s & (n[key] > .5 * t[key])
    k = m[e[:, 0]] & m[e[:, 1]]; lab = connected_components(coo_matrix((np.ones(k.sum()), (key[e[k, 0]], key[e[k, 1]])), shape=(key.max() + 1,) * 2))[1][key]; size = np.bincount(lab[m], minlength=lab.max() + 1); m &= size[lab] >= least[0] if least else (lab == size.argmax()) | (p[:, 2] > .06)  # one piece, and what lies loose in it: a brown lock of fur in front is still fur
    d = cKDTree(p[m]).query(p)[0]; k = np.clip(1 - d / give, 0, 1); k = k * k * (3 - 2 * k); k = np.where(m, 1, k * (1 - W[:, ids.index('head')])); W *= (1 - k)[:, None]; W[:, ids.index(name)] += k  # horns and ears turn with the head, however close they come
    print('strapped', m.sum(), 'corners,', ((k > 0) & ~m).sum(), 'give way'); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); return o, w / w.sum(1, keepdims=True)


def tongue(f, bones, p, n0, uv, px, tri, o, w):
    """a long tongue gets three bones of its own, down its length. It is told by its colour: the largest red piece, not a brown one, in the box [x, y, z, how much redder than green]"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    *box, red = f['tongue']; c = c0 = tint(uv, px); key = np.unique(np.round(p * 20000).astype(int), axis=0, return_inverse=True)[1].ravel(); m = np.all([(p[:, i] > lo) & (p[:, i] < hi) for i, (lo, hi) in enumerate(box)], 0) & (c[:, 0] > c[:, 1] * red) & (c[:, 2] > c[:, 1] * .88) & (c[:, 0] > 60)
    e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); e = np.vstack([e, e[:, ::-1]]); near = lambda m: (lambda n, t: (np.add.at(n, key[e[:, 0]], m[e[:, 1]]), np.add.at(t, key[e[:, 0]], 1), n / np.maximum(t, 1))[2][key])(np.zeros(key.max() + 1), np.zeros(key.max() + 1))
    for _ in range(3): m |= (near(m) > .55) & (p[:, 1] < box[1][1])  # shaded edges
    k = m[e[:, 0]] & m[e[:, 1]]; lab = connected_components(coo_matrix((np.ones(k.sum()), (key[e[k, 0]], key[e[k, 1]])), shape=(key.max() + 1,) * 2))[1][key]; m &= lab == np.bincount(lab[m]).argmax(); same = np.zeros(key.max() + 1, bool); same[key[m]] = True; m = same[key]
    y = p[m, 1]; top, low = y.max(), y.min(); at = lambda t: (lambda h: np.array([*[(lambda q: (q.min(0) + q.max(0)) / 2)(p[m & (np.abs(p[:, 1] - h) < .02)])[i] for i in (0,)], h, (lambda q: (q.min() + q.max()) / 2)(p[m & (np.abs(p[:, 1] - h) < .02), 2])]))(top + (low - top) * t); J = [at(t) for t in (.10, .38, .66, .97)]
    n = len(bones); bones += [(f'tongue{i + 1}', 'head' if not i else f'tongue{i}', J[i], J[i + 1]) for i in range(3)]; W = np.zeros((len(p), n + 3)); np.put_along_axis(W, o, w, 1); t = (top - p[:, 1]) / (top - low); s = lambda a, b: (lambda k: k * k * (3 - 2 * k))(np.clip((t - a) / (b - a), 0, 1)); a, b, d = s(.02, .20), s(.26, .52), s(.54, .80)
    W[m] = 0; W[m, [q[0] for q in bones].index('head')] = (1 - a)[m]; W[m, n] = (a - b)[m]; W[m, n + 1] = (b - d)[m]; W[m, n + 2] = d[m]; tied = m[tri].any(1) & ~m[tri].all(1); print('tongue', m.sum(), 'corners from', top.round(3), 'to', low.round(3), 'tied to the rest by', tied.sum(), 'faces, below the mouth', (tied & (t[tri].max(1) > .25)).sum()); cut = np.where(tied & (t[tri].max(1) > .25))[0]
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w = w / w.sum(1, keepdims=True)
    tri = np.delete(tri, cut, 0)  # where it only touches the fur of the chest it is cut loose, so neither drags the other
    # the generator left no fur where the tongue hid it: a plain sheet of the fur's own colour, just under the front of the chest, closes what shows when it swings away
    mid, half = np.median(p[m, 0]), .13; X, Y = np.linspace(mid - half, mid + half, 14), np.linspace(low - .06, top - .08, 14); fur = ~m & (n0[:, 2] < -.3) & (p[:, 2] < np.median(p[m, 2]) + .12); q = p[fur]
    Z = np.array([[(lambda v: np.percentile(v, 35) if len(v) > 5 else np.nan)(q[(np.abs(q[:, 0] - x) < .03) & (np.abs(q[:, 1] - y) < .03), 2]) for x in X] for y in Y]); Z = np.where(np.isnan(Z), np.nanmedian(Z, 1)[:, None], Z); Z = ndimage.gaussian_filter(np.where(np.isnan(Z), np.nanmedian(Z), Z), 1) + .022
    K = len(X); g = np.array([[x, y, Z[j, i]] for j, y in enumerate(Y) for i, x in enumerate(X)]); zy, zx = np.gradient(Z, Y, X); gn = np.stack([zx, zy, -np.ones_like(Z)], 2).reshape(-1, 3); gn /= np.linalg.norm(gn, axis=1, keepdims=True); i = np.array([j * K + k for j in range(K - 1) for k in range(K - 1)]); gt = np.vstack([np.stack([i, i + K, i + 1], 1), np.stack([i + 1, i + K, i + K + 1], 1)]); f0 = np.where(fur & (np.abs(p[:, 0] - mid) < half) & (p[:, 1] > low) & (p[:, 1] < top - .1))[0]; col = c0[f0]; spot = uv[f0[np.abs(col - np.percentile(col, 35, axis=0)).sum(1).argmin()]]
    go = np.zeros((len(g), 4), o.dtype); gw = np.zeros((len(g), 4)); go[:, 0] = [q[0] for q in bones].index('chest'); gw[:, 0] = 1; print('sheet under the tongue: z', Z.min().round(3), Z.max().round(3), 'colour', c0[f0].min(0), 'spot', tint(spot[None], px)[0]); tri = np.vstack([tri, gt + len(p)])
    return np.vstack([p, g]), np.vstack([n0, gn]), np.vstack([uv, np.tile(spot, (len(g), 1))]), tri, np.vstack([o, go]), np.vstack([w, gw])


def flat_eyes(f, p, n):
    """the eyes are painted on a smooth plate: the skin round each one, without the hair lock in front of it, gives a curved surface that the bump is laid onto"""
    for x, y in f.get('eyes', []):
        r = np.hypot((p[:, 0] - x) / .017, (p[:, 1] - y) / .031); q = lambda v: np.stack([np.ones(len(v)), v[:, 0] - x, v[:, 1] - y, (v[:, 0] - x) ** 2, (v[:, 1] - y) ** 2, (v[:, 0] - x) * (v[:, 1] - y)], 1)
        ring = (p[:, 2] < -.10) & (r > 1.25) & (r < 3) & (n[:, 2] < -.5); w = (p[ring, 1] < y + .02) * 1. + .05
        for _ in range(20): c = np.linalg.lstsq(q(p[ring]) * w[:, None], p[ring, 2] * w, rcond=None)[0]; e = p[ring, 2] - q(p[ring]) @ c; w = 1 / (1 + (e / .0015) ** 2)
        z = q(p) @ c; t = np.clip((1.75 - r) / .5, 0, 1) * (np.abs(p[:, 2] - z) < .02) * (p[:, 2] < -.05) * (n[:, 2] < .3); t = (t * t * (3 - 2 * t))[:, None]
        dx, dy = p[:, 0] - x, p[:, 1] - y; m = np.stack([c[1] + 2 * c[3] * dx + c[5] * dy, c[2] + 2 * c[4] * dy + c[5] * dx, -np.ones(len(p))], 1); m /= np.linalg.norm(m, axis=1, keepdims=True)
        n = n * (1 - t) + m * t; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; p[:, 2] += (z - p[:, 2]) * t[:, 0]
    return p, n


def tint(uv, px):
    return px[(uv[:, 1] * (px.shape[0] - 1)).astype(int).clip(0, px.shape[0] - 1), (uv[:, 0] * (px.shape[1] - 1)).astype(int).clip(0, px.shape[1] - 1)].astype(int)


def lining(f, bones, p, n, uv, tri, o, w, px):
    """a plain band just inside the scarf, so that no gap shows where an ear or a sleeve was lifted off it"""
    c = tint(uv, px); lo, hi = f['ring'][0] + .02, f['ring'][1] - .025; k = np.where((c[:, 2] < .42 * c[:, 0]) & (p[:, 1] > lo) & (p[:, 1] < hi))[0]; mid = np.array([np.mean([p[k, 0].min(), p[k, 0].max()]), np.mean([p[k, 2].min(), p[k, 2].max()])]); d = p[k][:, [0, 2]] - mid; a, r = np.arctan2(d[:, 1], d[:, 0]), np.hypot(*d.T); spot = uv[k][np.abs(c[k] - np.median(c[k], 0)).sum(1).argmin()]
    K, Y = 40, np.linspace(lo, hi, 7); A = np.arange(K) / K * 2 * np.pi - np.pi; R = np.array([[np.percentile(v, 60) if len(v := r[(np.cos(a - x) > .96) & (np.abs(p[k, 1] - y) < .016)]) > 3 else np.nan for x in A] for y in Y]); R = np.where(np.isnan(R), np.nanmedian(R, 1)[:, None], R); R = np.minimum(R, np.nanmedian(R) * 1.2); R = ndimage.gaussian_filter1d(R, 1.5, axis=1, mode='wrap') - .011
    q = np.array([[mid[0] + R[j, i] * np.cos(x), y, mid[1] + R[j, i] * np.sin(x)] for j, y in enumerate(Y) for i, x in enumerate(A)]); m = np.array([[np.cos(x), 0, np.sin(x)] for _ in Y for x in A]); t = np.array([[j * K + i, (j + 1) * K + i, j * K + (i + 1) % K, j * K + (i + 1) % K, (j + 1) * K + i, (j + 1) * K + (i + 1) % K] for j in range(len(Y) - 1) for i in range(K)]).reshape(-1, 3)
    oo, ww = np.zeros((len(q), 4), o.dtype), np.zeros((len(q), 4)); ids = [b[0] for b in bones]; up = np.clip((q[:, 1] - .47) / .09, 0, 1) * .45; oo[:, 0] = ids.index('chest'); oo[:, 1] = ids.index('head'); ww[:, 0] = 1 - up; ww[:, 1] = up  # it moves as the scarf does
    # a soft rolled hem along the lower and the upper edge, where the drawing's own edge is ragged
    for y, at in ((lo - .024, 0), (hi + .007, 1)):
        rr = np.array([np.percentile(v, 88) if len(v := r[(np.cos(a - x) > .97) & (np.abs(p[k, 1] - np.clip(y, p[k, 1].min(), p[k, 1].max())) < .014)]) > 3 else np.nan for x in A]); rr = np.where(np.isnan(rr), np.nanmedian(rr), rr).clip(None, np.nanmedian(rr) * 1.25); rr = ndimage.gaussian_filter1d(rr, 2, mode='wrap') - (.008 - .006 * at); M = 8; B = np.arange(M) / M * 2 * np.pi
        v = np.array([[mid[0] + (rr[i] + .0075 * np.cos(z)) * np.cos(x), y + (.0125 + .001 * at) * np.sin(z), mid[1] + (rr[i] + .0075 * np.cos(z)) * np.sin(x)] for z in B for i, x in enumerate(A)]); vn = np.array([[np.cos(z) * np.cos(x), np.sin(z), np.cos(z) * np.sin(x)] for z in B for x in A]); vt = np.array([[j * K + i, (j + 1) % M * K + i, j * K + (i + 1) % K, j * K + (i + 1) % K, (j + 1) % M * K + i, (j + 1) % M * K + (i + 1) % K] for j in range(M) for i in range(K)]).reshape(-1, 3)
        u = .45 * at; vw = np.tile([1 - u, u, 0, 0], (len(v), 1)); vo = np.zeros((len(v), 4), o.dtype); vo[:, 0], vo[:, 1] = ids.index('chest'), ids.index('head'); t = np.vstack([t, vt + len(q)]); q, m, oo, ww = np.vstack([q, v]), np.vstack([m, vn]), np.vstack([oo, vo]), np.vstack([ww, vw])
    # and inside that a white neck from the chest into the head, for the gaps above and below the scarf
    H = np.linspace(.39, .60, 9); white = uv[np.where((np.abs(p[:, 1] - .36) < .03) & (c.min(1) > np.percentile(c[np.abs(p[:, 1] - .36) < .03].min(1), 70)))[0][0]]; g = np.nanmedian(R) * .86; e = np.array([[mid[0] + g * np.cos(x), y, mid[1] + g * np.sin(x)] for y in H for x in A]); en = np.array([[np.cos(x), 0, np.sin(x)] for _ in H for x in A]); et = np.vstack([t[:2 * K] + j * K for j in range(len(H) - 1)])
    eo, ew = np.zeros((len(e), 4), o.dtype), np.zeros((len(e), 4)); eo[:, 0], eo[:, 1] = ids.index('chest'), ids.index('head'); h = np.clip((e[:, 1] - .50) / .10, 0, 1); ew[:, 0], ew[:, 1] = 1 - h, h; a, b = len(p), len(p) + len(q)
    return np.vstack([p, q, e]), np.vstack([n, m, en]), np.vstack([uv, np.tile(spot, (len(q), 1)), np.tile(white, (len(e), 1))]), np.vstack([tri, t + a, et + b]), np.vstack([o, oo, eo]), np.vstack([w, ww, ew]), a


def repaint(p, uv, tri, px):
    """the scarf's pattern is drawn again all the way round: beside the ears and behind the head the generator had smeared it"""
    from PIL import ImageDraw
    W, H, n, y0, y1 = 4096, 420, 12, .41, .565; im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im); Y = lambda y: (y1 - y) / (y1 - y0) * H
    leaf = lambda x, y, dx, dy, t: d.polygon([(x, y + t), (x + dx * .45 + dy * .12, y + dy * .45 + t * 1.25), (x + dx, y + dy), (x + dx * .45, y + dy * .55 - t * 1.05), (x, y - t * .6)], 255)
    for i in range(n):
        x = (i + .5) * W / n; d.rounded_rectangle([x - 6, Y(.530), x + 6, Y(.452)], 6, 255); d.ellipse([x - 11, Y(.541), x + 11, Y(.518)], 255)
        for y, l, up in ((.469, 62, 44), (.485, 68, 50), (.501, 54, 46), (.516, 34, 36)):
            for e in (-1, 1): leaf(x, Y(y), e * l, -up, 13)
    d.rectangle([0, Y(.4375), W, Y(.4315)], 255); pat = ndimage.gaussian_filter(np.asarray(im) / 255., 1.2); px = px.copy(); S = px.shape[0]; c = tint(uv, px)[np.unique(tri)]; red = np.median(c[c[:, 2] < .42 * c[:, 0]], 0); lum = ndimage.gaussian_filter(px.mean(2), 9); done = np.zeros(px.shape[:2], bool); new = np.zeros(px.shape)
    for Z, X, inside, P in texels(p, uv, tri, px):
        ok = inside | ~done[Z, X]; Z, X, P = Z[ok], X[ok], P[ok]; a = np.arctan2(P[:, 0], -(P[:, 2] + .027)) / (2 * np.pi) + .5 + .5 / n; u = (a * W).astype(int) % W; v = ((y1 - P[:, 1]) / (y1 - y0) * H).astype(int).clip(0, H - 1); g = pat[v, u][:, None]; new[Z, X] = red * (1 - g) + np.array([247, 222, 200]) * g; done[Z[inside[ok]], X[inside[ok]]] = True
    m = new.sum(2) > 0; px[m] = new[m].clip(0, 255).astype(np.uint8); print('scarf repainted:', len(tri), 'faces,', m.sum(), 'texels'); return px


def ears(f, bones, p, uv, px, tri, o, w):
    """an ear bends only its own skin, from its root on; the head and the face never follow it"""
    ids = [q[0] for q in bones]; W = np.zeros((len(p), len(bones))); np.put_along_axis(W, o, w, 1); h = ids.index('head'); c = tint(uv, px); orange = (p[:, 1] < .56) & (c[:, 2] < .42 * c[:, 0])
    for e in ('earR', 'earL'):
        k = ids.index(e); W[:, h] += W[:, k]; W[:, k] = 0; m, far, t = lobe(p, tri, bones[k][2], bones[k][3], *f['ear'][:2], stop=(np.hypot(p[:, 0], p[:, 2] + .02) < f['ear'][3]) & (p[:, 1] < .55) | (p[:, 1] < .488) | orange); assert .01 < m.mean() < .12, (e, m.mean()); mt = m[tri]; off = (mt.any(1) & ~mt.all(1)) & (t[tri].min(1) > f['ear'][1]); tri = tri[~off]; print('  loose from the scarf:', off.sum()); u = np.clip(far / f['ear'][2], 0, 1) * m; u = u * u * (3 - 2 * u); W[:, k] = u; W[:, h] *= 1 - u; W[:, [i for i in range(len(ids)) if i not in (h, k)]] *= (1 - u)[:, None]
    o = np.argsort(-W, 1)[:, :4]; return o, np.take_along_axis(W, o, 1), tri


def clip(p, n, uv, o, w, tri, v):
    """cut the faces along the line where v is 0 and keep the side above it: the edge is smooth instead of following the triangles. Returns the edges of the cut too"""
    v = np.where(np.abs(v) < 1e-7, 1e-7, v); W = np.zeros((len(p), o.max() + 1)); np.add.at(W, (np.arange(len(p))[:, None], o), w); s = v[tri] > 0; c = s.sum(1); out = [tri[c == 3]]; P, N, U, Q = [p], [n], [uv], [W]; cut = []; m = len(p)
    for k in (1, 2):  # one corner in, or two
        t = tri[c == k]; i = (s[c == k] == (k == 1)).argmax(1); r = np.arange(len(t)); a, b, d = (t[r, (i + j) % 3] for j in range(3)); e = []
        for q in (b, d):
            g = (v[a] / (v[a] - v[q]))[:, None]; P.append(p[a] + (p[q] - p[a]) * g); N.append(n[a] + (n[q] - n[a]) * g); U.append(uv[a] + (uv[q] - uv[a]) * g); Q.append(W[a] + (W[q] - W[a]) * g); e.append(m + r); m += len(t)
        if k == 1: out.append(np.stack([a, *e], 1)); cut.append(np.stack(e, 1))
        else: out += [np.stack([e[0], b, d], 1), np.stack([e[0], d, e[1]], 1)]; cut.append(np.stack(e[::-1], 1))
    N = np.vstack(N); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); W = np.vstack(Q); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); return np.vstack(P), N, np.vstack(U), o, w / w.sum(1, keepdims=True), np.vstack(out), np.vstack(cut)


def texels(p, uv, tri, px, wide=1.6):
    """for every face, the pixels of the picture it is painted from, whether they lie inside it, and where on the figure each one is"""
    S = np.array([px.shape[1], px.shape[0]]) - 1
    for t in tri:
        q = uv[t] * S; lo, hi = np.floor(q.min(0)).astype(int) - 2, np.ceil(q.max(0)).astype(int) + 3; X, Z = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); m = np.array([q[1] - q[0], q[2] - q[0]]).T; D = np.linalg.det(m)
        if abs(D) < 1e-6: continue
        b = np.einsum('ij,jhw->ihw', np.linalg.inv(m), np.stack([X - q[0, 0], Z - q[0, 1]])); pad = wide * np.abs(q - q.mean(0)).max() / abs(D) + .01; ok = (b[0] > -pad) & (b[1] > -pad) & (b.sum(0) < 1 + pad) & (X >= 0) & (Z >= 0) & (X <= S[0]) & (Z <= S[1])
        yield Z[ok], X[ok], ((b[0] >= 0) & (b[1] >= 0) & (b.sum(0) <= 1))[ok], p[t[0]] + b[0][ok][:, None] * (p[t[1]] - p[t[0]]) + b[1][ok][:, None] * (p[t[2]] - p[t[0]])


def sleek(p, n, uv, tri, px, o, bones, low, rounds=14):
    """calms the small twists of hair high on the back of the head: seen from the game's camera they read as a second face"""
    c = px[(uv[:, 1] * (px.shape[0] - 1)).astype(int).clip(0, px.shape[0] - 1), (uv[:, 0] * (px.shape[1] - 1)).astype(int).clip(0, px.shape[1] - 1)].astype(float)
    k = np.clip((p[:, 1] - low) / .05, 0, 1) * np.clip((p[:, 2] + .01) / .05, 0, 1) * (o[:, 0] == [q[0] for q in bones].index('head')) * (c[:, 2] > .62 * c[:, 0])
    u, inv = np.unique(np.round(p, 5), axis=0, return_inverse=True); inv = inv.ravel(); K = np.ones(len(u)); np.minimum.at(K, inv, k); P, Nn = np.zeros((len(u), 3)), np.zeros((len(u), 3)); P[inv] = p; Nn[inv] = n
    e = np.unique(np.sort(inv[np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])], 1), axis=0); e = e[e[:, 0] != e[:, 1]]
    def mean(a): m, w = np.zeros_like(a), np.zeros(len(a)); np.add.at(m, e[:, 0], a[e[:, 1]]); np.add.at(m, e[:, 1], a[e[:, 0]]); np.add.at(w, e[:, 0], 1); np.add.at(w, e[:, 1], 1); return m / np.maximum(w, 1)[:, None]
    for _ in range(rounds): P += (mean(P) - P) * .6 * K[:, None]; Nn += (mean(Nn) - Nn) * .8 * K[:, None]
    Nn /= np.maximum(np.linalg.norm(Nn, axis=1), 1e-6)[:, None]; print('sleek', int((K > .5).sum())); return P[inv], Nn[inv]


def crease(p, n, uv, tri, px, reach, force=1., rays=40, calm=None):
    """paints soft shade into folds and under overhangs: how much of what lies within reach blocks the view from each point. Shade gets warmer and more violet, not grey"""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    tree = BVHTree.FromPolygons(p.tolist(), tri.tolist()); r = np.random.default_rng(3); u, first, inv = np.unique(np.round(p, 5), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); a = np.zeros(len(u))
    k = np.arange(rays) + .5; el, az = np.sqrt(1 - k / rays), k * 2.39996; D = np.stack([np.cos(az) * np.sqrt(1 - el ** 2), np.sin(az) * np.sqrt(1 - el ** 2), el], 1)
    for q, i in enumerate(first):
        if np.linalg.norm(n[i]) < .1: a[q] = 1; continue
        N = n[i] / np.linalg.norm(n[i]); t = np.cross(N, [0, 0, 1.] if abs(N[2]) < .9 else [1., 0, 0]); t /= np.linalg.norm(t); b = np.cross(N, t); o = Vector(p[i] + N * reach * .02); s = 0.
        for d in D @ np.array([t, b, N]):
            h = tree.ray_cast(o, Vector(d), reach)[3]
            if h is not None: s += 1 - h / reach
        a[q] = 1 - s / rays
    if calm: k = np.clip((u[:, 1] - calm[0]) / .04, 0, 1) * calm[1]; a = a * (1 - k) + np.quantile(a, .8) * k  # less of it above a given height, where locks of hair could read as a face
    e = inv[np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])]
    for _ in range(2): m, c = a.copy(), np.ones(len(a)); np.add.at(m, e[:, 0], a[e[:, 1]]); np.add.at(m, e[:, 1], a[e[:, 0]]); np.add.at(c, e[:, 0], 1); np.add.at(c, e[:, 1], 1); a = m / c
    a = np.clip(a / np.quantile(a, .8), .12, 1.12)[inv]; out = px.astype(np.float32); gain = np.ones(px.shape[:2] + (1,), np.float32); seen = np.zeros(px.shape[:2], bool)
    for (Z, X, ok, P3), t in zip(texels(np.column_stack([a, a, a]), uv, tri, px), [t for t in tri if abs(np.linalg.det((uv[t][1:] - uv[t][0]) * (px.shape[1] - 1))) >= 1e-6]):
        v = np.clip(P3[:, 0], .12, 1.12); w = ok | ~seen[Z, X]; gain[Z[w], X[w], 0] = v[w]; seen[Z[ok], X[ok]] = True
    return np.clip(out * gain ** (np.array([.62, 1.10, .80], np.float32) * force), 0, 255).astype(np.uint8)


def held(f, bones, p, n, uv, px, tri, o, w):
    """arms modelled raised in front of the chest: the closed hand moves as one piece, and the sleeve follows it less and less toward the elbow. How far is
    walked along the skin, so the scarf right behind the hand stays where it is"""
    ids = [q[0] for q in bones]; W = np.zeros((len(p), len(bones))); np.put_along_axis(W, o, w, 1); near, far, sleeve = f['held']; U, R, fist = np.zeros(len(p)), np.full(len(p), 9.), np.zeros(len(p), bool)
    for s in 'RL':
        k = ids.index('fore' + s); m, walk, _ = lobe(p, tri, *bones[k][2:], 0, .1, (near, far)); assert .01 < m.mean() < .1, (s, m.mean()); a, b = bones[k][2:]; r = np.linalg.norm(p - a - (b - a) * np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)[:, None], axis=1); u = np.where(m, 1, (1 - np.clip(walk / sleeve, 0, 1))); u = u * u * (3 - 2 * u); W *= (1 - u)[:, None]; W[:, k] = u; U = np.maximum(U, u); fist |= m; R = np.minimum(R, np.where(m, 0, r))
    # only the head and the two fists are used: her body and scarf stay those of the other figure, and the game draws the sleeves between them (js/paina.js)
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); c = tint(uv, px).astype(float); ear = W[:, [i for i, q in enumerate(ids) if q[:3] == 'ear']].sum(1); top = W[:, ids.index('head')] + ear; pink = c[:, 1] < .74 * c[:, 0]; parts = []
    for s in 'RL':  # each fist ends in one straight cut where its pink skin ends
        a, b = bones[ids.index('fore' + s)][2:]; d = (b - a) / np.linalg.norm(b - a); m = fist & (W[:, ids.index('fore' + s)] > .99); t = (p - a) @ d; parts.append((tri[m[tri].all(1)], t - np.percentile(t[m & pink], 2)))
    skin = (top[tri].min(1) > .3) & (U[tri].max(1) < .01); plain = (ear < .3) & (p[:, 1] > .60) & (p[:, 1] < .72) & (p[:, 2] < -.05) & (top > .9); white = np.median(c[plain & (c.min(1) > np.percentile(c[plain].min(1), 40))], 0)
    edge = np.where(ear > .3, .05, p[:, 1] - f['chin']); edge = np.where(p[:, 1] < f['chin'] + .035, np.minimum(edge, (c[:, 2] / np.maximum(c[:, 0], 1) - .42) * .1), edge); parts.append((tri[skin], edge)); px = px.copy().astype(float); old = px.copy()
    for Z, X, inside, P in texels(p, uv, tri[skin & (ear[tri].max(1) < .3) & (p[tri][:, :, 1].min(1) < f['chin'] + .10)], old):  # the shadow painted under her chin belongs to the drawing's scarf
        g = np.clip((P[:, 1] - f['chin'] - .045) / .05, 0, 1); g = (g * g * (3 - 2 * g))[:, None]; px[Z, X] = old[Z, X] * g + white * (1 - g)
    # below the cheeks the jaw draws in, so that it ends inside the scarf instead of lying over its edge
    jaw = np.clip((p[:, 1] - f['chin'] + .01) / .075, 0, 1); jaw = 1 - .28 * (1 - np.sin(jaw * np.pi / 2)) * (1 - np.clip(ear * 3, 0, 1)); jaw = np.where(top > .3, jaw, 1); p = p.copy(); p[:, 0] *= jaw; p[:, 2] = (p[:, 2] + .03) * jaw - .03; n = n - (np.where((jaw < .999)[:, None], [0, 1, 0], 0) * ((1 - jaw) * 3)[:, None]); n /= np.linalg.norm(n, axis=1, keepdims=True)
    out = [[], [], [], [], [], []]; m = 0
    for k, (T, v) in enumerate(parts):
        _, same = np.unique(np.round(p * 20000).astype(int), axis=0, return_inverse=True); same = same.ravel(); T = T[v[T].max(1) > 0]; t = same[T]; g = sparse.coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(same.max() + 1,) * 2); _, lab = sparse.csgraph.connected_components(g, directed=False); size = np.bincount(lab[t[:, 0]]); T = T[size[lab[t[:, 0]]] >= (150 if k == 2 else size.max())]; q = list(clip(p, n, uv, o, w, T, v)); print('part', k, len(q[5]), 'faces, cut of', len(q[6]))
        if k == 2:  # under the chin a shallow bowl of plain skin closes the head
            e = q[6]; e = e[np.abs(q[0][e][:, :, 1] - f['chin']).max(1) < .03]; r0 = q[0][e]; mid = np.array([0, 0, np.mean([r0[:, :, 2].min(), r0[:, :, 2].max()])]); spot = uv[np.where(plain)[0][np.abs(c[plain] - white).sum(1).argmin()]]; K = 7
            for j in range(K):
                R = [r0 + (mid - r0) * [1, 0, 1] * x - [0, .058 * np.sqrt(1 - (1 - x) ** 2), 0] for x in (j / K, (j + 1) / K)]; A = np.stack([R[0][:, 0], R[1][:, 0], R[0][:, 1], R[0][:, 1], R[1][:, 0], R[1][:, 1]], 1).reshape(-1, 3); N = (A - mid - [0, f['chin'] + .02, 0]) * [1, 4, 1]; N /= np.linalg.norm(N, axis=1, keepdims=True); L = len(q[0]); I = np.arange(len(A)).reshape(-1, 3)
                h = np.zeros((len(A), 4), o.dtype); h[:, 0] = ids.index('head'); q[0], q[1], q[2], q[3], q[4] = np.vstack([q[0], A]), np.vstack([q[1], N]), np.vstack([q[2], np.tile(spot, (len(A), 1))]), np.vstack([q[3], h]), np.vstack([q[4], np.eye(1, 4).repeat(len(A), 0)]); fl = np.einsum('ij,ij->i', np.cross(A[I[:, 1]] - A[I[:, 0]], A[I[:, 2]] - A[I[:, 0]]), N[I[:, 0]]) < 0; I[fl] = I[fl][:, ::-1]; q[5] = np.vstack([q[5], I + L])
        for x, y in zip(out[:5], q): x.append(y)
        out[5].append(q[5] + m); m += len(q[0])
    return (*(np.vstack(x) for x in out), px.clip(0, 255).astype('u1'))


def arms(f, bones, plain):
    """the arms of the first model, cut off at the shoulder and given a round end that sits inside the body; they bend at the shoulder, the elbow and the wrist"""
    p, n, uv, tri, px = load(os.path.join(ROOT, 'tools/models3d', f['arms']), 90000); g, lo = solid(p, tri); own = {q[0]: q for q in place(f, p, g, lo)}; ids = [q[0] for q in bones]; out = []
    c = px[(uv[:, 1] * (px.shape[0] - 1)).astype(int).clip(0, px.shape[0] - 1), (uv[:, 0] * (px.shape[1] - 1)).astype(int).clip(0, px.shape[1] - 1)].astype(int); red = c[:, 1] < .74 * c[:, 0]
    for b in ('arm', 'fore', 'hand', 'grip'):  # their joints lie where the arms are, and the left arm is the right one mirrored
        q = own[b + 'R']; bones[ids.index(b + 'R')] = q; bones[ids.index(b + 'L')] = (b + 'L', bones[ids.index(b + 'L')][1], q[2] * [-1, 1, 1], q[3] * [-1, 1, 1])
    for s in 'R':
        A, F, H, Q = (own[b + s] for b in ('arm', 'fore', 'hand', 'grip')); a, b = A[2], Q[3]; m, _, t = lobe(p, tri, a, b, *f['cut']); assert m.mean() < .12, (s, m.mean())
        d = (b - a) / np.linalg.norm(b - a); T = tri[m[tri].all(1)]; hand = red[T].sum(1) >= 2; hand &= t[T].mean(1) > .10
        P, N, C, I = p[T].reshape(-1, 3), n[T].reshape(-1, 3), np.repeat(hand, 3), np.arange(len(T) * 3).reshape(-1, 3)
        _, same = np.unique(np.round(p * 20000).astype(int), axis=0, return_inverse=True); same = same.ravel(); R = same[T]; e = np.concatenate([R[:, [0, 1]], R[:, [1, 2]], R[:, [2, 0]]]); v = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); have = set(map(tuple, e)); rim = np.array([v[k] for k, (x, y) in enumerate(e) if (y, x) not in have and x != y]); cut = t[rim].max(); print('arm', s, 'cut', round(float(cut), 3), m.sum(), 'vertices, rim of', len(rim))
        ax = lambda q: a + d * ((q - a) @ d)[..., None]; r0 = p[rim] - ax(p[rim]); u0 = r0 / np.linalg.norm(r0, axis=-1, keepdims=True); L0 = np.linalg.norm(r0, axis=-1, keepdims=True); t1 = t[rim][..., None]; rings = [p[rim]]; nn = [n[rim]]
        for k in range(1, 9):  # from the cut a sleeve that widens toward the shoulder, then a half ball
            g = k / 8; at = t1 * (1 - g) + g * -.045; rr = np.where(at > 0, L0 + (f['shoulder'] - L0) * np.clip(1 - at / cut, 0, 1), f['shoulder'] * np.sqrt(np.clip(1 - (at / .0451) ** 2, 0, 1))); rings.append(a + d * at + u0 * rr); nn.append(u0 * np.clip(rr / f['shoulder'], .02, 1) + d * np.minimum(at, 0) / .045)
        for k in range(8): q = np.stack([rings[k][:, 0], rings[k + 1][:, 1], rings[k][:, 1], rings[k][:, 0], rings[k + 1][:, 0], rings[k + 1][:, 1]], 1); z = np.stack([nn[k][:, 0], nn[k + 1][:, 1], nn[k][:, 1], nn[k][:, 0], nn[k + 1][:, 0], nn[k + 1][:, 1]], 1); I = np.vstack([I, np.arange(len(q) * 6).reshape(-1, 3) + len(P)]); P = np.vstack([P, q.reshape(-1, 3)]); N = np.vstack([N, z.reshape(-1, 3)]); C = np.concatenate([C, np.zeros(len(q) * 6, bool)])
        # a soft rolled cuff over the line where the sleeve ends
        tc = np.percentile((P[C] - a) @ d, 4); ring = np.abs((P - a) @ d - tc) < .012; e1 = np.cross(d, [0, 0, 1]); e1 /= np.linalg.norm(e1); e2 = np.cross(d, e1); mid = P[ring].mean(0); mid = mid - d * ((mid - a) @ d - tc)
        ang = np.arctan2((P[ring] - mid) @ e2, (P[ring] - mid) @ e1); rad = np.linalg.norm(P[ring] - mid - d * ((P[ring] - mid) @ d)[:, None], axis=1); K, M = 24, 10; big = np.array([np.max(rad * (np.cos(ang - x) > .85)) for x in np.arange(K) / K * 2 * np.pi]); big = ndimage.gaussian_filter1d(big, 2, mode='wrap'); V = []; VN = []
        for i in range(K):
            x = i / K * 2 * np.pi; u = e1 * np.cos(x) + e2 * np.sin(x)
            for j in range(M): y = j / M * 2 * np.pi; m_ = u * np.cos(y) + d * np.sin(y); V.append(mid + u * (big[i] - .001) + (u * np.cos(y) * .0105 + d * np.sin(y) * .0165)); VN.append(m_)
        q = np.array([[i * M + j, (i + 1) % K * M + j, i * M + (j + 1) % M, i * M + (j + 1) % M, (i + 1) % K * M + j, (i + 1) % K * M + (j + 1) % M] for i in range(K) for j in range(M)]).reshape(-1, 3); w0 = np.cross(np.array(V)[q[0, 1]] - np.array(V)[q[0, 0]], np.array(V)[q[0, 2]] - np.array(V)[q[0, 0]]) @ VN[q[0, 0]]; q = q if w0 > 0 else q[:, ::-1]
        I = np.vstack([I, q + len(P)]); P = np.vstack([P, V]); N = np.vstack([N, VN]); C = np.concatenate([C, np.zeros(len(V), bool)])
        N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9); tt = (P - a) @ d; te, tw, tg = ((q[2] - a) @ d for q in (F, H, Q)); S = lambda x, y: (lambda u: u * u * (3 - 2 * u))(np.clip((tt - x) / (y - x), 0, 1)); e1, e2, e3 = S(te - .030, te + .030), S(tw - .012, tw + .016), S(tg - .010, tg + .020)
        W = np.zeros((len(P), len(bones))); W[:, ids.index('arm' + s)] = 1 - e1; W[:, ids.index('fore' + s)] = e1 * (1 - e2); W[:, ids.index('hand' + s)] = e1 * e2 * (1 - e3); W[:, ids.index('grip' + s)] = e1 * e2 * e3
        key = np.round(np.concatenate([P * 30000, C[:, None]], 1)).astype(int); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); o = np.argsort(-W, 1)[:, :4]; nx = np.zeros((len(first), 3)); np.add.at(nx, inv.ravel(), N); nx /= np.linalg.norm(nx, axis=1, keepdims=True) + 1e-9
        I = inv.ravel()[I]; I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]; out.append((P[first], nx, np.where(C[first][:, None], plain[2:], plain[:2]), I, o[first], np.take_along_axis(W, o, 1)[first]))
    P, N, U, I, o, w = out[0]; other = np.arange(len(bones))
    for b in ('arm', 'fore', 'hand', 'grip'): other[ids.index(b + 'R')] = ids.index(b + 'L')
    return out + [(P * [-1, 1, 1], N * [-1, 1, 1], U, I[:, ::-1], other[o], w)]


def main():
    figs = json.load(open(os.path.join(ROOT, 'tools/blender/figures.json'))); want = [a for a in sys.argv[1:] if a in figs] or list(figs)
    for k in want:
        f = figs[k]; src = os.path.join(ROOT, 'tools/models3d', f.get('glb', k + '.glb'))
        if not os.path.exists(src): print(k, 'no model yet'); continue
        p, n, uv, tri, px = load(src, f['tris'], not f.get('clean')); g, lo = solid(p, tri); bones = place(f, p, g, lo); body = [i for i, q in enumerate(bones) if not (('arms' in f or 'held' in f) and q[0][:3] in ('arm', 'for', 'han', 'gri'))]
        o, w = weights(p, g, lo, [bones[i] for i in body], f.get('soft', 4), f.get('reach', {}), f.get('under', {}), f.get('fade', .015)); o = np.array(body)[o]; o, w = smooth(tri, p, o, w, len(bones), f.get('smooth', 4)); spot = None
        if 'neck' in f: o, w = neck(f, bones, p, o, w)
        if 'stiff' in f: o, w = stiff(f, bones, p, o, w)
        for q in f.get('strapped', []): o, w = strapped(q, bones, p, uv, px, tri, o, w)
        if 'tongue' in f: p, n, uv, tri, o, w = tongue(f, bones, p, n, uv, px, tri, o, w)
        if 'ear' in f: o, w, tri = ears(f, bones, p, uv, px, tri, o, w)
        if 'held' in f: p, n, uv, o, w, tri, px = held(f, bones, p, n, uv, px, tri, o, w)
        p, n = flat_eyes(f, p, n)
        if 'arms' in f:
            at = lambda m: px[(uv[m][:, 1] * (px.shape[0] - 1)).astype(int).clip(0, px.shape[0] - 1), (uv[m][:, 0] * (px.shape[1] - 1)).astype(int).clip(0, px.shape[1] - 1)].astype(int)
            chest, low = np.where((p[:, 1] > .2) & (p[:, 1] < .38) & (p[:, 2] < -.05))[0], np.where(p[:, 1] < .06)[0]; c = at(chest)  # places on the picture with the plain colour of the fur and of the skin
            spot = [*uv[chest][np.abs(c - np.median(c, 0)).sum(1).argmin()], *uv[low][np.abs(at(low) - [240, 152, 146]).sum(1).argmin()]]
            for q in arms(f, bones, np.array(spot)): tri = np.vstack([tri, q[3] + len(p)]); p, n, uv, o, w = (np.vstack([x, y]) for x, y in zip((p, n, uv, o, w), (q[0], q[1], q[2], q[4], q[5])))
            spot = [round(float(v), 4) for v in spot]
        ring = 0
        if 'ring' in f: c = tint(uv, px); sc = (c[:, 2] < .5 * c[:, 0]) & (p[:, 1] > .40) & (p[:, 1] < .57) | (p[:, 1] > f['ring'][0]) & (p[:, 1] < f['ring'][1] - .025) & np.isin(o[:, 0], [i for i, q in enumerate(bones) if q[0] in ('chest', 'head')]); o[sc] = 0; w[sc] = 0; o[sc, 0] = [q[0] for q in bones].index('chest'); w[sc, 0] = 1; ch, hd = (([q[0] for q in bones].index(q)) for q in ('chest', 'head')); up = np.clip((p[sc, 1] - .47) / .09, 0, 1) * .45; o[sc, 1] = hd; w[sc, 1] = up; w[sc, 0] = 1 - up; tri = tri[~(sc[tri].any(1) & ((o[tri, 0] == hd) & ~sc[tri]).any(1))]; px = repaint(p, uv, tri[sc[tri].all(1)], px)  # the scarf is one piece: it goes with the chest, its upper edge halfway with the chin; the skin that tied it to the chin is cut, a cap in the game closes the head
        if 'ring' in f: p, n, uv, tri, o, w, first = lining(f, bones, p, n, uv, tri, o, w, px)
        if 'ring' in f: c = tint(uv, px); hem = c[:, 2] < .42 * c[:, 0]; y = p[tri][:, :, 1]; r = ((y.mean(1) > f['ring'][0]) & (y.mean(1) < f['ring'][1]) | (y.mean(1) > f['ring'][0] - .035) & (y.mean(1) < .5) & hem[tri].all(1)) & (np.isin(o[:, 0], [i for i, q in enumerate(bones) if q[0] in ('chest', 'head')])[tri].all(1)) & ((y.mean(1) < .50) | sc[tri.clip(0, len(sc) - 1)].all(1)) | (tri.min(1) >= first) | np.isin(o[:, 0], [i for i, q in enumerate(bones) if q[0] in ('hips', 'chest', 'tail') or q[0][:3] in ('leg', 'foo')])[tri].all(1); tri = np.concatenate([tri[r], tri[~r]]); ring = int(r.sum())  # body and scarf come first, so that they can be drawn without head and arms
        used, tri = np.unique(tri, return_inverse=True); tri = tri.reshape(-1, 3); p, n, uv, o, w = (x[used] for x in (p, n, uv, o, w))
        W = np.floor(w * 255 + .5).astype(int); W[:, 0] += 255 - W.sum(1); s = np.abs(p).max(); b = lambda a: base64.b64encode(a.tobytes()).decode(); ids = {q[0]: i for i, q in enumerate(bones)}
        json.dump({**({'sleeve': spot} if spot else {}), **({'ring': ring * 3} if ring else {}), 's': float(s), 'p': b(np.round(p / s * 32767).astype('<i2')), 'n': b(np.round(np.clip(n, -1, 1) * 127).astype('i1')), 'uv': b(np.round(np.clip(uv, 0, 1) * 65535).astype('<u2')),
                   'j': b(o.astype('u1')), 'w': b(W.astype('u1')), 'i': b(tri.astype('<u2' if len(p) < 65536 else '<u4')), 'wide': len(p) >= 65536,
                   'bones': [[q[0], ids.get(q[1], -1), *[round(float(v), 4) for v in (*q[2], *q[3])]] for q in bones]}, open(os.path.join(ROOT, f'a/fig_{k}.json'), 'w'), separators=(',', ':'))
        if f.get('sleek'): p, n = sleek(p, n, uv, tri, px, o, bones, f['sleek'])
        if f.get('crease'): px = crease(p, n, uv, tri, px, f['crease'], f.get('force', 1), calm=f.get('calm'))
        im = Image.fromarray(px); im.resize((f['tex'],) * 2, Image.LANCZOS).save(os.path.join(ROOT, f'a/fig_{k}.jpg'), quality=88)
        print(k, len(p), 'vertices', len(tri), 'triangles', os.path.getsize(os.path.join(ROOT, f'a/fig_{k}.json')) // 1024, 'KB', {q[0]: [round(float(v), 2) for v in q[2]] for q in bones})


if __name__ == "__main__": main()
