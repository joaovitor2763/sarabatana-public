import sys, re, subprocess, glob
from opcoes import *
from scipy.signal import get_window
def cents(x, q, s):
    """desvio de afinacao: pico do espectro perto da nota escrita, nota a nota"""
    out = []
    solo = sorted(q['n'])
    for t, d, k, v in solo:
        if d * 60 / s.bpm < .35 or sum(1 for a, e, *_ in solo if a < t + d and a + e > t) > 1: continue
        a = int((s.sec(t) + .1) * SR); y = x[a:a + int(min(.5, d * 60 / s.bpm - .1) * SR)].mean(1)
        if len(y) < 8000 or np.abs(y).max() < 1e-4: continue
        S = np.abs(np.fft.rfft(y * np.hanning(len(y)), 1 << 18)); f0 = 440 * 2 ** ((k - 69) / 12); best = None
        for h in (1, 2):
            lo, hi = [int(f0 * h * 2 ** (c / 1200) * (1 << 18) / SR) for c in (-70, 70)]
            if hi < len(S): i = lo + S[lo:hi].argmax(); best = max(best or (0, 0), (S[i], 1200 * np.log2(i * SR / (1 << 18) / f0 / h)))
        out.append(best[1])
    return out
def rms(x): return 10 * np.log10(np.mean(x ** 2) + 1e-12)
for f in sys.argv[1:]:
    s, room = globals()[f](); st = s.render(f'/tmp/w/{f}.wav', room=room); x, _ = sf.read(f'/tmp/w/{f}.wav')
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f'/tmp/w/{f}.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    o = [f'\n== {f}', ' '.join(re.sub(r'\s+', ' ', r.rsplit('Summary:', 1)[1]).split()), f'dur {len(x)/SR:.2f} fator de crista {20*np.log10(np.abs(x).max())-rms(x):.1f} corr LR {np.corrcoef(x.T)[0,1]:.2f}']
    o.append('por 2 s: ' + ' '.join(f'{rms(x[i*SR:(i+2)*SR]):.0f}' for i in range(0, 26, 2)))
    m = x.mean(1); S = np.abs(np.fft.rfft(m)) ** 2; fr = np.fft.rfftfreq(len(m), 1 / SR); tot = S.sum()
    o.append('oitavas: ' + ' '.join(f'{c}:{10*np.log10(S[(fr>=c/1.414)&(fr<c*1.414)].sum()/tot):.0f}' for c in (31, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000)))
    for k, y in st.items():
        q = s.tr[k]; c = [] if q['kit'] or q['prog'] in (116, 47, 14, 113) else cents(y, q, s)
        # atraso do ataque: tempo ate 50% do pico da nota
        lag = []
        for t, d, _, v in sorted(q['n'])[:60]:
            a = int(s.sec(t) * SR); w = np.abs(y[a:a + int(.35 * SR)]).max(1); w = np.array([w[i:i + 220].max() for i in range(0, max(0, len(w) - 220), 220)])
            if len(w): lag.append((w > .5 * w.max()).argmax() * 5)
        o.append(f'{k:10s} pico {20*np.log10(np.abs(y).max()):5.1f}  ataque {np.median(lag):4.0f} ms  afin ' + (f'{np.median(c):+.0f} (max {max(c, key=abs):+.0f}, n={len(c)})' if c else '-') + '  partes ' + ' '.join(f'{rms(y[int(a*SR):int(b*SR)]):4.0f}' for a, b in ((0, 4), (4, 9), (9, 15), (15, 22), (22, 26))))
    print('\n'.join(o))
