"""O Baiao de Natal do video demo: python3 demo.py saida.wav
Um compasso por segundo (120 bpm, 2/4), cortado nas cenas: a horda chega (0), o Papai Noel corre (2,5), silencio e a Paina cai (5), o ritmo entra (8),
os chefoes (19), quase cai (24,5), so o coracao (26), a virada (29) e o acorde do convite (32)."""
import sys
from som import *

def demo():
    s = Song('demo', 120, 36.2)
    s.track('sanfona', 21, -15, -.15, .2, hp=170, adv=0.02); s.track('sanfbase', 21, -23, -.3, .2, hp=170, bank=8, adv=0.025); s.track('pife', 73, -18, .25, .35, hp=350, adv=0.045); s.track('pife2', 72, -25, .35, .35, hp=350, adv=0.03)
    s.track('violao', 24, -21, .35, .12, hp=110); s.track('cavaco', 24, -24, -.4, .12, bank=8, hp=250); s.track('baixo', 33, -18, 0, .03, hp=38, adv=0.012)
    s.track('zabumba', 116, -16, 0, .08, bank=8, hp=36); s.track('bacalhau', 0, -25, 0, .12, hp=250, kit=True); s.track('triangulo', 0, -27, .3, .12, hp=1500, kit=True); s.track('agogo', 113, -28, -.45, .15, hp=300)
    s.track('guizo', 0, -28, -.3, .2, hp=2500, kit=True, adv=0.025); s.track('glock', 9, -21, .1, .4, hp=500); s.track('sino', 14, -21, 0, .5, hp=120); s.track('cordas', 48, -21, 0, .4, hp=120, hum=.01); s.track('grave', 43, -18, 0, .3, hp=40); s.track('ganza', 0, -31, .5, .08, hp=3000, kit=True, adv=0.025); s.track('metal', 61, -20, 0, .35, hp=90)
    G, F, C, Gm, Eb, D = ['G3','B3','D4','F4'], ['F3','A3','C4','F4'], ['G3','C4','E4','G4'], ['G3','Bb3','D4','G4'], ['G3','Bb3','Eb4','G4'], ['F#3','A3','D4','F#4']
    R = {id(G): ('G2','D2'), id(F): ('F2','C2'), id(C): ('C3','G2'), id(Gm): ('G1','D2'), id(Eb): ('Eb2','Bb1'), id(D): ('D2','A1')}
    hit = lambda t, v=118, tom='G1': (s.n('zabumba', t, 1, 40, v), s.n('bacalhau', t, .2, 38, v - 20), s.n('sino', t, 3, [tom, p(tom) + 12], v - 16), s.n('grave', t, 1.2, tom, v))
    def groove(b0, b1, chords, full=1, half=0):                               # tempos; um acorde por compasso
        for h in range(int(round((b1 - b0) / 2))):
            t = b0 + h * 2.; c = chords[h % len(chords)]; r, f = R[id(c)]
            for k in range(8): s.n('triangulo', t + k * .25, .25 if k % 4 == 2 else .08, 81 if k % 4 == 2 else 80, 96 if k % 4 == 2 else 58); full and s.n('ganza', t + k * .25, .1, 82, 80 if k % 4 == 2 else 50)
            s.n('guizo', t, .2, 83, 84); s.n('guizo', t + 1, .2, 83, 74)
            for k, q in ((0, 0), (.75, 1), (1, 2), (1.5, 3), (1.75, 1)): s.n('violao', t + k, .5, p(c[q]), 78 if k in (0, .75) else 60)
            for k in (.5, 1.25, 1.75): s.n('cavaco', t + k, .2, [p(q) + 12 for q in c[1:]], 74)
            s.n('sanfbase', t + .5, .2, c[1:], 76); s.n('sanfbase', t + 1.25, .4, c[1:], 72)
            s.n('baixo', t, .68, r, 100); s.n('baixo', t + .75, .7, r, 90); s.n('baixo', t + 1.5, .45, f, 82)
            s.n('zabumba', t, .6, 40, 112); s.n('zabumba', t + .75, .8, 40, 102)
            s.n('bacalhau', t + .5, .1, 37, 74); s.n('bacalhau', t + 1.25, .1, 37, 64); s.n('bacalhau', t + 1.5, .1, 37, 90)
            if full: [s.n('agogo', t + k, .2, q, 76) for k, q in ((0, 'G5'), (.5, 'G5'), (.75, 'D5'), (1.25, 'D5'), (1.5, 'G5'))]; s.n('cordas', t, 1.98, [p(q) + 12 for q in c[:3]], 74)
    def roll(b0, b1, v0=56, v1=112):
        n = int((b1 - b0) * 4)
        for k in range(n): v = v0 + (v1 - v0) * k / n; s.n('bacalhau', b0 + k * .25, .1, 38, v); s.n('zabumba', b0 + k * .25, .2, 40, v)
    # 0-2,5 a horda: passos pesados e um rosnado que sobe
    hit(0, 122)
    for k in range(20):
        t = k * .25; s.n('zabumba', t, .3, 40, 112 if k % 4 in (0, 3) else 66); s.n('grave', t, .2, ['G1','G1','Ab1','G1','G1','Bb1','Ab1','G1'][k % 8], 104 if k % 4 == 0 else 80); s.n('sanfbase', t, .18, ['G3','G3','Ab3','G3','G3','Bb3','Ab3','G3'][k % 8], 92)
        if k % 2: s.n('bacalhau', t, .1, 37, 80)
    for b, q in ((0, ['G2','D3']), (2, ['Ab2','Eb3']), (3.5, ['Bb2','F3']), (4, ['B2','F3'])): s.n('metal', b, .9 if b != 3.5 else .4, q, 112)
    # 2,5-4,5 corre, Noel: pife aos pulos por cima do passo ligeiro, e a porta
    s.line('pife', 5, 'G5:1 F#5:1 G5:1 D5:1 E5:1 D5:1 B4:1 D5:1 G5:1 A5:1 B5:1 C6:1 D6:2', 98, .6, 0, .25); s.line('glock', 5, 'G5:2 G5:2 E5:2 B4:2 G5:2 B5:2 D6:2', 84, .7, 0, .25)
    for k in range(7): s.n('baixo', 5 + k * .5, .25, ['G2','D2'][k % 2], 96); s.n('cavaco', 5.25 + k * .5, .15, ['B4','D5','G5'], 84); s.n('triangulo', 5.25 + k * .5, .08, 80, 80); s.n('guizo', 5 + k * .5, .1, 83, 88)
    s.n('zabumba', 8.5, 1, 40, 110); s.n('bacalhau', 8.5, .2, 38, 90)
    # 5 a Paina cai. 5-8 o tema sozinho, e o rufo do sopro
    hit(10, 127, 'G1'); s.n('cordas', 10.5, 5, ['G3','D4','G4'], 62)
    s.line('pife', 11, 'D5!:3 D5:3 E5:2 F5!:4 E5:2 D5:2', 88, .9, 0, .25); s.line('glock', 11, 'D5:3 D5:3 E5:2 F5:4 E5:2 D5:2', 76, 1, 1, .25)
    for h, c in ((11, G), (13, F)): [s.n('violao', h + k, .6, p(c[q]), 74) for k, q in ((0, 0), (.5, 1), (.75, 2), (1.25, 3), (1.5, 2))]
    roll(14.5, 16, 40, 118); s.n('cordas', 15, 1, ['F4','A4','D5'], 96)
    # 8-16 o baiao inteiro, dois segundos por frase
    hit(16, 112); groove(16, 32, [F, F, C, C, G, G, F, F])
    B_ = ['A5!:3 G5:3 F5:2 A5!:3 G5:3 F5:2','G5!:3 F5:3 E5:2 G5:3 E5:3 C5:2','D5!:3 E5:3 F5:2 D5:3 B4:3 G4:2','A4:3 C5:3 D5:2 F5!:4 A5!:4']
    P2 = ['F5:3 E5:3 C5:2 F5:3 E5:3 C5:2','E5:3 D5:3 C5:2 E5:3 C5:3 G4:2','B4:3 C5:3 D5:2 B4:3 G4:3 D4:2','F4:3 A4:3 B4:2 D5:4 F5:4']
    def tema(b0, i): s.line('sanfona', b0, B_[i], 100, .84, 0, .25); s.line('pife', b0, B_[i], 94, .84, 1, .25); s.line('glock', b0, B_[i], 76, 1, 1, .25); s.line('pife2', b0, P2[i], 78, .84, 1, .25)
    for i in range(4): tema(16 + 4 * i, i)
    # 16-19 presentes e capivaras: mais leve
    groove(32, 38, [C, G, G], 0); s.line('pife', 32, 'E5:3 E5:3 F5:2 G5!:3 F5:3 E5:2 D5:3 B4:3 G4:2', 92, .82, 1, .25); s.line('glock', 32, 'E5:3 E5:3 F5:2 G5:3 F5:3 E5:2 D5:3 B4:3 G4:2', 88, 1, 1, .25)
    for k, q in enumerate(['G5','B5','D6','G6']): s.n('glock', 33.5 + k * .125, .6, q, 92)
    # 19-24,5 os chefoes: o tema em menor, meio andamento
    hit(38, 122); hit(40, 127); hit(45, 118, 'Eb1')
    for t in [38 + k * .5 for k in range(22)]: s.n('grave', t, .4, 'G1' if t < 45 else 'Eb1' if t < 47 else 'D1', 100 if t % 1 == 0 else 78)
    for t in range(41, 49): s.n('zabumba', t, .5, 40, 112); s.n('zabumba', t + .75, .4, 40, 84); s.n('bacalhau', t + .5, .1, 38, 96); [s.n('guizo', t + k * .25, .1, 83, 70) for k in range(4)]
    s.line('metal', 41, 'D4!:3 D4:3 Eb4:2 F4!:3 Eb4:3 D4:2 Bb3!:4 A3:4', 112, .8, 0, .25); s.line('sanfona', 41, 'D4!:3 D4:3 Eb4:2 F4!:3 Eb4:3 D4:2 Bb3!:4 A3:4', 100, .8, 0, .25); s.line('metal', 47, 'D4:2 Eb4:2 F#4:2', 112, .8, 0, .25)
    s.n('cordas', 38, 3, ['G3','Bb3','D4'], 100); s.n('cordas', 41, 4, ['G3','Bb3','D4','G4'], 92); s.n('cordas', 45, 2, ['Eb4','G4','Bb4'], 100); s.n('cordas', 47, 2, ['D4','F#4','C5'], 104); s.n('glock', 45.5, 1, 'Db6', 60); s.n('glock', 46.5, 1, 'C6', 54)
    # 24,5-26 as paredes: tudo sobe e para no ar
    for k in range(12): v = 74 + 4 * k; s.n('sanfona', 49 + k * .25, .2, [p('D4') + k, p('Ab4') + k], v); s.n('zabumba', 49 + k * .25, .2, 40, v); s.n('grave', 49 + k * .25, .2, p('D1') + k // 3, v); k % 2 or s.n('bacalhau', 49 + k * .25, .1, 38, v)
    hit(52, 127, 'D1')
    # 26-28,5 o coracao e a caixinha de musica
    for t in (53, 54.5, 56): s.n('zabumba', t, .4, 40, 66); s.n('zabumba', t + .35, .5, 40, 50)
    for t, q, v in ((53, 'D5', 60), (53.75, 'D5', 56), (54.5, 'Eb5', 60), (55.25, 'D5', 54), (56, 'Bb4', 50)): s.n('glock', t, 2, q, v)
    s.n('cordas', 53, 3.6, ['G4','Bb4'], 40); s.swell('cordas', (52, 118), (53, 60), (56, 74), (57.8, 127)); roll(56.75, 58, 46, 124); s.n('cordas', 56.6, 1.4, ['F4','A4','D5'], 110)
    # 29-32 a virada: tudo de volta, e a frase que todos tocam juntos
    hit(58, 127); groove(58, 60, [F]); s.line('sanfona', 58, B_[0], 108, .84, 0, .25) if 0 else None
    s.line('sanfona', 58, 'A5!:3 G5:3 F5:2', 108, .84, 0, .25); s.line('pife', 58, 'A5!:3 G5:3 F5:2', 104, .84, 1, .25); s.line('glock', 58, 'A5:3 G5:3 F5:2', 88, 1, 1, .25); s.line('metal', 58, 'A4!:3 G4:3 F4:2', 104, .8, 0, .25)
    conv = 'D5!:3 F5!:3 D5:2 C5:2 B4:2 A4:2 F4!:2'
    for a, o, v in (('sanfona', 0, 108), ('pife', 1, 100), ('glock', 1, 86), ('violao', -1, 96), ('baixo', -3, 108), ('cordas', 0, 94), ('metal', -1, 104)): s.line(a, 60, conv, v, .7, o, .25)
    for k in (0, .75, 1.5, 2, 2.5, 3, 3.5): s.n('zabumba', 60 + k, .4, 40, 114); s.n('bacalhau', 60 + k, .1, 38, 90); s.n('triangulo', 60 + k, .1, 80, 90)
    # 32-36 o convite: acorde, o tema, e o ponto final
    hit(64, 122); s.n('sanfona', 64, 1.6, ['G4','B4','D5','G5'], 100); s.n('metal', 64, 1.2, ['G3','B3','D4'], 100); groove(64, 70, [G, G, C]); s.n('cordas', 64, 1.8, ['G3','D4','B4'], 90)
    s.line('pife', 65, 'D5:3 D5:3 E5:2 F5!:3 E5:3 D5:2 E5:3 F5:3 G5:2', 94, .82, 1, .25); s.line('sanfona', 66, '-:1 E5:3 D5:3 -:1 E5:3 F5:3 G5:2', 92, .82, 0, .25); s.line('glock', 65, 'D5:3 D5:3 E5:2 F5:3 E5:3 D5:2 E5:3 F5:3 G5:2', 84, 1, 1, .25)
    s.line('sanfona', 69, 'F5:1 A5:1 B5:1 D6:1', 100, .8, 0, .25)
    for a, q, v in (('sanfona', ['G4','B4','D5','G5'], 112), ('pife', 'G6', 100), ('violao', ['G2','D3','G3','B3','D4','G4'], 100), ('baixo', 'G1', 110), ('glock', ['G5','G6'], 96), ('metal', ['G3','D4','G4'], 104)): s.n(a, 70, .9, q, v)
    hit(70, 118); s.n('triangulo', 70, 2, 81, 110)
    return s, 1.1

if __name__ == '__main__':
    s, room = demo(); s.render(sys.argv[1], room=room, fade=.5)
