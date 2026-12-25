"""Shapes for the sculpted pieces, written out as Partdown files for the 3D Builds artifact type (one part for each colour).
Everything is in metres and (x to the right of who looks at the front, y up, d away from them); one metre is 10 mm in the files."""
import json, math, os, random
import numpy as np
K = 10.; f = lambda v: f'{v * K:.2f} mm'; TAU = 2 * math.pi
pt = lambda p: f'[{f(p[0])}, {f(p[2])}, {f(p[1])}]'
size = lambda s: f(s) if not isinstance(s, (tuple, list)) else f'[{f(s[0])}, {f(s[2])}, {f(s[1])}]'  # w, h, depth
ex = lambda k: ''.join(f', {a}: {f(b)}' for a, b in k.items())


def ball(p, s, **k): return f'ball({pt(p)}, d: {size(s)}{ex(k)})'
def limb(ps, s, **k): return f'limb([{", ".join(map(pt, ps))}], d: {"[" + ", ".join(map(size, s)) + "]" if isinstance(s, list) else size(s)}{ex(k)})'
def cut(s, **k): return f'cut({s}{ex(k)})'
def lift(s, by, **k): return f'raise({s}, by: {f(by)}{ex(k)})'
def group(L, **k): return f'group([{", ".join(L)}]{ex(k)})'
def slab(poly, thick, at=(0, 0, 0), on='xz', corner=.03, round=.06, turn=(0, 0, 0), **k):
    """a plate with an outline: on xz it faces the viewer, on xy it lies down (outline x, d)"""
    return f'slab(polygon([{", ".join(f"[{f(a)}, {f(b)}]" for a, b in poly)}], corner: {f(corner)}), {f(thick)}, on: {on}, round: {f(round)}, at: {pt(at)}, turn: [{turn[0]} deg, {turn[1]} deg, {turn[2]} deg]{ex(k)})'
rect = lambda w, h: [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]


class Piece:
    def __init__(s, name, title): s.name, s.title, s.parts, s.flat, s.last, s.dim, s.r = name, title, {}, [], {}, None, random.Random(7)
    def put(s, part, *shapes): s.parts.setdefault(part, []).extend(q for x in shapes for q in ([x] if isinstance(x, str) else x))
    def write(s, root, look, floor=True):
        """look: part -> colour, blend, detail, roughness (height, width)"""
        d = os.path.join(root, 'project'); os.makedirs(d, exist_ok=True); [os.remove(os.path.join(d, q)) for q in os.listdir(d) if q.endswith('.part.txt')]
        for n, L in s.parts.items():
            c, blend, det, rough = look[n]; L = list(L) + s.last.get(n, [])
            if rough: L.append(f'raise(ball([0 mm, 0 mm, 0 mm], d: 900 mm), by: {f(rough[0])}, rough: {f(rough[1])})')
            if floor: L.append(f'cut(ball([0 mm, 0 mm, -300 mm], d: [900 mm, 900 mm, 600 mm]), blend: 0.1 mm)' if 0 else f'cut(slab(rect(600 mm, 600 mm), 100 mm, on: xy, round: 0.1 mm, at: [0 mm, 0 mm, -50 mm]), blend: 0.1 mm)')
            open(os.path.join(d, n + '.part.txt'), 'w').write(f'partdown 3\npart "{n.replace("_", " ").capitalize()}" {{\n  material "Felt" (density: 300 kg/m3)\n  color "{c}"\n  made by print\n  // the {n.replace("_", " ")} of the {s.title.lower()}\n  body = sculpt([\n    ' + ',\n    '.join(L) + f'\n  ], blend: {f(blend)}, detail: {det} mm)\n  frame base = place(origin: [0, 0, 0], z: [0, 0, 1])\n}}\n')
        N = list(s.parts); open(os.path.join(d, 'main.asm.txt'), 'w').write(f'partdown 3\nassembly "{s.title}" {{\n' + ''.join(f'  use {n} = part("{n}.part")\n' for n in N) + ''.join(f'  joint on_{n} = fixed(world, {n}.base, same_way: true)\n' for n in N) + '}\n')
        json.dump(dict(v=1, createdOnFiles=dict(v=1, at='2026-12-25T15:30:00Z'), title=s.title, units='metric', couldInjure=False, hideNote=True, risks=[], suggest=[]), open(os.path.join(d, 'design.json'), 'w'))
        json.dump(dict(k=K, flat=s.flat, dim=s.dim), open(os.path.join(root, 'flat.json'), 'w'))

    # things that several pieces have
    def boulder(s, x, y, d, r, h=None, z=None, part='rock', snow=1, blend=.12):
        h = h or r * .88; z = z or r; s.put(part, ball((x, y, d), (2 * r, 2 * h, 2 * z), blend=blend))
        if snow: s.cap(x, y, d, r, h, z, snow)
    def cap(s, x, y, d, r, h, z, k=1, part='snow', n=None):
        """snow that lies on a round thing and hangs over it in lobes. k: how far down it comes"""
        up = .42 - .14 * (k - 1); s.put(part, ball((x, y + h * up, d), (1.90 * r, 1.44 * h, 1.90 * z), blend=.16)); n = n or max(6, int(5 + 3 * r)); a0 = s.r.random() * 6
        for i in range(n):
            a = a0 + (i + s.r.random() * .4) / n * TAU; q = r * (.52 + .20 * s.r.random()) / max(1, r ** .35); e = up - .04 - .24 * s.r.random(); w = math.sqrt(max(0, 1 - e * e)) * .84
            s.put(part, ball((x + math.cos(a) * r * w, y + h * e, d + math.sin(a) * z * w), (q * 1.30, q * .95, q * 1.1), blend=.24 * min(1, r * .8 + .2)))
    def mound(s, x, d, r, h, part='snow'):
        s.put(part, ball((x, 0, d), (2 * r, 2 * h, 2 * r)), *[ball((x + math.cos(a) * r * .72, 0, d + math.sin(a) * r * .72), (r * q, h * 1.5 * q, r * q)) for a, q in [(i / 6 * TAU, .75 + .4 * s.r.random()) for i in range(6)]])
    def leaf(s, x, y, d, a, L, w, part='leaf', t=.07, dip=.10, vein=1):
        """a = its direction as seen from the front, in degrees"""
        a = math.radians(a); P = [(x + math.cos(a) * L * u, y + math.sin(a) * L * u, d - dip * math.sin(u * 3)) for u in (0, .25, .5, .78, 1)]; D = [(.04, .04, .04), (w * .78, w * .78, t), (w, w, t), (w * .62, w * .62, t), (.03, .03, .03)]
        s.put(part, group([limb(P, D, blend=.02)] + ([lift(limb([(p[0], p[1], p[2] - t * .5) for p in P], .028), -.022, blend=.03)] if vein else []), blend=.004))
    def flower(s, x, y, d, r, part='pink', n=5, a0=90, heart='gold'):
        for i in range(n): a = math.radians(a0 + i * 360 / n); s.put(part, limb([(x + math.cos(a) * r * u, y + math.sin(a) * r * u, d - r * z) for u, z in ((.22, 0), (.62, .14), (.80, .10))], [(r * .34, r * .34, r * .18), (r * .60, r * .60, r * .20), (r * .56, r * .56, r * .18)], blend=.012))
        s.put(heart, ball((x, y, d - r * .16), (r * .40, r * .40, r * .30), blend=.01))
    def posy(s, x, y, d, k=1, n=1, fan=0):
        for a in (200, 160, 235, 20, -25, 60)[:6]: s.leaf(x, y, d + .06, a + fan, .52 * k, .30 * k)
        s.flower(x, y + .05 * k, d - .06, .26 * k)
        if n > 1: s.flower(x + .34 * k, y + .22 * k, d - .02, .20 * k, a0=70)
    def moss(s, x, y, d, r, n=7, w=1, part='moss'):
        for i in range(n): a = s.r.random() * TAU; q = r * math.sqrt(s.r.random()); s.put(part, ball((x + math.cos(a) * q * w, y + math.sin(a) * q * .7, d + s.r.random() * .05), (.26 + .12 * s.r.random(), .22, .20), blend=.06))
    def fern(s, x, y, d, a, L, n=6, part='leaf'):
        a = math.radians(a); e = lambda u: (x + math.cos(a) * L * u, y + math.sin(a) * L * u - .12 * L * u * u, d); s.put(part, limb([e(u) for u in (0, .35, .7, 1)], [.06, .055, .045, .03], blend=.02))
        for i in range(n):
            u = .16 + i * .84 / n; q = e(u)
            for z in (-1, 1): s.leaf(*q, math.degrees(a) + z * 52, L * (.34 - .16 * u), L * .15, part, .06, .02, 0)
    def ring(s, part, x, y, d, r, t, n=20, tilt=0, **k): s.put(part, limb([(x + math.cos(i / n * TAU) * r, y + tilt * math.cos(i / n * TAU), d + math.sin(i / n * TAU) * r) for i in range(n + 1)], t, **k))
    def crystal(s, x, y, d, r, h, lean=0, to=0, tip=.3, small=.84, colour='#5cc4ee', n=6, down=False):
        """cut ice, six sided: straight planes, so it goes past the sculpting. lean: degrees, to: which way"""
        s.flat.append(dict(at=[x, y, d], r=r, h=h, lean=lean, to=to, tip=tip, small=small, colour=colour, n=n, down=down))
    def ivy(s, pts, k=1, n=None):
        A = np.array(pts, float); t = np.linspace(0, len(A) - 1, 3 * len(A)); C = [tuple(np.interp(t, range(len(A)), A[:, j])) for j in range(3)]; s.put('leaf_dark', limb([tuple(q) for q in np.array(C).T], .09 * k, blend=.02)); L = float(np.linalg.norm(np.diff(A, axis=0), axis=1).sum()); n = n or int(L / (.30 * k))
        for i in range(n):
            q = np.array([np.interp(i / max(1, n - 1) * (len(A) - 1), range(len(A)), A[:, j]) for j in range(3)]); z = 1 if i % 2 else -1; a = -90 + z * (30 + 30 * s.r.random()); x, y, d = q + [z * .16 * k, .06, -.06]
            for b, m in ((0, .42), (58, .30), (-58, .30)): s.leaf(x, y, d, a + b, m * k, .24 * k, 'leaf' if i % 3 else 'leaf_dark', .06, .05, 0)
    def fir(s, x, y, d, h, w, tiers=4):
        s.put('wood_dark', limb([(x, y, d), (x, y + h * .6, d)], [.4, .2]))
        for i in range(tiers):
            u = i / tiers; r = w * (1 - u * .82); y0 = y + h * (.22 + .72 * u); n = max(5, int(9 * (1 - u * .4)))
            for j in range(n):
                a = (j + .5 * (i % 2)) / n * TAU; c, z = math.cos(a), math.sin(a); s.put('leaf_dark', limb([(x + c * r * v, y0 + h * .13 - q * h, d + z * r * v) for v, q in ((.05, -.02), (.45, .03), (.82, .13), (1, .22))], [r * .42, (r * .62, r * .34, r * .62), (r * .58, r * .30, r * .58), r * .20], blend=.03))
                if j % 2 == i % 2 or i == tiers - 1: s.put('snow', limb([(x + c * r * v, y0 + h * .13 + r * .15 - q * h, d + z * r * v) for v, q in ((.10, -.02), (.45, .02), (.78, .10))], [r * .5, (r * .60, r * .26, r * .60), r * .34], blend=.10))
        s.put('snow', ball((x, y + h * 1.0, d), (w * .34, h * .13, w * .34), blend=.12))
    def torch(s, x, y0, y1, d):
        s.put('wood', limb([(x, y0, d), (x, (y0 + y1) / 2, d), (x, y1, d)], [.52, .46, .50], blend=.02)); s.ring('wood', x, y1 + .10, d, .33, .24, blend=.05); s.put('wood', ball((x, y1, d), (.72, .22, .72), blend=.05))
        for i in range(8): a = (i + .5) / 8 * TAU; s.put('gold', ball((x + math.cos(a) * .44, y1 + .10, d + math.sin(a) * .44), .12, blend=.01))
        m = (y0 + y1) / 2 + .1; s.ring('red', x, m, d, .27, .17, tilt=.04, blend=.02); s.ring('red', x, m + .15, d, .26, .15, tilt=-.05, blend=.02); s.put('red', limb([(x - .05, m, d - .30), (x + .16, m - .18, d - .32), (x + .22, m - .40, d - .30)], [(.10, .10, .06), (.18, .16, .07), (.20, .12, .06)], blend=.02), limb([(x - .02, m, d - .30), (x - .20, m - .14, d - .32), (x - .30, m - .30, d - .30)], [(.10, .10, .06), (.16, .16, .07), (.18, .10, .06)], blend=.02))
        s.flame(x, y1 + .15, d)
    def flame(s, x, y, d, k=1): s.put('flame', limb([(x, y + .10 * k, d), (x - .02 * k, y + .32 * k, d), (x + .06 * k, y + .66 * k, d), (x - .02 * k, y + 1.02 * k, d)], [.40 * k, .56 * k, .30 * k, .05 * k], blend=.05), limb([(x + .18 * k, y + .2 * k, d), (x + .27 * k, y + .42 * k, d), (x + .20 * k, y + .66 * k, d)], [.24 * k, .20 * k, .04 * k], blend=.05), limb([(x - .16 * k, y + .2 * k, d), (x - .27 * k, y + .38 * k, d), (x - .24 * k, y + .56 * k, d)], [.24 * k, .18 * k, .04 * k], blend=.05)); s.put('glow', limb([(x, y + .10 * k, d - .17 * k), (x, y + .28 * k, d - .20 * k), (x + .02 * k, y + .56 * k, d - .06 * k)], [.24 * k, .28 * k, .06 * k], blend=.03))


LOOK = dict(rock=('#8d8299', .12, .55, (.045, .5)), rock_warm=('#a98a84', .10, .5, (.03, .35)), snow=('#f2f4fb', .16, .6, (.02, .45)), wood=('#a0632f', .05, .45, None), wood_dark=('#7a4a34', .05, .45, None), trunk=('#a5683c', .12, .55, None), moss=('#8a9c2e', .08, .5, (.035, .12)), leaf=('#6f9c3a', .03, .45, None), leaf_dark=('#3f7a44', .04, .5, None), pink=('#f27c98', .02, .4, None), white=('#fbf7ee', .02, .4, None), gold=('#f5b32a', .01, .35, None), berry=('#d8202c', .01, .35, None), red=('#c22a36', .02, .4, None), flame=('#ff8a1e', .05, .4, None), glow=('#ffd64a', .03, .4, None), dark=('#1a1420', .1, .8, None), paint_dots=('#fbf0dc', .01, .4, None), cream=('#f6d9a4', .02, .4, None), mush=('#d8323a', .04, .45, None), stem=('#ffc87a', .04, .45, None), stone=('#a3948f', .015, .5, (.035, .4)), pillar=('#958f9c', .015, .5, (.035, .4)), vine=('#6e4230', .02, .45, None), lamp=('#ff9238', .1, .7, None), ice=('#62bfe8', .10, .55, (.05, .5)), ice_deep=('#2f86c4', .16, .7, (.06, .6)), thorn_bone=('#eac592', .02, .4, None), stripe=('#c9a6a4', .02, .4, None))
