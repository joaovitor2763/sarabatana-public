"""A figure from the Tripo generator, made ready for tools/blender/rig.py, and given back its fine shading afterwards.

  python3 tools/natal/3d/glb2fig.py prep   in.glb name [faces]   turns it to face -Y, thins it and writes tools/models3d/<name>.glb
  python3 tools/blender/rig.py name
  python3 tools/natal/3d/glb2fig.py arm    in.glb name faces tall grip [light]   what it holds, coloured at its corners: tall as a share of the figure, grip how far up the hand closes, light how much brighter than painted
  python3 tools/natal/3d/glb2fig.py finish in.glb name [share]   normals of the full model on the thin one, and the mesh for afar (share of the faces)

The generator's figure looks along +X. The thin model has a few thousand faces where the full one has half a million, so light that
follows the thin faces turns fur into paper: every corner takes the normal of the full model at the same place instead.
"""
import base64, json, os, subprocess, sys
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
FIG = lambda k: os.path.join(ROOT, 'a', f'fig_{k}.json')


def full(path):
    import bpy
    from mathutils import Matrix
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(path), merge_vertices=True)
    o = next(x for x in bpy.context.scene.objects if x.type == 'MESH'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    o.data = o.data.copy(); m = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix.Rotation(-np.pi / 2, 4, 'Z') @ m; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return bpy, o


def prep(path, name, faces=70000):
    bpy, o = full(path); n = len(o.data.polygons)
    for x in [x for x in bpy.context.scene.objects if x is not o]: bpy.data.objects.remove(x)
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, int(faces) / n); bpy.ops.object.modifier_apply(modifier='d')
    mat = o.data.materials[0]; T = mat.node_tree; b = next(q for q in T.nodes if q.type == 'BSDF_PRINCIPLED')  # the colour alone: the game has its own light
    for k in ('Normal', 'Roughness', 'Metallic'):
        for l in list(b.inputs[k].links): T.links.remove(l)
    out = os.path.join(ROOT, 'tools/models3d', name + '.glb'); bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='JPEG', export_image_quality=92)
    print(name, n, '->', len(o.data.polygons), 'faces', os.path.getsize(out) // 1024, 'KB')


def finish(path, name, share=.45):
    from scipy.spatial import cKDTree
    _, o = full(path); me = o.data; get = lambda k: (lambda a: (me.vertices.foreach_get(k, a), a.reshape(-1, 3))[1])(np.empty(len(me.vertices) * 3, np.float32))
    G = lambda a: np.stack([-a[:, 0], a[:, 2], a[:, 1]], 1); q, m = G(get('co')), G(get('normal')); lo, hi = q.min(0), q.max(0); q = (q - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) / (hi[1] - lo[1])
    d = json.load(open(FIG(name))); B = lambda k, t: np.frombuffer(base64.b64decode(d[k]), t).reshape(-1, 3); p, n = B('p', '<i2') / 32767 * d['s'], B('n', 'i1') / 127.
    far, i = cKDTree(q).query(p, k=12); w = m[i] * (np.einsum('ijk,ik->ij', m[i], n) > .15)[..., None] / (far[..., None] + .002); s = w.sum(1); l = np.linalg.norm(s, axis=1); ok = l > 1e-6
    calm = np.linalg.norm(m[i].mean(1), axis=1) < .86; _, j = cKDTree(q).query(p[calm], k=200); W = (m[j] * (np.einsum('ijk,ik->ij', m[j], n[calm]) > .3)[..., None]).sum(1) + n[calm]; s[calm] = W / (np.linalg.norm(W, axis=1, keepdims=True) + 1e-9); l[calm] = 1  # weave and fluff finer than the thin mesh: their middle direction
    r = n.copy(); r[ok] = s[ok] / l[ok, None]
    print(name, 'normals taken from the full model:', round(ok.mean() * 100, 1), '%'); d['n'] = base64.b64encode(np.round(r * 127).astype('i1').tobytes()).decode(); d.pop('low', None); json.dump(d, open(FIG(name), 'w'), separators=(',', ':'))
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools/proposals/goblin_light/lighter.py'), FIG(name), FIG(name), str(share)], check=True)


def sawn(p, n, c, t, deep, K=30, rings=11):
    y = p[:, 1].max() - deep; k = np.abs(p[:, 1] - y) < .02; mid = (p[k].min(0) + p[k].max(0)) / 2; r = np.hypot(p[k, 0] - mid[0], p[k, 2] - mid[2]); R = np.percentile(r, 45); A = np.arange(K) / K * 2 * np.pi; wood = np.array([1., .68, .47])
    q, m, h = [], [], []
    for j in range(rings + 1):
        u = j / rings; w = u * R * (1 + .035 * u * np.sin(A * 3 + 1) + .02 * u * np.sin(A * 7)); q.append(np.stack([mid[0] + w * np.cos(A), np.full(K, y + .022 * (1 - u * u) - .006 * (j % 2)), mid[2] + w * np.sin(A)], 1)); m.append(np.stack([.45 * u * np.cos(A), np.ones(K), .45 * u * np.sin(A)], 1)); h.append(np.outer(np.ones(K), wood * (.50 if j % 2 else 1) * (1 - .35 * u ** 4)))
    m = np.vstack(m); a = np.array([j * K + i for j in range(rings) for i in range(K)]); b = np.array([j * K + (i + 1) % K for j in range(rings) for i in range(K)]); print('sawn end: radius', R.round(3), 'of', r.max().round(3))
    return np.vstack([p, *q]), np.vstack([n, m / np.linalg.norm(m, axis=1, keepdims=True)]), np.vstack([c, *h]), np.concatenate([t, (np.concatenate([np.stack([a, b, a + K], 1), np.stack([b, b + K, a + K], 1)]) + len(p)).ravel().astype(t.dtype)])


def arm(path, name, faces, tall, grip, light=1, cap=0):
    """goes into the figure's own file, after finish: no picture of its own, so nothing more in the phone's texture memory.
    cap: how far below its top the hollow end of a club is closed, with the rings of a sawn trunk"""
    bpy, o = full(path); me = o.data; img = next(n.image for n in me.materials[0].node_tree.nodes if n.type == 'BSDF_PRINCIPLED' for n in [n.inputs['Base Color'].links[0].from_node])
    px = np.empty(img.size[0] * img.size[1] * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(img.size[1], img.size[0], 4)[..., :3]
    uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2) % 1; v = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', v)
    col = np.zeros((len(me.vertices), 3)); num = np.zeros(len(me.vertices)); np.add.at(col, v, px[(uv[:, 1] * (img.size[1] - 1)).astype(int), (uv[:, 0] * (img.size[0] - 1)).astype(int)]); np.add.at(num, v, 1); col /= np.maximum(num, 1)[:, None]
    get = lambda m, k: (lambda a: (m.vertices.foreach_get(k, a), a.reshape(-1, 3))[1])(np.empty(len(m.vertices) * 3, np.float32)); q, nq = get(me, 'co').copy(), get(me, 'normal').copy()
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = int(faces) / len(me.polygons); bpy.ops.object.modifier_apply(modifier='d'); me = o.data; me.calc_loop_triangles(); p = get(me, 'co'); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t)
    from scipy.spatial import cKDTree
    _, i = cKDTree(q).query(p, k=6); n = nq[i].mean(1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; c = col[i].mean(1) * float(light); lo, hi = p.min(0), p.max(0); p = (p - [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2] + (hi[2] - lo[2]) * float(grip)]) / (hi[2] - lo[2]) * float(tall)
    G = lambda a: np.stack([-a[:, 0], a[:, 2], a[:, 1]], 1); b = lambda a: base64.b64encode(a.tobytes()).decode(); p, n = G(p), G(n)
    if float(cap): p, n, c, t = sawn(p, n, c, t, float(cap))
    s = float(np.abs(p).max()); f = json.load(open(FIG(name)))
    f['arm'] = {'s': s, 'p': b(np.round(p / s * 32767).astype('<i2')), 'n': b(np.round(n * 127).astype('i1')), 'c': b(np.round(c.clip(0, 1) * 255).astype('u1')), 'i': b(t.astype('<u2'))}; json.dump(f, open(FIG(name), 'w'), separators=(',', ':')); print(name, 'holds', len(p), 'corners', len(t) // 3, 'faces', os.path.getsize(FIG(name)) // 1024, 'KB')


if __name__ == '__main__': {'prep': prep, 'arm': arm, 'finish': finish}[sys.argv[1]](*sys.argv[2:])
