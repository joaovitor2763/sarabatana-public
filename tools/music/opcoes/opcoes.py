"""Tres amostras, no tempo do video: luta aos 9 s, cartao aos HIT s (22,5)."""
import sys
from som import *
HIT, END = 22.5, 26.57

def aconchego():
    B = 12; s = Song('aconchego', B * 3 * 60 / (HIT - .45), END, ritard=(33, 36, .05))
    ch = [['F2','C4','F4','A4'],['A2','C4','E4','G4'],['Bb2','D4','F4','A4'],['C3','Bb3','E4','G4'],['A2','C4','F4','A4'],['D3','C4','F4','A4'],['G2','Bb3','D4','F4'],['C3','Bb3','D4','G4'],
          ['Bb2','D4','F4','A4'],['A2','C4','E4','G4'],['G2','Bb3','D4','F4'],['Bb2','Db4','F4','G4']]
    mel = ['C5:1 A4:.5 C5:.5 F5:1','E5:2 C5:1','D5:1 Bb4:.5 D5:.5 G5:1','E5:2.5 -:.5','C5:1 A4:.5 C5:.5 A5:1','G5:.5 F5:1.5 D5:1','Bb4:1 D5:1 F5:1','G5:1.5 F5:.5 E5:1','F5:1.5 G5:.5 A5:1','G5:2 E5:1','Bb5:1.5 A5:.5 G5:1','G5:1 F5:1 Db5:1']
    s.track('caixinha', 10, -17, .12, .35, hp=250); s.track('celesta', 8, -21, -.2, .35, hp=250)
    s.track('harpa', 46, -21, -.35, .3); s.track('violao', 24, -23, .35, .15, hp=110)
    s.track('cordas', 49, -20, 0, .4, hp=130, hum=.012); s.track('melcordas', 48, -20, -.25, .4, hp=220, hum=.01)
    s.track('clarinete', 71, -20, .25, .35, hp=160, hum=.01); s.track('baixo', 32, -21, 0, .08, hp=40, adv=0.012); s.track('trompa', 60, -24, -.3, .45, hp=110, hum=.012)
    s.track('sino', 9, -25, .3, .5, hp=500); s.track('guizo', 0, -31, .4, .25, hp=2500, kit=True, adv=0.025); s.track('prato', 48, -29, 0, .4, hp=300, kit=True)
    for b in range(B):
        t = b * 3; c = ch[b]; up = b >= 4; full = b >= 8
        s.line('caixinha', t, mel[b], 78 if not full else 92, 1.4)
        if up: s.line('clarinete', t, mel[b], 70, .97, -1)
        if full: s.line('melcordas', t, mel[b], 84, 1.02); s.line('sino', t, mel[b], 70, 1.2, 0)
        ar = [c[0], c[1], c[2], c[3], c[2], c[1]]
        for k, q in enumerate(ar): s.n('harpa', t + k * .5, min(1.4, (2.65 if b == 11 else 3) - k * .5), q, [74, 54, 58, 64, 56, 52][k])
        if up:
            s.n('baixo', t, 2.6, p(c[0]) - (12 if p(c[0]) > 45 else 0), 76)
            for k in (1, 2): s.n('violao', t + k, .8, c[1:], 58 - 6 * (k - 1))
            for k in (1, 2): s.n('guizo', t + k, .3, 83, 66 - 14 * (k - 1))
            s.n('celesta', t + 2.5, .9, p(c[2]) + 24, 50); s.n('celesta', t + 1.5, .9, p(c[3]) + 12, 50)
        else:
            s.n('celesta', t + 2.5, 1, p(c[1]) + 24, 46)
        s.n('cordas', t, 3.05, c[1:], 60 + 4 * (b // 4))
    for k, (a, b_, d) in enumerate([('F3','A3',3),('G3','C4',3),('G3','Bb3',3),('G3','Db4',3)]): s.n('trompa', 24 + k * 3, d, [a, b_], 74)
    s.swell('cordas', (0, 50), (12, 78), (24, 96), (33, 118), (36, 108)); s.swell('melcordas', (24, 88), (30, 112), (33, 120), (36, 112)); s.swell('trompa', (24, 80), (33, 115))
    s.n('prato', 24, 3, 49, 50)
    F = 36
    for k, q in enumerate(['F2','C3','A3','C4','F4','A4','C5','F5','A5','C6']): s.n('harpa', F - .30 + k * .045, 5, q, 72)
    s.n('caixinha', F, 5, ['A5','F6'], 88); s.n('celesta', F, 5, ['C6','A5'], 74); s.n('sino', F, 5, 'F6', 74); s.n('baixo', F, 4, 'F1', 80)
    s.n('cordas', F, 3.4, ['F3','C4','A4'], 74); s.n('melcordas', F, 3.4, ['C5','F5'], 80); s.n('clarinete', F, 3.2, 'A4', 66); s.n('trompa', F, 3.2, ['F3','C4'], 70); s.n('guizo', F, 1, 83, 80)
    for k, q in enumerate(['C6','F6','A6','C7']): s.n('caixinha', F + 1.2 + k * .5, 3, q, 62 - k * 7)
    for a in ('cordas', 'melcordas', 'trompa', 'clarinete'): s.swell(a, (F, 105), (F + 3.6, 30))
    return s, 1.9

def aventura():
    s = Song('aventura', 14 * 4 * 60 / HIT, END)
    s.track('ostinato', 48, -19, .2, .25, hp=100, adv=0.03); s.track('graves', 43, -21, .3, .15, hp=38, adv=0.03); s.track('violas', 48, -23, -.3, .3, hp=180, adv=0.03)
    s.track('trompas', 60, -16, -.2, .4, hp=110, hum=.008, adv=0.015); s.track('trompete', 56, -20, .15, .4, hp=200, hum=.007); s.track('trombone', 57, -21, .3, .35, hp=80, hum=.008, adv=0.02)
    s.track('clarinete', 71, -19, .1, .4, hp=180); s.track('violinos', 48, -18, -.35, .4, hp=250, hum=.009); s.track('coro', 52, -23, 0, .5, hp=180, hum=.012)
    s.track('sinos', 14, -23, .1, .5, hp=200); s.track('glock', 9, -23, .35, .4, hp=600); s.track('timpano', 47, -18, 0, .3, hp=40)
    s.track('bumbo', 116, -19, 0, .3, bank=8, hp=32); s.track('caixa', 48, -24, .1, .3, hp=180, kit=True); s.track('pratos', 48, -23, 0, .35, hp=300, kit=True); s.track('guizo', 0, -28, .45, .2, hp=2500, kit=True, adv=0.025)
    D, Bb, F, C, Gm = ['D3','F3','A3'], ['Bb2','D3','F3'], ['F3','A3','C4'], ['C3','E3','G3'], ['G3','Bb3','D4']
    seq = [D, D, D, Bb, F, C, D, Bb, F, C, Bb, C, Gm, ['A2','C#3','E3']]
    th = ['D4!:1 A4!:1.5 G4:.5 F4:.5 G4:.5','F4:1 D4:1 F4:1 Bb4:1','A4!:1.5 Bb4:.5 C5:1 A4:1','G4:2 E4:1 C4:1']
    th2 = th[:3] + ['G4:2 C5!:1 E5!:1']
    end = ['F5!:1.5 D5:.5 Bb4:1 D5:1','E5!:1.5 C5:.5 G4:1 C5:1','D5!:1 Bb4:.5 D5:.5 G5!:2','A5!:2 E5!:1 C#5!:1']
    for b, c in enumerate(seq):
        t = b * 4; full = b >= 6; r, th3, f5 = map(p, c); last = b >= 10
        lift = 12 if r < 52 else 0
        for k, q in enumerate([r, r, f5, r, r, f5, th3, f5]):
            v = (84 if k in (0, 3, 6) else 60) + (14 if full else 0) - (12 if b == 0 else 0)
            s.n('ostinato', t + k * .5, .26, q, v)
            if full: s.n('violas', t + k * .5, .26, q + 12, v - 4)
        g = r - 12 if r - 12 >= 28 else r
        if full:
            for k in (0, 1.5, 3): s.n('graves', t + k, .9 if k < 3 else .8, g, 92)
        elif b >= 2: s.n('graves', t, 3.6, g, 70)
        for k in range(8): s.n('guizo', t + k * .5, .2, 83, (74 if k % 2 == 0 else 48) - (0 if full else 14))
        if 2 <= b < 6: s.line('clarinete', t, th[b - 2], 78, .97); s.line('glock', t, th[b - 2], 58, 1, 1)
        if 4 <= b < 6: s.line('trompas', t, th[b - 2], 66, .96)
        if 6 <= b < 10:
            for a, v, o in (('trompas', 104, 0), ('violinos', 88, 1), ('trombone', 84, -1)): s.line(a, t, th2[b - 6], v, .96, o)
            if b >= 8: s.line('trompete', t, th2[b - 6], 88, .92)
            s.line('glock', t, th2[b - 6], 70, 1, 1)
        if last:
            for a, v, o in (('trompete', 100, 0), ('violinos', 96, 1), ('trompas', 104, -1)): s.line(a, t, end[b - 10], v, .96, o)
            s.line('glock', t, end[b - 10], 76, 1, 0); s.n('trombone', t, 3.7, [r, f5], 92)
        if full:
            s.n('coro', t, 3.95, [r + 12, th3 + 12, f5 + 12], 84); s.n('sinos', t, 4, r + 24 if r < 50 else r + 12, 78)
            for k, v in ((0, 112), (1.5, 88), (3, 96)): s.n('bumbo', t + k, 1, 38, v)
            s.n('timpano', t, 1, r if r >= 41 else r + 12, 100); s.n('timpano', t + 3, 1, r if r >= 41 else r + 12, 84)
            for k in range(16):
                if k in (4, 12) or k % 4 == 2 or k in (7, 15): s.n('caixa', t + k * .25, .2, 38, 92 if k in (4, 12) else 50)
        elif b < 2 or b == 4: s.n('timpano', t, 1, 'D3' if b < 2 else 'F3', 72 + 8 * b)
    for k in range(16): s.n('caixa', 20 + k * .25, .2, 38, 28 + k * 5); s.n('timpano', 20 + k * .25, .24, 'A2', 34 + k * 5)
    for k in range(8): s.n('caixa', 54 + k * .25, .2, 38, 50 + k * 8); s.n('timpano', 54 + k * .25, .24, 'A2', 60 + k * 6)
    for t, v in ((24, 104), (40, 104)): s.n('pratos', t, 4, 49, v)
    s.swell('coro', (24, 80), (40, 104), (52, 112), (56, 124)); s.swell('violinos', (24, 100), (40, 112), (56, 124))
    F_ = 56
    s.n('trompas', F_, 4, ['D4','F#4','A4'], 112); s.n('trompete', F_, 4, ['A4','D5'], 104); s.n('trombone', F_, 4, ['D3','A3'], 100); s.n('violinos', F_, 5, ['A5','D6'], 96); s.n('violas', F_, 5, ['F#4','A4'], 86)
    s.n('ostinato', F_, 5, ['D3','A3'], 90); s.n('graves', F_, 5, 'D2', 96); s.n('coro', F_, 5.4, ['D4','F#4','A4','D5'], 96); s.n('sinos', F_, 6, ['D4','D5'], 96); s.n('glock', F_, 4, ['D6','F#6'], 84)
    s.n('timpano', F_, 3, 'D3', 116); s.n('bumbo', F_, 3, 38, 122); s.n('pratos', F_, 6, 49, 114); s.n('guizo', F_, 1, 83, 100)
    for k, q in enumerate(['D6','F#6','A6','D7']): s.n('glock', F_ + 3 + k * .75, 3, q, 66 - 7 * k)
    for a in ('trompas', 'trompete', 'trombone', 'violinos', 'violas', 'ostinato', 'graves', 'coro'): s.swell(a, (F_, 120), (F_ + 2, 104), (F_ + 5.4, 36))
    return s, 2.3

def baiao():
    s = Song('baiao', 11 * 4 * 60 / HIT, END)
    s.track('sanfona', 21, -15, -.15, .2, hp=170, adv=0.02); s.track('sanfbase', 21, -25, -.3, .2, hp=170, bank=8, adv=0.025); s.track('pife', 73, -18, .25, .35, hp=350, adv=0.045); s.track('pife2', 72, -25, .35, .35, hp=350, adv=0.03)
    s.track('violao', 24, -21, .35, .12, hp=110); s.track('cavaco', 24, -24, -.4, .12, bank=8, hp=250); s.track('baixo', 33, -19, 0, .03, hp=38, adv=0.012)
    s.track('zabumba', 116, -18, 0, .08, bank=8, hp=36); s.track('bacalhau', 0, -26, 0, .12, hp=250, kit=True); s.track('triangulo', 0, -27, .3, .12, hp=1500, kit=True); s.track('agogo', 113, -29, -.45, .15, hp=300)
    s.track('guizo', 0, -29, -.3, .2, hp=2500, kit=True, adv=0.025); s.track('glock', 9, -23, .1, .4, hp=500); s.track('sino', 14, -24, 0, .4, hp=200); s.track('cordas', 48, -25, 0, .4, hp=200, hum=.01); s.track('ganza', 0, -31, .5, .08, hp=3000, kit=True, adv=0.025)
    G, F, C = ['G3','B3','D4','F4'], ['F3','A3','C4','F4'], ['G3','C4','E4','G4']
    H = [G]*2 + [G]*2 + [G]*2 + [G]*2 + [C]*2 + [G]*2 + [F]*2 + [C]*2 + [G]*2 + [F]*2 + [G]*2       # acorde por compasso 2/4
    H = H[:22]; R = {id(G): 'G2', id(F): 'F2', id(C): 'C3'}; FIF = {id(G): 'D2', id(F): 'C2', id(C): 'G2'}
    A = ['D5:3 D5:3 E5:2 F5!:3 E5:3 D5:2','B4:3 C5:3 B4:2 G4!:6 -:2','E5:3 E5:3 F5:2 G5!:3 F5:3 E5:2','D5:3 B4:3 G4:2 A4:2 C5:2 B4!:3 -:1']
    B_ = ['A5!:3 G5:3 F5:2 A5!:3 G5:3 F5:2','G5!:3 F5:3 E5:2 G5:3 E5:3 C5:2','D5!:3 E5:3 F5:2 D5:3 B4:3 G4:2','A4:3 C5:3 D5:2 F5!:4 A5!:4']
    T = lambda b: b * 4.
    for h in range(20):
        t = h * 2.; c = H[h]; on = t >= 18; mid = t >= 8
        for k in range(8):
            s.n('triangulo', t + k * .25, .25 if k % 4 == 2 else .08, 81 if k % 4 == 2 else 80, 96 if k % 4 == 2 else 58)
            if on: s.n('ganza', t + k * .25, .1, 82, 80 if k % 4 == 2 else 50)
        s.n('guizo', t, .2, 83, 80); s.n('guizo', t + 1, .2, 83, 70)
        for k, q in ((0, 0), (.75, 1), (1, 2), (1.5, 3), (1.75, 1)): s.n('violao', t + k, .5, p(c[q]), 78 if k in (0, .75) else 60)
        if mid or h % 2:
            for k in (.5, 1.25, 1.75): s.n('cavaco', t + k, .2, [p(q) + 12 for q in c[1:]], 72)
        if h >= 2:
            r, f = R[id(c)], FIF[id(c)]; s.n('baixo', t, .68, r, 96); s.n('baixo', t + .75, .7, r, 86)
            if on: s.n('baixo', t + 1.5, .45, f, 80)
        if on or h == 0:
            s.n('zabumba', t, .6, 40, 112); s.n('zabumba', t + .75, .8, 40, 100)
        elif h >= 2: s.n('zabumba', t, .6, 40, 84); s.n('zabumba', t + .75, .7, 40, 70)
        if on: s.n('bacalhau', t + .5, .1, 37, 74); s.n('bacalhau', t + 1.25, .1, 37, 64); s.n('bacalhau', t + 1.5, .1, 37, 88)
        if on or h in (1, 3): [s.n('agogo', t + k, .2, q, 76) for k, q in ((0, 'G5'), (.5, 'G5'), (.75, 'D5'), (1.25, 'D5'), (1.5, 'G5'))]
        if h >= 8: s.n('sanfbase', t + .5, .2, c[1:], 74); s.n('sanfbase', t + 1.25, .4, c[1:], 70)
        if h >= 12: s.n('cordas', t, 1.98, [p(q) + 12 for q in c[:3]], 74)
    s.line('glock', 4, 'D6:3 D6:3 E6:2 F6:3 E6:3 D6:2', 74, 1, 0, .25)
    for i, m in enumerate(A): s.line('sanfona' if i else 'pife', T(2 + i), m, 90, .82, 0 if i else 1, .25); s.line('pife', T(2 + i), m, 84, .82, 1, .25) if i else s.line('sanfona', T(2), m, 84, .82, 0, .25)
    for i, m in enumerate(B_):
        s.line('sanfona', T(6 + i), m, 98, .84, 0, .25); s.line('pife', T(6 + i), m, 92, .84, 1, .25); s.line('glock', T(6 + i), m, 76, 1, 1, .25)
        s.line('pife2', T(6 + i), {0: 'F5:3 E5:3 C5:2 F5:3 E5:3 C5:2', 1: 'E5:3 D5:3 C5:2 E5:3 C5:3 G4:2', 2: 'B4:3 C5:3 D5:2 B4:3 G4:3 D4:2', 3: 'F4:3 A4:3 B4:2 D5:4 F5:4'}[i], 78, .84, 1, .25)
    for k in range(4): s.n('bacalhau', 17 + k * .25, .1, 38, 60 + 12 * k); s.n('zabumba', 17 + k * .25, .2, 40, 70 + 12 * k)
    conv = 'D5!:3 F5!:3 D5:2 C5:2 B4:2 A4:2 F4!:2'
    for a, o, v in (('sanfona', 0, 104), ('pife', 1, 96), ('glock', 1, 82), ('violao', -1, 96), ('baixo', -3, 104), ('cordas', 0, 90)): s.line(a, 40, conv, v, .7, o, .25)
    for k in (0, .75, 1.5, 2, 2.5, 3, 3.5): s.n('zabumba', 40 + k, .4, 40, 108); s.n('bacalhau', 40 + k, .1, 38, 80); s.n('triangulo', 40 + k, .1, 80, 90)
    F_ = 44
    s.n('sanfona', F_, 3.6, ['G4','B4','D5','G5'], 100); s.n('pife', F_, 3.4, 'D6', 88); s.n('pife2', F_, 3.4, 'B5', 80); s.n('violao', F_, 5, ['G2','D3','G3','B3','D4','G4'], 92); s.n('cavaco', F_, 4, ['G4','B4','D5'], 84); s.n('baixo', F_, 4, 'G1', 104)
    s.n('zabumba', F_, 1.5, 40, 120); s.n('bacalhau', F_, .1, 38, 90); s.n('triangulo', F_, 4, 81, 110); s.n('sino', F_, 6, ['G4','D5'], 96); s.n('glock', F_, 4, ['G5','G6'], 86); s.n('cordas', F_, 4, ['G3','D4','B4'], 84); s.n('guizo', F_, .5, 83, 100)
    for k, q in enumerate(['D6','E6','D6','B5','G5']): s.n('glock', F_ + 2 + k * .5, 2, q, 74 - 6 * k)
    for a in ('sanfona', 'pife', 'pife2', 'cordas'): s.swell(a, (F_, 118), (F_ + 1.6, 100), (F_ + 3.8, 30))
    return s, 1.1

if __name__ == '__main__':
    for f in (sys.argv[1:] or ['aconchego', 'aventura', 'baiao']):
        s, room = globals()[f](); s.render(f'/tmp/w/{f}.wav', room=room); print(f, 'final em', round(s.sec(max(t for q in s.tr.values() for t, *_ in q['n'] if abs(s.sec(t) - HIT) < .2) if 0 else {'aconchego': 36, 'aventura': 56, 'baiao': 44}[f]), 3))
