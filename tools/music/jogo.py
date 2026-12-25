"""O Baiao de Natal dentro do jogo: 120 bpm, compasso de 2 s, tudo em sol. python3 jogo.py ../../a calma luta chefao perigo fim v_luta v_chefao v_calma
   As v_ sao as passagens entre um loop e outro"""
import sys
from som import *
G, F, C, Em, D7 = ['G3','B3','D4','F4'], ['F3','A3','C4','F4'], ['G3','C4','E4','G4'], ['G3','B3','E4','G4'], ['F#3','A3','C4','D4']
Gm, Eb, Cm, Fm_, D = ['G3','Bb3','D4','G4'], ['G3','Bb3','Eb4','G4'], ['G3','C4','Eb4','G4'], ['F3','A3','C4','F4'], ['F#3','A3','D4','F#4']
Gs = ['G3','B3','D4','G4']   # sem a setima, para a melodia que passa pelo mi
BX = {id(Gs): ('G2','D2'), id(G): ('G2','D2'), id(F): ('F2','C2'), id(C): ('C2','G2'), id(Em): ('E2','B2'), id(D7): ('D2','A2'), id(Gm): ('G2','D2'), id(Eb): ('Eb2','Bb2'), id(Cm): ('C2','G2'), id(Fm_): ('F2','C2'), id(D): ('D2','A2')}
A = ['D5:3 D5:3 E5:2 F5!:3 E5:3 D5:2','B4:3 C5:3 B4:2 G4!:6 -:2','E5:3 E5:3 F5:2 G5!:3 F5:3 E5:2','D5:3 B4:3 G4:2 A4:2 C5:2 B4!:3 -:1']
B = ['A5!:3 G5:3 F5:2 A5!:3 G5:3 F5:2','G5!:3 F5:3 E5:2 G5:3 E5:3 C5:2','D5!:3 E5:3 F5:2 D5:3 B4:3 G4:2','A4:3 C5:3 D5:2 F5!:4 A5!:4']
B2 = ['F5:3 E5:3 C5:2 F5:3 E5:3 C5:2','E5:3 D5:3 C5:2 E5:3 C5:3 G4:2','B4:3 C5:3 D5:2 B4:3 G4:3 D4:2','F4:3 A4:3 B4:2 C5:4 F5:4']
CONV = 'D5!:3 F5!:3 D5:2 C5:2 B4:2 A4:2 F4!:2'

def banda(s, base=0):
    s.track('sanfona', 21, -16, -.15, .2, hp=170, adv=.02); s.track('sanfbase', 21, -25, -.3, .2, hp=170, bank=8, adv=.025); s.track('pife', 73, -18, .25, .35, hp=350, adv=.045); s.track('pife2', 72, -25, .35, .35, hp=350, adv=.03)
    s.track('violao', 24, -21, .35, .12, hp=110); s.track('cavaco', 24, -24, -.4, .12, bank=8, hp=250); s.track('baixo', 33, -20, 0, .03, hp=38, adv=.012); s.track('zabumba', 116, -18, 0, .08, bank=8, hp=36)
    s.track('bacalhau', 0, -26, 0, .12, hp=250, kit=True); s.track('triangulo', 0, -28, .3, .12, hp=1500, kit=True); s.track('agogo', 113, -30, -.45, .15, hp=300); s.track('guizo', 0, -29, -.3, .2, hp=2500, kit=True, adv=.025)
    s.track('ganza', 0, -31, .5, .08, hp=3000, kit=True, adv=.025); s.track('glock', 9, -23, .1, .4, hp=500); s.track('cordas', 48, -25, 0, .4, hp=200, hum=.01); s.track('caixinha', 10, -19, .15, .4, hp=250)

def base(s, h, c, forca=1.):
    """meio compasso (2/4) de baiao"""
    t = h * 2.; r, f = BX[id(c)]; V = lambda v: v * forca
    for k in range(8):
        s.n('triangulo', t + k * .25, .25 if k % 4 == 2 else .08, 81 if k % 4 == 2 else 80, V(96 if k % 4 == 2 else 58))
        s.n('ganza', t + k * .25, .1, 82, V(80 if k % 4 == 2 else 50))
    s.n('guizo', t, .2, 83, 80); s.n('guizo', t + 1, .2, 83, 70)
    for k, q in ((0, 0), (.75, 1), (1, 2), (1.5, 3), (1.75, 1)): s.n('violao', t + k, .5, p(c[q]), V(78 if k in (0, .75) else 60))
    for k in (.5, 1.25, 1.75): s.n('cavaco', t + k, .2, [p(q) + 12 for q in c[1:]], V(72))
    s.n('baixo', t, .68, r, V(98)); s.n('baixo', t + .75, .7, r, V(88)); s.n('baixo', t + 1.5, .45, f, V(80))
    s.n('zabumba', t, .6, 40, V(112)); s.n('zabumba', t + .75, .8, 40, V(100))
    for k, v in ((.5, 74), (1.25, 64), (1.5, 88)): s.n('bacalhau', t + k, .1, 37, V(v))
    for k, q in ((0, 'G5'), (.5, 'G5'), (.75, 'D5'), (1.25, 'D5'), (1.5, 'G5')): s.n('agogo', t + k, .2, q, V(74))
    s.n('sanfbase', t + .5, .2, c[1:], V(74)); s.n('sanfbase', t + 1.25, .4, c[1:], V(70))

def virada(s, bar):
    for k in range(8): s.n('bacalhau', bar * 4 + 2 + k * .25, .1, 38, 50 + 7 * k); s.n('zabumba', bar * 4 + 2 + k * .25, .2, 40, 60 + 6 * k)

def convencao(s, bar):
    for a, o, v in (('sanfona', 0, 104), ('pife', 1, 96), ('glock', 1, 82), ('violao', -1, 96), ('baixo', -2, 100), ('cordas', 0, 90)): s.line(a, bar * 4, CONV, v, .7, o, .25)
    for k in (0, .75, 1.5, 2, 2.5, 3, 3.5): s.n('zabumba', bar * 4 + k, .4, 40, 108); s.n('bacalhau', bar * 4 + k, .1, 38, 80); s.n('triangulo', bar * 4 + k, .1, 80, 90)

def poda(s):
    for k in [k for k, q in s.tr.items() if not q['n']]: del s.tr[k]
    return s

def calma():
    G = Gs
    s = Song('calma', 120, 64); banda(s); s.tr['pife']['lvl'] = -20; s.tr['sanfona']['lvl'] = -20; s.tr['zabumba']['lvl'] = -25; s.tr['baixo']['lvl'] = -22; s.tr['violao']['lvl'] = -19; s.tr['triangulo']['lvl'] = -32; s.tr['cordas']['lvl'] = -24
    ac = [G, G, C, G, G, G, C, G, Em, C, G, D7, Em, C, F, G, C, G, F, C, Em, D7, C, D7, F, C, G, F, G, G, C, G]
    M = ['B4:6 D5:2 E5:8','G5:6 E5:2 C5:8','D5:6 B4:2 G4:4 A4:4','F#4:4 A4:4 D5:8','B4:6 D5:2 E5:4 G5:4','A5:6 G5:2 E5:8','F5:6 E5:2 C5:4 A4:4','B4:12 -:4']
    N_ = ['G5:6 E5:2 C5:8','B4:6 D5:2 G5:8','A5:6 F5:2 C5:8','E5:4 G5:4 C5:8','E5:6 G5:2 B5:8','A5:4 F#5:4 D5:8','E5:4 D5:4 C5:4 E5:4','D5:12 -:4']
    for b, c in enumerate(ac):
        t = b * 4
        for h in (0, 2):
            for k, q in ((0, 0), (.75, 1), (1, 2), (1.5, 3), (1.75, 1)): s.n('violao', t + h + k, .7, c[q], 76 if k == 0 else 58)
            s.n('zabumba', t + h, .6, 40, 80); s.n('zabumba', t + h + .75, .6, 40, 56)
            for k in (.5, 1, 1.5): s.n('triangulo', t + h + k, .2 if k != 1 else .08, 81 if k == .5 else 80, 70 if k == .5 else 46)
        for k in (0, 2): s.n('guizo', t + k, .2, 83, 72)
        r, f = BX[id(c)]; s.n('baixo', t, 1.4, r, 80); s.n('baixo', t + 1.5, .45, f, 64); s.n('baixo', t + 2, 1.7, r, 74)
        if b >= 8: s.n('cordas', t, 3.95, c[1:], 66)
        if b < 4: s.line('caixinha', t, A[b], 84, 1.6, 0, .25)
        elif b < 8: s.line('pife', t, A[b - 4], 78, .85, 0, .25); s.line('caixinha', t, A[b - 4], 50, 1.4, 1, .25)
        elif b < 16: s.line('sanfona', t, M[b - 8], 78, .98, 0, .25); s.n('caixinha', t + 2.5, 1, p(c[2]) + 24, 50); s.n('caixinha', t + 3, 1, p(c[1]) + 24, 46)
        elif b < 24: s.line('pife', t, N_[b - 16], 80, .97, 0, .25); s.line('caixinha', t, N_[b - 16], 46, 1.2, 1, .25)
        elif b < 28: s.line('pife', t, B[b - 24], 76, .85, 0, .25); s.line('sanfona', t, B2[b - 24], 58, .85, 0, .25)
        else: s.line('caixinha', t, A[b - 28], 84, 1.6, 0, .25); s.line('violao', t, A[b - 28], 66, 1, 0, .25)
    return poda(s)

def luta():
    s = Song('luta', 120, 64); banda(s); s.tr['caixinha']['n'] = []
    ac = [G, G, C, G]*2 + [F, C, G, F]*2 + [G, G, C, C, G, G, F, D7] + [G, G, F, G, C, G, F, G]
    S = ['G4!:3 A4:3 B4:2 D5:8','D5!:3 E5:3 F5:2 D5:8','C5!:3 D5:3 E5:2 G5:8','E5!:3 D5:3 C5:2 G4:8','B4:2 D5:2 B4:2 D5:2 F5!:8','D5:2 F5:2 D5:2 F5:2 G5!:8','A5!:3 F5:3 C5:2 A4:8','D5!:4 F#5!:4 A5!:4 C5!:4']
    R = ['G4:2 B4:2 D5:2 F5:2 E5!:3 D5:3 B4:2','C#5!:3 D5:3 E5:2 D5:6 -:2','F4:2 A4:2 C5:2 E5:2 D5!:3 C5:3 A4:2','B4:3 C5:3 D5:2 G4!:6 -:2','E5!:3 E5:3 G5:2 E5:3 C5:3 D5:2','D5!:3 D5:3 F5:2 D5:3 B4:3 G4:2','A5!:3 G5:3 F5:2 E5:3 C5:3 A4:2']
    for b, c in enumerate(ac):
        t = b * 4
        if b == 31: convencao(s, b); continue
        for h in (0, 1): base(s, b * 2 + h, c, .74 if 16 <= b < 20 else 1.)
        if b < 8:
            s.line('sanfona', t, A[b % 4], 98, .84, 0, .25)
            if b >= 4: s.line('pife', t, A[b % 4], 90, .84, 1, .25)
        elif b < 16:
            s.line('sanfona', t, B[b % 4], 98, .84, 0, .25); s.line('pife', t, B[b % 4], 92, .84, 1, .25); s.n('cordas', t, 3.95, [p(q) + 12 for q in c[:3]], 74)
            if b >= 12: s.line('glock', t, B[b % 4], 74, 1, 1, .25); s.line('pife2', t, B2[b % 4], 78, .84, 1, .25)
        elif b < 24: # pergunta da sanfona, resposta do pife
            s.line('pife' if b % 2 else 'sanfona', t, S[b - 16], 98, .86, b % 2, .25)
            if b >= 20: s.line('glock', t, S[b - 16], 70, 1, 1, .25); s.n('cordas', t, 3.95, [p(q) + 12 for q in c[:3]], 74)
        else:
            r = R[b - 24]
            if b in (25, 27): s.line('pife', t, r, 94, .84, 1, .25); s.line('glock', t, r, 70, 1, 0, .25)
            else: s.line('sanfona', t, r, 100, .84, 0, .25)
            if b >= 28: s.line('pife', t, r, 90, .84, 1, .25)
    for b in (7, 15, 23): virada(s, b)
    return poda(s)

def chefao():
    s = Song('chefao', 120, 48); banda(s); s.tr['cavaco']['n'] = []; s.tr['zabumba']['lvl'] = -16; s.tr['guizo']['lvl'] = -31
    s.track('graves', 48, -20, .2, .25, hp=60, adv=.03); s.track('trombone', 57, -18, .25, .3, hp=80, hum=.008, adv=.02); s.track('trompa', 60, -18, -.25, .35, hp=110, hum=.008, adv=.015); s.track('timpano', 47, -21, 0, .3, hp=40)
    ac = [Gm, Gm, Eb, Fm_, Gm, Gm, Eb, D, Cm, Gm, Eb, D, Cm, Eb, Fm_, D, Gm, Gm, Cm, Cm, Eb, Eb, Fm_, D]
    P = ['D4!:12 Eb4:4','D4:8 Bb3:8','C4!:12 D4:4','Eb4:8 G4:8','G4!:12 F4:4','Eb4:8 Bb4:8','A4!:8 C5:8','D5!:8 F#4!:8']
    M = ['G4!:3 G4:3 Bb4:2 A4:3 G4:3 D4:2','G4!:3 Bb4:3 D5:2 C5:4 Bb4:4','Bb4!:3 G4:3 Eb4:2 G4:3 Bb4:3 Eb5:2','A4!:3 C5:3 F5:2 Eb5:4 C5:4']
    H = ['G5!:3 G5:3 Eb5:2 C5:3 D5:3 Eb5:2','D5!:3 D5:3 Bb4:2 G4:3 A4:3 Bb4:2','Bb4!:3 Eb5:3 G5:2 F5:4 Eb5:4','D5!:4 F#5:4 A5:8','Eb5!:3 Eb5:3 G5:2 Eb5:3 C5:3 G4:2','Bb5!:3 G5:3 Eb5:2 G5:4 Bb5:4','A5!:3 G5:3 F5:2 C5:4 F5:4','D5!:4 C5!:4 A4!:4 F#4!:4']
    for b, c in enumerate(ac):
        t = b * 4; r = p(BX[id(c)][0])
        for h in (0, 1): base(s, b * 2 + h, c)
        for k in range(16): s.n('graves', t + k * .25, .16, [r, r + 12] if k % 8 in (0, 3, 6) else r + 12, 104 if k % 8 in (0, 3, 6) else 64)
        s.n('timpano', t, 1, r if r >= 41 else r + 12, 100); s.n('timpano', t + .75, 1, r if r >= 41 else r + 12, 80)
        m = (M + M[:3] + ['A4!:3 C5:3 D5:2 F#4:4 A4:4'])[b] if b < 8 else (H + P)[b - 8]
        if b < 8: s.line('trombone', t, m, 98, .85, -1, .25); s.line('trompa', t, m, 98, .85, 0, .25); (s.line('sanfona', t, m, 88, .8, 0, .25) if b >= 4 else None)
        elif b >= 16: s.line('trompa', t, m, 100, .96, 0, .25); s.line('trombone', t, m, 94, .96, -1, .25); s.line('sanfona', t, m, 84, .96, 1, .25); (s.line('pife', t, 'D6:2 -:1 D6:2 -:1 D6:2 -:8', 74, .7, 0, .25) if b < 20 else None)
        else: s.line('pife', t, m, 98, .85, 0, .25); s.line('sanfona', t, m, 98, .82, 0, .25); s.n('trombone', t, 3.8, [r + 12, p(c[2])], 84); s.n('cordas', t, 3.95, [p(q) + 12 for q in c[1:3]], 80)
    s.tr['cavaco']['n'] = []; virada(s, 7); virada(s, 15); virada(s, 23)
    return poda(s)

def perigo():
    """camada por cima da luta ou do chefao: so re e tambor, cabe em qualquer acorde"""
    s = Song('perigo', 120, 16); s.track('trem', 44, -20, 0, .3, hp=250); s.track('coracao', 116, -16, 0, .15, bank=8, hp=34); s.track('sino', 14, -19, 0, .4, hp=250); s.track('rufo', 0, -27, 0, .2, hp=300, kit=True)
    for b in range(8):
        t = b * 4; s.n('trem', t, 4.02, ['D4', 'D5'], 84)
        for k in (0, .5, 2, 2.5): s.n('coracao', t + k, .4, 36, 112 if k % 2 == 0 else 84)
        for k in (0, 1.5): s.n('sino', t + k, 1.4, 'D5', 96 if k == 0 else 74)
        for k in range(16): s.n('rufo', t + k * .25, .1, 38, 34 + (k % 8) * 5)
    return s

def v_luta():
    """1 s: a virada que chama a luta. O tempo 1 dela cai em cima do primeiro tempo da luta"""
    s = Song('v_luta', 120, 3.2); banda(s); s.track('prato', 48, -27, 0, .4, hp=300, kit=True); s.track('caixa', 0, -22, 0, .15, hp=180, kit=True)
    for a, o, v in (('sanfona', 0, 92), ('pife', 1, 84)): s.line(a, 0, 'A4:1 B4:1 C5:1 D5:1 E5:1 F5:1 F#5:1 A5:1', v, .9, o, .25)
    for k in range(8): s.n('caixa', k * .25, .1, 38, 48 + 9 * k); s.n('guizo', k * .25, .1, 83, 60 + 6 * k)
    for k in (0, .75, 1, 1.5, 1.75): s.n('zabumba', k, .4, 40, 78 + 20 * k)
    s.n('baixo', 0, .9, 'D2', 84); s.n('baixo', 1, .9, 'F#2', 92); s.n('violao', 0, .9, D7, 74); s.n('violao', 1, .9, D7, 86); s.n('prato', 2, 3, 49, 84)
    return poda(s)

def v_chefao():
    """2 s: re com setima, que pede o sol menor do chefao"""
    s = Song('v_chefao', 120, 4.6); banda(s); s.track('graves', 44, -17, .2, .3, hp=60); s.track('trombone', 57, -18, .25, .35, hp=80); s.track('trompa', 60, -18, -.25, .4, hp=110); s.track('timpano', 47, -18, 0, .3, hp=40); s.track('prato', 48, -23, 0, .4, hp=300, kit=True); s.track('sino', 14, -22, 0, .5, hp=200)
    s.n('graves', 0, 4, ['D2', 'D3', 'F#3'], 100); s.n('trombone', 0, 3.95, ['D3', 'A3'], 98); s.n('trompa', 1, 2.95, ['F#4', 'C5'], 98); s.n('sino', 0, 3, 'D4', 96)
    for a in ('graves', 'trombone', 'trompa'): s.swell(a, (0, 58), (4, 124))
    for k in range(16): s.n('timpano', k * .25, .24, 'D3', 48 + k * 4)
    for k in (0, .75, 1.5, 2, 2.5, 3, 3.25, 3.5, 3.75): s.n('zabumba', k, .4, 40, 80 + 10 * k)
    s.line('sanfona', 0, 'D4:4 Eb4:4 F#4:4 A4:2 C5:2', 90, .9, 0, .25); s.n('prato', 4, 4, 49, 104); s.n('timpano', 4, 1, 'G2', 110)
    return poda(s)

def v_calma():
    """2 s: fa, re e o sol da calma. Vem bem tanto da luta quanto do sol menor do chefao"""
    G = Gs; s = Song('v_calma', 120, 5); banda(s)
    s.line('sanfona', 0, 'A4:3 C5:3 A4:2 F#4:4 A4:4', 86, .95, 0, .25); s.swell('sanfona', (0, 116), (4, 78)); s.n('sanfona', 4, 1.6, ['G4', 'B4'], 70); s.swell('sanfona', (4, 78), (5.6, 20))
    for t, c in ((0, F), (2, D7)): s.n('violao', t, 1.9, c, 80 - 8 * t); s.n('cordas', t, 2.05, c[1:], 66); s.n('baixo', t, 1.9, BX[id(c)][0], 88 - 6 * t)
    s.n('cordas', 4, 2.4, G[1:], 60); s.swell('cordas', (4, 100), (6.4, 20))
    for k, v in ((0, 104), (.75, 84), (2, 74), (2.75, 56)): s.n('zabumba', k, .6, 40, v)
    for k in range(8): s.n('guizo', k * .5, .2, 83, 80 - 6 * k)
    s.n('triangulo', 0, 1, 81, 84); s.n('triangulo', 4, 2, 81, 60)
    for k, q in enumerate(['G4', 'B4', 'D5', 'G5']): s.n('caixinha', 4 + k * .04, 3, q, 62)
    return poda(s)

def fim():
    G = Gs
    s = Song('fim', 88, 11.5, ritard=(8, 12, .05)); banda(s)
    for t, c in ((0, G), (4, F), (6, C)):
        for k, q in enumerate(c * 2 if t == 0 else c): s.n('violao', t + k * .5, 1.4, q, 70)
        s.n('cordas', t, 4 if t == 0 else 2, c[1:], 64); s.n('baixo', t, 3.8 if t == 0 else 1.9, BX[id(c)][0], 78)
    s.line('sanfona', 0, 'D5:.75 D5:.75 E5:.5 F5:.75 E5:.75 D5:.5 C5:1 A4:1 G4:.75 A4:.75 C5:.5', 84, .95); s.line('caixinha', 0, 'D5:.75 D5:.75 E5:.5 F5:.75 E5:.75 D5:.5 C5:1 A4:1 G4:.75 A4:.75 C5:.5', 66, 1.5, 1)
    s.n('sanfona', 8, 3, ['G3', 'D4', 'B4'], 80); s.n('cordas', 8, 3.4, ['G3', 'D4', 'B4'], 66); s.n('baixo', 8, 3, 'G1', 84); s.n('guizo', 8, .4, 83, 70)
    for k, q in enumerate(['G3','B3','D4','G4']): s.n('violao', 8 + k * .06, 3, q, 72)
    for k, q in enumerate(['D6','B5','G5']): s.n('caixinha', 9 + k * .5, 2.4, q, 62 - 6 * k)
    return poda(s)

if __name__ == '__main__':
    d = sys.argv[1]
    for f in sys.argv[2:]:
        s = globals()[f]()
        if not f in ('calma', 'luta', 'chefao', 'perigo'): s.render(f'{TMP}/{f}.wav', lufs=dict(fim=-17, v_calma=-17.5).get(f, -15.5), room=1.8 if f == 'fim' else 1.3); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{TMP}/{f}.wav', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '128k', f'{d}/mus_{f}.mp3'], check=True)
        else: laco(s, f'{d}/mus_{f}.mp3', mono=f == 'perigo', br='64k' if f == 'perigo' else '128k')
