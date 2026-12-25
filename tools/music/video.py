"""O Baiao de Natal do video: python3 video.py saida.wav [hit] [fim]
hit = segundo em que o cartao aparece e cai o acorde final; fim = duracao do video. O andamento se ajusta sozinho.
O ritmo cheio entra em 41% do caminho ate o hit (9,2 s quando o hit e 22,5)."""
import sys
from som import *
HIT, END = float((sys.argv[2:] or [22.5])[0]), float((sys.argv[3:] or [26.57])[0])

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
    s, room = baiao(); s.render(sys.argv[1], room=room)
