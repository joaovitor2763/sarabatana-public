"""Motor da trilha: notas -> MIDI -> fluidsynth (um arquivo por instrumento) -> mixagem.
Precisa de fluidsynth, ffmpeg, numpy, scipy, soundfile, mido e do SoundFont MuseScore General (MIT)."""
import os, subprocess, tempfile, zlib
from concurrent.futures import ThreadPoolExecutor
import numpy as np, soundfile as sf, mido
from scipy.signal import fftconvolve, butter, sosfilt
SR, SF2 = 44100, '/usr/share/sounds/sf2/MuseScore_General_Full.sf2'
TMP = tempfile.mkdtemp()
N = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)

def p(s):
    if not isinstance(s, str): return s
    return N[s[0]] + s.count('#') - s[1:].count('b') + 12 * (int(s[-1]) + 1)

class Song:
    def __init__(s, name, bpm, end, ritard=None, seed=1):
        s.name, s.bpm, s.end, s.rit, s.tr, s.rng = name, bpm, end, ritard, {}, np.random.default_rng(seed)
    def sec(s, b):
        t = b * 60 / s.bpm
        if s.rit and b > s.rit[0]: t += (min(b, s.rit[1]) - s.rit[0]) ** 2 * s.rit[2]
        return t
    def track(s, name, prog, lvl, pan=0, rev=.2, bank=0, hp=90, lp=None, hum=.006, kit=False, adv=0):
        s.tr[name] = dict(prog=prog, bank=bank, lvl=lvl, pan=pan, rev=rev, hp=hp, lp=lp, hum=hum, kit=kit, adv=adv, n=[], cc=[]); return name
    def n(s, tr, t, d, pitch, v=80):
        for q in (pitch if isinstance(pitch, (list, tuple)) else [pitch]): s.tr[tr]['n'].append((t, d, p(q), v))
    def line(s, tr, t, text, v=80, leg=.95, tr8=0, unit=1.):
        """'C5:1 A4:.5 -:1' = nota:duracao, '-' pausa, '!' acento"""
        for w in text.split():
            a, d = w.split(':'); acc = a.endswith('!'); a = a.rstrip('!'); d = float(d) * unit
            if a != '-': s.n(tr, t, d * leg, p(a) + 12 * tr8, v + (14 if acc else 0))
            t += d
        return t
    def swell(s, tr, *pts):
        for (a, x), (b, y) in zip(pts, pts[1:]):
            for k in range(17): s.tr[tr]['cc'].append((a + (b - a) * k / 16, x + (y - x) * k / 16))
    def _stem(s, name):
        q = s.tr[name]; rng = np.random.default_rng(zlib.crc32((s.name + name).encode())); ch = 9 if q['kit'] else 0; ev = []
        T = lambda t: max(0, t)
        for t, d, k, v in q['n']:
            a = T(s.sec(t) - q['adv'] + rng.normal(0, q['hum']) + .05); b = max(a + .03, s.sec(t + d) + .05); v = int(np.clip(v + rng.normal(0, 4), 1, 127))
            ev += [(a, 2, mido.Message('note_on', channel=ch, note=k, velocity=v)), (b, 1, mido.Message('note_off', channel=ch, note=k))]
        ev += [(s.sec(t) + .03, 0, mido.Message('control_change', channel=ch, control=11, value=int(np.clip(x, 0, 127)))) for t, x in q['cc']]
        mf = mido.MidiFile(ticks_per_beat=1000); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=1000000))
        if not q['kit']: tr.append(mido.Message('control_change', channel=ch, control=0, value=q['bank']))
        tr.append(mido.Message('program_change', channel=ch, program=q['prog'])); last = 0
        for t, _, m in sorted(ev, key=lambda e: e[:2]): k = round(t * 1000); tr.append(m.copy(time=k - last)); last = k
        tr.append(mido.MetaMessage('end_of_track', time=3000)); base = f'{TMP}/{s.name}_{name}'; mf.save(base + '.mid')
        subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '.4', '-r', str(SR), '-O', 'float', '-T', 'wav', '-F', base + '.wav', SF2, base + '.mid'], check=True, capture_output=True)
        x, _ = sf.read(base + '.wav', always_2d=True); x = x[int(.05 * SR):]
        L = int(s.end * SR); x = np.pad(x[:L], ((0, max(0, L - len(x))), (0, 0)))
        x = sosfilt(butter(2, q['hp'], 'high', fs=SR, output='sos'), x, axis=0)
        if q['lp']: x = sosfilt(butter(2, q['lp'], 'low', fs=SR, output='sos'), x, axis=0)
        # nivel: energia dos trechos mais cheios, com um filtro que imita o ouvido, vira o alvo em dB
        w = sosfilt(butter(1, 500, 'high', fs=SR, output='sos'), x, axis=0) + .5 * x
        e = np.array([np.mean(w[i:i + 8820] ** 2) for i in range(0, L - 8820, 4410)]); r = np.sqrt(np.mean(np.sort(e)[-max(6, len(e) // 6):]))
        assert r > 1e-6, f'{name} mudo'
        x *= 10 ** (q['lvl'] / 20) / r; a = (q['pan'] + 1) * np.pi / 4
        return x * [np.cos(a) * 1.414, np.sin(a) * 1.414]
    def render(s, out, lufs=-14, room=1.9, fade=1.2):
        with ThreadPoolExecutor(4) as ex: st = dict(zip(s.tr, ex.map(s._stem, s.tr)))
        dry = sum(st.values()); send = sum(x * s.tr[k]['rev'] for k, x in st.items()); L = len(dry)
        rng = np.random.default_rng(5); n = int(room * 1.3 * SR); t = np.arange(n) / SR
        ir = rng.normal(size=(n, 2)); lo = sosfilt(butter(1, 1800, 'low', fs=SR, output='sos'), ir, axis=0); m = np.exp(-t / .25)[:, None]
        ir = (ir * m * .5 + lo * (1 - m * .5)) * np.exp(-6.9 * t / room)[:, None]; ir = sosfilt(butter(2, 200, 'high', fs=SR, output='sos'), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0)); ir = np.vstack([np.zeros((int(.018 * SR), 2)), ir])
        wet = np.stack([fftconvolve(send[:, k], ir[:, k])[:L] for k in (0, 1)], 1); x = dry + wet * 1.6
        f = int(fade * SR); x[-f:] *= (np.cos(np.linspace(0, np.pi, f)) * .5 + .5)[:, None]
        x *= .25 / np.abs(x).max() ; raw = f'{TMP}/{s.name}_mix.wav'; sf.write(raw, x, SR, subtype='FLOAT')
        chain = 'acompressor=threshold=-26dB:ratio=2:attack=25:release=220:knee=6'
        def lu(f):
            r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', raw, '-af', f + ',ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
            return float(r.rsplit('I:', 1)[1].split()[0])
        g = 0
        for _ in range(4): g += lufs - lu(f'{chain},volume={g}dB,aresample=176400,alimiter=limit=.8:level=0:attack=4:release=80,aresample=44100')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'{chain},volume={g}dB,aresample=176400,alimiter=limit=.8:level=0:attack=4:release=80,aresample=44100', '-c:a', 'pcm_s24le', out], check=True)
        return st

def laco(s, out, lufs=-16, room=1.1, rate=None, mono=False, br='128k'):
    """Musica que repete sem emenda. O rabo do fim volta para o comeco, e o arquivo leva PAD segundos
    da propria volta antes e depois, para o atraso do mp3 nao abrir buraco: o jogo repete de PAD/2 a PAD/2+L."""
    PAD = .5; L = int(round(s.end * SR)); s.end += 4; s.render(f'{TMP}/{s.name}_solto.wav', room=room, fade=.5)
    x, _ = sf.read(f'{TMP}/{s.name}_mix.wav'); y = x[:L].copy(); y[:len(x) - L] += x[L:]
    sf.write(f'{TMP}/{s.name}_3x.wav', np.tile(y, (3, 1)), SR, subtype='FLOAT'); raw = f'{TMP}/{s.name}_3x.wav'; g = 0
    chain = lambda g: f'acompressor=threshold=-26dB:ratio=2:attack=25:release=220:knee=6,volume={g}dB,aresample=176400,alimiter=limit=.7:level=0:attack=4:release=80,aresample=44100'
    def lu(g):
        r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', raw, '-af', chain(g) + ',ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
        return float(r.rsplit('I:', 1)[1].split()[0])
    for _ in range(3): g += lufs - lu(g)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', chain(g), '-c:a', 'pcm_s24le', raw + '.wav'], check=True)
    z, _ = sf.read(raw + '.wav'); P = int(PAD * SR); z = z[L - P:2 * L + P]
    if mono: z = z.mean(1, keepdims=True)
    w = f'{TMP}/{s.name}_laco.wav'; sf.write(w, z, SR, subtype='PCM_24')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', br, out], check=True)
