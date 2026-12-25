"""The loading picture, set moving by a light wind: a seamless loop made by bending the drawing itself.

    python3 tools/loading/loop.py p|l picture.png out.mp4 [still.jpg]    p: upright, l: wide
"""
import subprocess, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

FPS, SEC = 24, 5
# places are pixels of the drawing. hang: pivot, reach of the ellipse that moves (centre, radii), sway in pixels, phase. Whatever is far from the pivot moves most
SET = {
    'p': dict(scarf=dict(at=(322, 1034), box=(178, 1040, 150, 108), amp=15), hang=[((520, 862), (566, 912, 58, 78), 7, .3), ((330, 860), (250, 912, 88, 108), 6, .9)],
              eyes=[(402, 912), (495, 900)], body=(400, 1090, 150, 200), head=(410, 890, 150, 180), water=(760, 985, 190, 95), low=(1080, 1536), top=230, fore=1290),
    'l': dict(scarf=dict(at=(1112, 480), box=(982, 505, 140, 98), amp=14), hang=[((1268, 330), (1318, 390, 62, 82), 7, .3), ((1098, 340), (1062, 390, 46, 66), 6, .9)],
              eyes=[(1123, 377), (1207, 378)], body=(1180, 570, 140, 130), head=(1180, 370, 130, 150), water=(640, 660, 330, 70), low=(600, 864), top=130, fore=700),
}


def main(kind, src, out, still=None):
    S = SET[kind]; im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32); H, W = im.shape[:2]; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); TAU = 2 * np.pi
    def oval(x, y, a, b, soft=.30): return np.clip((1 - np.hypot((X - x) / a, (Y - y) / b)) / soft, 0, 1) ** 1
    ease = lambda v: v * v * (3 - 2 * v)
    noise = lambda s, seed: (lambda n: n / np.abs(n).max())(gaussian_filter(np.random.default_rng(seed).standard_normal((H, W)).astype(np.float32), s, mode='wrap'))
    ph, tuft = noise(60, 1) * 5, noise(14, 2)
    who = np.maximum(ease(oval(*S['body'], .35)), ease(oval(*S['head'], .35))); sc = S['scarf']; scarf = ease(oval(*sc['box'])); who = np.maximum(who, scarf)
    low = ease(np.clip((Y - S['low'][0]) / 120, 0, 1)) * (1 - who); fore = ease(np.clip((Y - S['fore']) / 110, 0, 1)); top = ease(np.clip((S['top'] - Y) / (S['top'] * .5), 0, 1)); water = ease(oval(*S['water'], .5)) * (1 - who)
    mid = ease(np.clip((Y - S['low'][0] * .45) / 120, 0, 1)) * ease(np.clip((S['low'][0] - Y) / 160, 0, 1)) * (1 - who)
    far = np.hypot(X - sc['at'][0], Y - sc['at'][1]) / (2 * sc['box'][2]); tail = scarf * np.clip(far, 0, 1.1) ** 1.2
    hx, hy, ha, hb = S['head']; bob = ease(np.clip((S['body'][1] + S['body'][3] * .55 - Y) / (S['body'][3] * 1.3), 0, 1)) * np.maximum(ease(oval(hx, hy, ha * 1.35, hb * 1.3, .4)), ease(oval(*S['body'], .4)))
    near = np.zeros((H, W), bool); EY = np.zeros((H, W), np.float32)
    for ex, ey in S['eyes']: m = np.hypot((X - ex) / 15, (Y - ey) / 23) < 1; near |= m; EY[m] = ey
    lum = im.mean(-1); dark = gaussian_filter((near & (lum < 140)).astype(np.float32), 1.2); eye = np.clip(dark * 1.5, 0, 1) * near; keep = (gaussian_filter((lum < 170).astype(np.float32), 2.5) < .04).astype(np.float32)  # the eye by itself, and the skin that lies behind it
    soft = gaussian_filter(near.astype(np.float32), 1.5) * near
    skin = np.stack([gaussian_filter(im[..., c] * keep, 7) / np.maximum(gaussian_filter(keep, 7), 1e-3) for c in range(3)], -1)
    pipe = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=720:1280:flags=lanczos' if kind == 'p' else 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out], stdin=subprocess.PIPE); N = FPS * SEC; shots = []
    for f in range(N):
        t = f / N * TAU; gust = .75 + .25 * np.sin(t + .6)
        dx = low * (np.sin(2 * t + ph) * 2.6 + np.sin(3 * t + ph * 2 + tuft * 3) * 1.3) * gust * (1 - fore) + fore * (np.sin(t + ph) * 6 + np.sin(2 * t + ph) * 2.5) + top * (np.sin(t + ph * .6) * 4.5 + np.sin(2 * t + X * .01) * 1.6) + mid * np.sin(t + ph + X * .006) * 2.2
        dy = fore * np.sin(t + ph + 1) * 3.5 + top * np.sin(2 * t + ph * .6 + 1) * 2.4 + low * (1 - fore) * np.sin(2 * t + ph + 1) * .8
        dx += water * np.sin(4 * t + Y * .42 + X * .02) * 1.7; dy += water * np.sin(3 * t + X * .09) * .8
        wave = np.sin(2 * t + far * 5.2); dy += tail * (wave * sc['amp'] + np.sin(3 * t + far * 7) * 3.2); dx += tail * np.sin(2 * t + far * 5.2 + 1.3) * 4
        for (px, py), box, amp, q in S['hang']:
            m = ease(oval(*box, .55)); a = m * amp / box[3] * (np.sin(t + q) * .7 + np.sin(2 * t + q * 2) * .5); dx += -(Y - py) * a; dy += (X - px) * a
        br = np.sin(2 * t); dy += -bob * (1.6 + 1.6 * br); dx += bob * np.sin(t) * 1.6 * np.clip((S['body'][1] - Y) / 300, 0, 1)
        sx, sy = X - dx, Y - dy
        b = .88 * np.exp(-(((f / N - .62) * SEC) / .08) ** 2); src3 = im if b < .02 else np.where(soft[..., None] > 0, im * (1 - soft[..., None]) + soft[..., None] * (skin + map_coordinates(eye, [EY + (Y - EY) / (1 - b), X], order=1)[..., None] * (np.array([66, 38, 28], np.float32) - skin)), im)  # one blink in the loop
        g = np.stack([map_coordinates(src3[..., c], [sy, sx], order=1, mode='nearest') for c in range(3)], -1); g = np.clip(g, 0, 255).astype(np.uint8); pipe.stdin.write(g.tobytes())
        if still and f in (0, N // 6, N // 3, N // 2, int(N * .62), N * 5 // 6): shots.append(Image.fromarray(g).resize((W // 2, H // 2)))
    pipe.stdin.close(); pipe.wait()
    if still: s = Image.new('RGB', (W // 2 * 3, H)); [s.paste(q, (i % 3 * (W // 2), i // 3 * (H // 2))) for i, q in enumerate(shots)]; s.save(still, quality=90)


main(*sys.argv[1:])
