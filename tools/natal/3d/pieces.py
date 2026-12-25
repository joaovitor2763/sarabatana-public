"""The sculpted pieces of the Christmas valley, after their drawings in tools/refs.   python3 tools/natal/3d/pieces.py NAME FOLDER"""
import math, sys
from lib import *
LOOK['floor'] = ('#cfeaf8', .15, .7, (.03, .4))


def caverna():
    P = Piece('caverna', 'Cave of the goblins'); R = P.r
    for i in range(9): a = math.pi * (i + .02) / 8; r = .86 + .22 * R.random(); P.boulder(math.cos(a) * 3.62, .30 + math.sin(a) * 3.50, -.10 + .25 * R.random(), r * 1.08, r * .84, 1.05, snow=0)
    for x, y, d, r, h in [(-4.75, .75, .5, 1.35, 1.15), (4.75, .75, .5, 1.35, 1.15), (-4.75, 2.45, .9, 1.35, 1.15), (4.85, 2.40, .9, 1.35, 1.15), (-3.75, 4.05, .8, 1.40, 1.10), (3.85, 4.05, 1.0, 1.35, 1.10), (-2.0, 4.65, .30, 1.45, 1.00), (.55, 5.60, .9, 1.65, 1.25), (-1.4, 6.0, 1.7, 1.35, 1.1), (2.2, 5.35, 1.4, 1.35, 1.10)]: P.boulder(x, y, d, r, h, r * .95)
    P.put('rock', ball((0, 0, 4.0), (10.6, 11.2, 7.0), blend=.3)); P.cap(0, .6, 4.4, 5.2, 5.4, 3.4, 1.3, n=13)
    tunnel = lambda k: cut(limb([(0, 1.0, -3), (0, 1.2, 0), (0, 1.1, 1.8), (0, .9, 3.0 * k)], [(w * k, h * k, 2) for w, h in ((5.3, 5.3), (5.2, 5.3), (4.6, 4.6), (3.2, 3.4))]), blend=.12); P.last = dict(rock=[tunnel(1), ball((0, -.36, .8), (5.6, .9, 6), blend=.1)], snow=[tunnel(1.12)]); P.dim = dict(x=2.75, y=3.7, a=-.3, b=2.8, low=.16)
    for s in (-1, 1):
        for x, y, d, r in [(2.45, .25, 1.4, .55), (2.2, 1.0, 2.0, .5), (1.9, .2, 2.4, .5)]: P.boulder(s * x, y, d, r, snow=0, blend=.06)
        for x, d, r in [(5.1, -.9, .62), (4.25, -1.75, .78), (3.0, -1.95, .55), (5.75, -.2, .55), (2.35, -1.55, .36)]: P.boulder(s * x, r * .30, d, r, r * .72, r * .85, snow=1.2 if r > .4 else 0, blend=.04)
        P.torch(s * 3.35, 0, 1.75, -1.55); P.mound(s * 3.4, -1.55, .55, .20)
    P.posy(-4.75, 1.02, -1.55, 1.25, 1); P.posy(4.95, .98, -1.35, 1.2, 1); P.posy(-4.55, 3.55, -.45, 1.15, 2); P.posy(-3.35, 5.0, -.25, .9, 1); P.leaf(4.6, 3.6, -.35, 30, .7, .4); P.leaf(4.6, 3.55, -.35, -20, .7, .4); P.leaf(5.75, 1.75, -.35, -60, .6, .35); P.leaf(5.75, 1.75, -.35, -110, .6, .35)
    # the sign: a warning scratched by claws
    P.put('wood', limb([(2.55, 2.6, -.85), (2.5, 4.4, -.80), (2.35, 6.6, -.70)], [.42, .44, .50], blend=.02))
    sign = [(-1.30, -.62), (-.5, -.70), (.4, -.62), (1.18, -.72), (1.08, -.36), (1.26, -.22), (1.16, .10), (1.34, .30), (1.22, .66), (.3, .60), (-.6, .70), (-1.26, .62), (-1.16, .28), (-1.36, .08), (-1.18, -.20)]
    P.put('wood', slab(sign, .26, (2.45, 5.0, -1.12), corner=.05, round=.10, turn=(0, 5, 0), blend=.02), lift(limb([(1.2, 5.12, -1.26), (2.4, 5.0, -1.26), (3.6, 4.92, -1.26)], .05), -.03, blend=.04))
    for i in range(3): x = 1.98 + i * .42; q = limb([(x + .22, 5.42, -1.24), (x, 5.05, -1.24), (x - .26, 4.66, -1.24)], [.04, .17, .03]); P.put('wood', cut(q, blend=.02)); P.put('red', limb([(x + .20, 5.38, -1.19), (x, 5.05, -1.19), (x - .23, 4.70, -1.19)], [.04, .14, .03], blend=.01))
    for x, y in ((1.38, 5.45), (1.45, 4.62)): P.put('gold', ball((x, y, -1.27), (.24, .24, .16), blend=.01))
    P.put('snow', limb([(1.15, 5.72, -1.08), (2.0, 5.74, -1.10), (2.9, 5.60, -1.10), (3.75, 5.52, -1.08)], [(.5, .34, .5), (.6, .44, .56), (.6, .42, .56), (.5, .34, .5)], blend=.1), *[ball((1.2 + i * .42, 5.60 - i * .035, -1.30), (.36, .30, .22), blend=.08) for i in range(7)]); P.cap(2.33, 6.55, -.70, .42, .30, .42, 1.2, n=7)
    return P


def toco():
    P = Piece('house_stump_neve', 'Hollow stump'); R = P.r
    H = 6.0; prof = [(0, 3.9), (.7, 3.25), (1.8, 2.75), (3.2, 2.50), (4.6, 2.45), (5.8, 2.62)]; rad = lambda y: float(np.interp(y, *zip(*prof)))
    P.put('trunk', limb([(0, y, 0) for y, r in prof], [(2 * r, .8, 2 * r) for y, r in prof], blend=.3), ball((0, 1.2, 0), (6.4, 4.6, 6.4), blend=.8))
    for a, L in [(-2.25, 4.5), (-.9, 4.5), (-2.95, 4.4), (-.2, 4.4), (.7, 4.3), (1.6, 4.3), (2.5, 4.3)]: c, s = math.cos(a), math.sin(a); P.put('trunk', limb([(c * 2.2, 2.6, s * 2.2), (c * 2.9, 1.3, s * 2.9), (c * 3.7, .55, s * 3.6), (c * L, .30, s * L)], [1.0, 1.35, 1.35, 1.05], blend=.45))
    for i in range(26):  # folds of bark
        a = i / 26 * TAU + .08 * R.random()
        if abs((a - 1.5 * math.pi + math.pi) % TAU - math.pi) < .62: continue
        P.put('trunk', limb([(math.cos(a + .05 * math.sin(y + i)) * (rad(y) + .02), y, math.sin(a + .05 * math.sin(y + i)) * (rad(y) + .02)) for y in (.9, 2.2, 3.6, 5.0, 5.9)], [.36, .30, .26, .28, .32], blend=.12))
    P.put('trunk', cut(limb([(0, 5.75, 0), (0, 7.5, 0)], [(4.1, .6, 4.1), (4.6, .6, 4.6)]), blend=.1)); 
    for r in (.5, 1.0, 1.5, 1.9): P.put('trunk', lift(limb([(math.cos(i / 16 * TAU) * r, 5.45, math.sin(i / 16 * TAU) * r) for i in range(17)], .20), -.05, blend=.08))
    P.put('trunk', cut(limb([(0, 2.15, -4.6), (0, 2.25, -2), (0, 2.25, .2)], [(3.6, 3.7, 1), (3.5, 3.6, 1), (3.6, 3.7, 2.2)]), blend=.25), limb([(math.cos(q) * 1.95, 2.2 + math.sin(q) * 1.98, -2.62 - .25 * math.cos(q) ** 2) for q in [-.62 + i / 12 * (math.pi + 1.24) for i in range(13)]], [.7, .6, .5, .46, .46, .46, .46, .46, .46, .46, .5, .6, .7], blend=.25))
    P.put('lamp', ball((0, 2.2, .95), (3.5, 3.7, .6), blend=.1))  # the warm light on the back wall
    P.put('moss', ball((0, .30, -1.6), (3.5, 1.1, 3.6), blend=.2), *[ball((-1.5 + i * .33, .72 + .08 * math.sin(i * 2), -2.5 - .25 * math.cos((i - 4.5) * .3)), (.5, .4, .5), blend=.12) for i in range(10)])
    def mush(x, y, d, s, snow=0):
        P.put('stem', limb([(x, y, d), (x, y + .5 * s, d), (x, y + 1.0 * s, d)], [.62 * s, .46 * s, .42 * s], blend=.05)); P.put('mush', group([ball((x, y + .92 * s, d), (1.7 * s, 1.5 * s, 1.7 * s)), cut(ball((x, y + .30 * s, d), (2.4 * s, 1.24 * s, 2.4 * s)), blend=.06)], blend=.01))
        for a, e in [(-1.57, .55), (-2.3, .75), (-.8, .72), (-1.9, 1.12), (-1.0, .30), (-2.6, .30), (0, .6), (3.1, .6), (1.6, .6)]:
            if snow and e > .74: continue
            P.put('paint_dots', ball((x + math.cos(a) * math.cos(e) * .84 * s, y + (.92 + math.sin(e) * .74) * s, d + math.sin(a) * math.cos(e) * .84 * s), (.26 * s, .26 * s, .16 * s) if abs(math.sin(a)) > .6 else (.14 * s, .26 * s, .26 * s), blend=.01))
        if snow: P.cap(x, y + 1.05 * s, d, .74 * s, .62 * s, .74 * s, .9, n=8)
    mush(0, .75, -1.3, 1.45); mush(-1.1, .85, -2.0, .72); mush(1.1, .85, -2.0, .72); mush(-2.85, .85, -3.1, .95, 1); mush(2.85, .85, -3.1, .95, 1)
    for i in range(17):  # snow on the rim
        a = i / 17 * TAU; r = 2.42; q = .62 + .22 * R.random(); P.put('snow', ball((math.cos(a) * r, 6.02, math.sin(a) * r), (q * 1.35, q, q * 1.35), blend=.2), ball((math.cos(a + .15) * 2.72, 5.72 - .25 * R.random(), math.sin(a + .15) * 2.72), (.62, .66, .5), blend=.18))
    for i in range(20): a = i / 20 * TAU + .1; P.moss(math.cos(a) * 2.62, 5.05 - .35 * (i % 3), math.sin(a) * 2.62 + .0, .28, 3) if i % 5 else None
    for s in (-1, 1):
        for x, y, d, r in [(3.05, 3.2, -1.2, .62), (3.75, 1.75, .3, .62), (3.0, 3.3, 1.2, .55), (3.9, .95, -1.6, .5)]: P.put('trunk', ball((s * (x - .15), y - .5, d), (1.0, 1.0, 1.0), blend=.4)); P.moss(s * x, y - .28, d - .25, .55, 14); P.moss(s * x, y - .5, d - .3, .4, 8); P.cap(s * x, y - .15, d, r, .42, r, 1, n=7)
        P.moss(s * 1.95, .75, -4.0, .45, 10); P.cap(s * 2.45, .72, -3.75, .62, .5, .55, 1, n=7); P.cap(s * 2.75, .62, -4.55, .42, .34, .40, 1, n=6)
        P.posy(s * 3.55, .85, -3.75, 1.0, 2 if s > 0 else 1); [P.put('berry', ball((s * x, y, -4.05), .22)) for x, y in ((3.12, .78), (3.30, .62), (3.02, .55))]
        P.leaf(s * 2.45, 4.65, -1.75, 200 if s < 0 else -20, .6, .36); P.leaf(s * 2.45, 4.65, -1.75, 260 if s < 0 else -80, .55, .34)
    P.moss(0, .9, 3.0, .6, 12); P.cap(0, 1.0, 3.1, .8, .5, .6, 1); P.posy(-1.4, .5, 3.9, .1, 1) if 0 else None
    return P


def ruina():
    P = Piece('ruina', 'Old ruin'); R = P.r; st = lambda *a, **k: P.put('stone', slab(*a, blend=.008, **k)); j = lambda v: v * (R.random() - .5)
    P.put('dark', ball((0, 1.2, .95), (5.4, 5.6, .5)))
    for s in (-1, 1):
        for i in range(3): st(rect(1.02 + .12 * (i % 2), .60), 1.35, (s * 2.74, .31 + i * .64, 0), turn=(0, 0, j(5)), round=.16, corner=.06)
    n = 11
    for i in range(n):
        a, b = math.pi * i / n + .016, math.pi * (i + 1) / n - .016; o = 3.22 + (.18 if i == 5 else .07 * (i % 2)); q = lambda t, r: (math.cos(t) * r, 1.92 + math.sin(t) * r * .74); st([q(a, 2.24), q(a, o), q((a + b) / 2, o + .02), q(b, o), q(b, 2.24), q((a + b) / 2, 2.22)], 1.28, corner=.05, round=.16)
    for x, y, w, h, t in [(-2.55, 3.95, 1.0, .55, 4), (-1.75, 4.30, .8, .52, -6), (-.85, 4.58, .95, .52, 5), (-.55, 5.10, .58, .44, 16), (.35, 4.60, .8, .44, -7), (1.55, 4.38, .95, .52, 9), (2.5, 3.95, .95, .6, -5), (-2.2, 3.4, .9, .5, 0), (2.2, 3.4, .9, .5, 0)]: st(rect(w, h), 1.0, (x, y, .15), turn=(0, t, j(12)), round=.14, corner=.05)
    for s in (-1, 1):
        X, N = s * 4.15, 7
        for i in range(N):
            for k in range(3):
                if i == N - 1 and k != (0 if s < 0 else 2): continue
                a = k / 3 * TAU + i * 1.05; r = .90 + .04 * (i % 2); P.put('stone', slab([(.0, .0)] + [(math.cos(a + v) * r, math.sin(a + v) * r) for v in [(-1 + z / 3) * 1.005 for z in range(7)]], .62 if i < N - 1 else .85, (X + math.cos(a) * .015, .32 + i * .66, .1 + math.sin(a) * .015), on='xy', corner=.03, round=.14, blend=.008))
        circ = lambda r: [(math.cos(z / 18 * TAU) * r, math.sin(z / 18 * TAU) * r) for z in range(18)]
        P.put('stone', slab(circ(1.16), .34, (X, 3.80 + .16, .1), on='xy', round=.14, blend=.008)); P.put('stone', slab(circ(1.05), .28, (X, 2.02, .1), on='xy', round=.12, blend=.008))
        for y, r, m in ((4.16, 1.02, 12), (2.20, .96, 10)):
            for i in range(m): a = i / m * TAU + j(.3); z = .42 + .2 * R.random(); P.put('snow', ball((X + math.cos(a) * r, y - .04 * R.random(), .1 + math.sin(a) * r), (z * 1.5, z * .95, z * 1.2), blend=.18))
            for i in range(9): a = i / 9 * TAU; P.moss(X + math.cos(a) * r * 1.06, y - .28, .1 + math.sin(a) * r * 1.06, .16, 3)
        q = 0 if s < 0 else 2; a = q / 3 * TAU + 6 * 1.05; P.cap(X + math.cos(a) * .45, .32 + 6 * .66 + .42, .1 + math.sin(a) * .45, .55, .34, .55, 1, n=7); P.moss(X + math.cos(a) * .5, 4.4, -.35, .3, 6)
        for _ in range(9): a = -math.pi / 2 + j(2.2); y = .5 + R.random() * 3; P.moss(X + math.cos(a) * .93, y, .1 + math.sin(a) * .93, .22, 5)
        P.ivy([(s * .5, 4.36, -.72), (s * 1.6, 4.05, -.74), (s * 2.6, 3.25, -.74), (s * 3.02, 2.2, -.74), (s * 2.95, 1.2, -.74), (s * 3.15, .5, -.76)], 1.15); P.ivy([(s * 3.65, 3.7, -.86), (s * 3.85, 2.9, -.88), (s * 3.62, 2.3, -.86)], 1.0)
        for x, d, w, h, t, u in [(4.1, -1.55, 1.05, .70, 16, 25), (3.15, -1.30, .62, .44, -12, 60), (5.2, -1.15, .9, .75, 14, -35), (4.9, .3, .9, .7, 8, 15)]: st(rect(w, h), w * .75, (s * x, h * .42, d), turn=(0, t * s, u), round=.14, corner=.06); P.cap(s * x, h * .62, d, w * .56, .26, w * .46, 1, n=7); P.moss(s * x, h * .5, d - w * .42, .22, 5)
        P.posy(s * 5.05, .55, -1.75, .95, 2); P.posy(s * 3.7, .35, -2.05, .7, 1); P.mound(s * 4.5, -1.1, .95, .20); P.mound(s * 2.75, -1.0, .35, .16)
        for x, y in [(2.3, 3.2), (1.3, 3.95), (2.75, 1.4), (2.6, .6)]: P.moss(s * x, y, -.66, .30, 7)
    A = [(-3.0, 3.42), (-2.3, 4.0), (-1.2, 4.42), (0, 4.52), (1.2, 4.42), (2.3, 4.0), (3.0, 3.42)]; P.put('snow', limb([(x, y, -.32) for x, y in A], [(.5, .36, .7), (.62, .5, .8), (.7, .52, .8), (.7, .5, .8), (.7, .52, .8), (.62, .5, .8), (.5, .36, .7)], blend=.15), *[ball((x, y, -.56), (.56, .42, .4), blend=.2) for x, y in [(np.interp(u, range(7), [a for a, _ in A]), np.interp(u, range(7), [b for _, b in A]) - .12) for u in [i * .5 + .1 for i in range(12)]]])
    for x, y, w in [(-2.55, 4.30, .5), (-1.75, 4.62, .42), (-.55, 5.36, .32), (.35, 4.88, .42), (1.55, 4.70, .5), (2.5, 4.32, .5)]: P.cap(x, y - .05, .15, w * 1.05, .22, .52, 1, n=7)
    return P


def tunel():
    P = Piece('tunel', 'Ice tunnel'); R = P.r; mouth = lambda k: cut(limb([(0, 1.0, -3), (0, 1.2, 0), (0, 1.1, 1.8), (0, .9, 3.0 * k)], [(w * k, h * k, 2) for w, h in ((5.3, 5.5), (5.2, 5.5), (4.4, 4.6), (3.0, 3.4))]), blend=.12); P.dim = dict(x=2.75, y=3.9, a=.2, b=3.2, low=.28)
    for i in range(11): a = math.pi * i / 10; P.put('ice', ball((math.cos(a) * 3.35, .3 + math.sin(a) * 3.45, .15), (1.75, 1.5, 1.9), blend=.10))
    P.put('ice_deep', ball((0, .3, 2.2), (7.6, 8.4, 4.4)), *[ball((math.cos(a) * 2.55, .2 + math.sin(a) * 2.7, d), (1.3, 1.3, 1.5), blend=.1) for d in (1.3, 2.3) for a in [math.pi * (i + (d > 2) * .5) / 7 for i in range(8)]]); P.put('floor', ball((0, -.34, .6), (5.8, .9, 6.2)), *[ball((-2 + i * .66, .06, -.4 + (i % 3) * .5), (1.0, .30, .8), blend=.15) for i in range(7)])
    P.put('snow', ball((0, .2, 4.0), (10.6, 10.6, 7.2), blend=.3))
    for i in range(12): a = .10 + 2.94 * i / 11; r = 1.0 + .35 * R.random(); P.put('snow', ball((math.cos(a) * 4.25, .25 + math.sin(a) * 4.15, .15), (r * 2.0, r * 1.45, 2.3), blend=.22), ball((math.cos(a) * 3.95, .15 + math.sin(a) * 3.95, -.55), (r * 1.1, r * .85, .9), blend=.25))
    for i in range(9): a = .3 + 2.5 * i / 8; r = 1.5 + .4 * R.random(); P.put('snow', ball((math.cos(a) * 4.6, .3 + math.sin(a) * 4.55, 1.9), (r * 2, r * 1.5, 3), blend=.3))
    P.last = dict(ice=[mouth(1)], ice_deep=[mouth(.97)], snow=[mouth(1.07)])
    for i in range(9): x = -2.05 + i * .512; h = (1.15 + 1.25 * math.cos(x * .62) ** 2) * (1 if i % 2 == 0 else .62); P.crystal(x, .80 + 3.35 * math.sqrt(max(.05, 1 - x * x / 9.4)), -.75 + .05 * (i % 2), .31, h, 0, 0, .72, 1.0, ['#7fd4f4', '#a9e6fb', '#62bfe8'][i % 3], down=True)
    for s in (-1, 1):
        for x, d, h, r, t in [(3.45, -1.30, 2.3, .50, 8), (2.80, -1.65, 1.25, .34, -14), (4.25, -1.45, 1.45, .38, 24), (3.25, -2.05, .85, .27, 10), (4.75, -1.0, .9, .28, 34)]: P.crystal(s * x, -.1, d, r, h, t, 0 if s > 0 else 180, .30, .82, '#5cc4ee')
        for x, d, r, h in [(3.6, -1.35, 1.0, .42), (4.9, -.9, 1.0, .65), (2.45, -1.35, .5, .28), (5.6, .2, .9, .8), (4.3, -2.0, .6, .3)]: P.mound(s * x, d, r, h)
    return P


def portao():
    P = Piece('portao', 'Gate of thorns'); R = P.r; j = lambda v: v * (R.random() - .5); P.put('dark', ball((0, 1.4, .75), (5.6, 7.0, .4)))
    P.put('vine', *[limb([(math.cos(a) * r, .25 + math.sin(a) * r * 1.26, .32 * math.cos(b)) for a, b, r in [(a, b, 2.80 + .30 * math.sin(b)) for a, b in [(math.pi * (i / 33) * 1.08 - .125, i * .56 + k * TAU / 5) for i in range(34)]]], [.62 - .16 * math.sin(i / 33 * math.pi) for i in range(34)], blend=.02) for k in range(5)])
    for i in range(19):
        a = math.pi * (i + .5) / 19; q = 1 if i % 2 else -1; r = 2.80 + q * .30; h = .86 if q > 0 else .58; c, s = math.cos(a), math.sin(a) * 1.26; P.put('thorn_bone', limb([(c * (r + q * h * u), .25 + s * (r + q * h * u * .9) + .06 * u, -.24 - .10 * u) for u in (0, .4, .75, 1)], [.36, .25, .12, .03], blend=.02))
    for i in range(8): a = .5 + i * .306; P.put('snow', ball((math.cos(a) * 3.12, .27 + math.sin(a) * 3.12 * 1.26, -.05), (.85, .34, .72), blend=.12), ball((math.cos(a + .1) * 3.04, .22 + math.sin(a + .1) * 3.04 * 1.26, -.24), (.45, .28, .4), blend=.12))
    for s in (-1, 1):
        X = s * 3.85
        for i in range(6):
            y = .30 + i * .60
            if i % 2: P.put('pillar', slab(rect(1.32, .56), 1.2, (X, y, 0), turn=(0, 0, j(6)), round=.16, corner=.07, blend=.008))
            else: [P.put('pillar', slab(rect(.64 + q * .08, .56), 1.22, (X + q * .335 - .04, y, 0), turn=(0, 0, j(5)), round=.16, corner=.07, blend=.008)) for q in (-1, 1)]
        P.put('pillar', slab(rect(1.58, .30), 1.42, (X, 3.74, 0), round=.14, corner=.07, blend=.008)); P.cap(X, 3.80, .1, .92, .40, .80, 1, n=9)
        for y, x in [(.7, .5), (1.9, -.5), (2.8, .45), (3.45, -.3), (1.2, .1)]: P.moss(X + s * x, y, -.62, .24, 6)
        P.put('wood', limb([(X, 2.95, -.55), (X, 3.10, -.95), (X, 3.45, -1.02)], [.34, .36, .52], blend=.03)); P.ring('wood', X, 3.62, -1.02, .36, .26, blend=.05); P.put('wood', ball((X, 3.5, -1.02), (.8, .3, .8), blend=.05)); [P.put('gold', ball((X + math.cos(a) * .49, 3.62, -1.02 + math.sin(a) * .49), .13, blend=.01)) for a in [(i + .5) / 8 * TAU for i in range(8)]]; P.flame(X, 3.68, -1.02, 1.05)
        P.put('wood', limb([(X - .95, 2.62, -.78), (X + .95, 2.62, -.78)], .17, blend=.02), *[ball((X + q * .95, 2.62, -.78), .28, blend=.02) for q in (-1, 1)])
        P.put('red', group([limb([(X - .60 + i * .30, 2.66, -.88), (X - .60 + i * .30 + .02, 1.9, -.84 - .05 * (i % 2)), (X - .60 + i * .30, 1.55 - .25 * (i % 2), -.86), (X - .58 + i * .30, 1.05 - .38 * ((i * 2) % 3), -.84)], [(.36, .20, .12), (.38, .34, .11), (.34, .34, .10), (.06, .06, .05)], blend=.05) for i in range(5)] + [cut(ball((X + u, v, -.86), (w, w * 1.5, 1)), blend=.02) for u, v, w in [(-.28, 2.15, .15), (.25, 1.55, .20)]], blend=.03)); P.put('snow', ball((X - .55, 2.76, -.78), (.5, .2, .34)), ball((X + .4, 2.76, -.78), (.7, .22, .34)))
        P.fir(s * 4.45, 1.7, 1.55, 5.1, 1.75); P.mound(s * 4.0, -1.0, .8, .28); P.mound(s * 2.7, -.6, .42, .28); [P.leaf(s * 4.5, .42, -1.35, a, .62, .34, 'leaf_dark') for a in (30, 80, 130, 180, 0)]; [P.put('berry', ball((s * 4.5 + x, .50 + y, -1.52), .24)) for x, y in ((-.12, 0), (.13, .02), (0, .2))]; P.cap(s * 4.75, .75, -1.1, .4, .2, .35, 1, n=6)
    for i in range(6): a = 1.0 + i * .23; P.put('leaf_dark', ball((math.cos(a) * 3.6, .4 + math.sin(a) * 4.0, .95), (1.4, 1.1, 1.2), blend=.1)); P.cap(math.cos(a) * 3.65, .55 + math.sin(a) * 4.05, .95, .72, .50, .62, 1, n=7)
    return P


def pedra():
    P = Piece('rock_neve', 'Snowy rock'); R = P.r; B = [((.45, 1.35, .55), (2.05, 2.35, 1.85)), ((-1.75, .75, -.20), (1.45, 1.45, 1.35)), ((1.75, .45, -.85), (1.25, 1.05, 1.15)), ((.15, .15, -1.55), (.70, .50, .55))]
    for (x, y, d), (r, h, z) in B: P.put('rock_warm', ball((x, y, d), (2 * r, 2 * h, 2 * z), blend=.10)); P.cap(x, y, d, r * .88, h, z * .88, -.7)
    for (x, y, d), (r, h, z) in B[:3]:  # pale bands that run round it on a slant
        for q in (-.42, .02): P.put('stripe', limb([(x + math.cos(a) * r * c, y + h * e, d + math.sin(a) * z * c) for a, e, c in [(a, e, math.sqrt(max(0, 1 - e * e)) * .955) for a, e in [(i / 24 * TAU, q + .16 * math.sin(i / 24 * TAU + 1.2)) for i in range(25)]]], [.08 + .10 * (1 + math.sin(i * .8)) * r / 2 for i in range(25)], blend=.02))
    for x, y, d in [(-.9, 1.1, -1.45), (.95, 1.7, -1.15), (1.6, 2.1, -.8), (-2.4, .55, -1.2), (2.2, .35, -1.8), (.9, 2.3, 2.2), (-1.4, .9, 1.0)]: P.moss(x, y, d, .22, 5, 1.6)
    P.flower(-1.75, 2.15, -1.0, .26, 'white'); P.leaf(-1.75, 2.12, -.95, 200, .45, .24); P.leaf(-1.75, 2.12, -.95, -20, .45, .24); P.flower(1.75, 1.45, -1.62, .24, 'white'); P.leaf(1.75, 1.42, -1.55, 210, .4, .22); P.leaf(1.75, 1.42, -1.55, -25, .4, .22)
    P.fern(-1.35, 1.7, .9, 140, 1.3); P.fern(-1.5, 1.4, .8, 172, 1.2); P.fern(2.2, 1.2, .2, 45, 1.1); P.fern(1.0, .6, -1.6, 70, .9)
    return P


if __name__ == '__main__': P = globals()[sys.argv[1]](); P.write(sys.argv[2], LOOK)
