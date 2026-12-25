"""The arms of the first person come straight from drawings (tools/refs/fp/*.png, 1536x1024, clear background).
Cleans their edges, spreads the colours a little past them so that no dark seam shows when they are scaled, and splits the reloading one in two layers.
python3 tools/fp_layers.py"""
from PIL import Image, ImageFilter
import numpy as np
OUT = {}
def spread(im):
    a = np.asarray(im).copy(); al = a[..., 3]; al[al < 10] = 0; rgb = Image.fromarray(a[..., :3]); hole = al < 200
    w = Image.fromarray(np.where(hole, 0, 255).astype('uint8')); base = Image.composite(rgb, Image.new('RGB', im.size), w)
    out = np.asarray(rgb).astype('float32').copy(); left = al < 60
    for r in (3, 8, 24, 80):
        b = np.asarray(base.filter(ImageFilter.GaussianBlur(r))).astype('float32'); m = np.asarray(w.filter(ImageFilter.GaussianBlur(r))).astype('float32') / 255
        ok = left & (m > .03); out[ok] = b[ok] / m[ok][:, None]; left &= ~ok
    out[left] = (240, 215, 200); return Image.fromarray(np.dstack([out.clip(0, 255).astype('uint8'), al]))
def save(im, n): spread(im).save(f'a/fp_{n}.webp', quality=88, alpha_quality=90, method=6, exact=True)
for n in ('idle', 'aim'): save(Image.open(f'tools/refs/fp/{n}.png').convert('RGBA'), n)
im = np.asarray(Image.open('tools/refs/fp/reload.png').convert('RGBA')); X = np.arange(1536)[None, :]; Y = np.arange(1024)[:, None]
cut = np.where(Y < 760, 821, np.where(Y < 830, 760, 750))  # between the dart and the mouth of the reed, then between the sleeves
L = im.copy(); L[..., 3] = np.where((X < cut) & (Y > 440), L[..., 3], 0); R = im.copy(); R[..., 3] = np.where(X >= cut, R[..., 3], 0)
save(Image.fromarray(L), 'dart'); save(Image.fromarray(R), 'load')
