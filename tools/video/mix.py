"""The film's sound: each shot's own game sound at its cut, under the score, with a few hits on the big flashes."""
import re, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
R = 48000; rd, score, out = sys.argv[1:4]
src = open('lettering.js').read(); CUT = [(n, float(a), float(b)) for n, a, b in re.findall(r"\['(\w+)',([\d.]+),([\d.]+)\]", src.split('END=')[0])]; END = 36
N = int(END * R); fx = np.zeros((N, 2)); G = dict(horde=1.0, siege=.85, last=.9)
for n, a, b in CUT:
    s = np.fromfile(f'{rd}/{n}/a.raw', '<i2').reshape(-1, 2) / 32768.; L = min(len(s), int((b - a + .35) * R), N - int(a * R)); s = s[:L].copy()
    f = int(.012 * R); s[:f] *= np.linspace(0, 1, f)[:, None]; t = min(L, int(.35 * R)); s[-t:] *= np.linspace(1, 0, t)[:, None] ** 2
    lv = np.sqrt((s ** 2).mean()) + 1e-6; s *= min(10 ** (-23 / 20) / lv, .8 / (abs(s).max() + 1e-6), 6)  # quiet shots come up, loud ones sit down
    print(n, 'rms %.1f peak %.2f' % (20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9), abs(s).max())); fx[int(a * R):int(a * R) + L] += s * G.get(n, 1)
rng = np.random.default_rng(3)
def hit(at, g, lo=48):  # a soft drum under a flash
    t = np.arange(int(.7 * R)) / R; y = np.sin(2 * np.pi * (lo * t + 26 * (1 - np.exp(-t * 26)) / 26 * 2)) * np.exp(-t * 6.5) + .25 * sosfilt(butter(2, 900, fs=R, output='sos'), rng.standard_normal(len(t))) * np.exp(-t * 16)
    i = int(at * R); y = y[:N - i]; fx[i:i + len(y)] += g * y[:, None]
def rise(at, d, g):  # air drawn in before a cut
    t = np.linspace(0, 1, int(d * R)); y = sosfilt(butter(2, [700, 5200], 'band', fs=R, output='sos'), rng.standard_normal(len(t))) * t ** 3; i = int((at - d) * R); fx[i:i + len(y)] += g * y[:, None]
for a, g in [(4.97, .5), (12.5, .35), (20, .45), (23, .5), (29, .6), (31.5, .5)]: hit(a, g)
for a, d, g in [(4.97, .45, .22), (29, .5, .28), (31.5, .4, .2)]: rise(a, d, g)
m, r = sf.read(score, always_2d=True); assert r == R; m = np.resize(m, (N, 2)) if len(m) < N else m[:N]
e = np.abs(fx).max(1); w = int(.12 * R); e = np.convolve(e, np.ones(w) / w, 'same'); duck = 1 - .32 * np.clip(e / .22, 0, 1)
y = m * duck[:, None] + fx * float(sys.argv[4] if len(sys.argv) > 4 else 1); y[-int(.25 * R):] *= np.linspace(1, 0, int(.25 * R))[:, None]
sf.write(out, y * .5, R, subtype='FLOAT')
