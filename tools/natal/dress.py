"""Dresses Paina for winter: repaints her two skins (a/fig_hero.jpg, a/fig_hero_aim.jpg) with a berry-red knitted scarf, mittens and boots.
Every pixel of a skin is traced back to its place on the body (uvpos.py), so the knit runs straight round the neck whatever the skin's layout."""
import sys, pathlib
import numpy as np
from PIL import Image
from scipy.ndimage import grey_closing, grey_dilation, gaussian_filter
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import uvpos

A = pathlib.Path(__file__).resolve().parents[2] / 'a'
BERRY, CREAM = np.array([168, 26, 44.]), np.array([250, 232, 212.])
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def flake(x, y):
    """A knitted snowflake of radius 1: 1 on the yarn."""
    r, a = np.hypot(x, y), np.arctan2(y, x)
    k = np.abs((a / (np.pi / 3) + .5) % 1 - .5) * np.pi / 3
    u, v = r * np.cos(k), r * np.sin(k)
    arm = (v < .085) & (u < 1)
    twig = (np.abs(v - (u - .48) * .9) < .10) & (v < .36) & (u > .44)
    return (arm | twig).astype(float)


def sprig(x, y):
    """A little fir sprig, y up from -1 to 1."""
    stem = (np.abs(x) < .07) & (np.abs(y) < .95)
    q = (y + .8) % .5 - np.abs(x) * .8
    leaf = (np.abs(q - .0) < .13) & (np.abs(x) < .46 * (1.25 - .5 * (y + 1) / 2)) & (y > -.75) & (y < 1)
    return (stem | leaf).astype(float)


def knit(u, v, lum):
    """u: along the band in units of its height, v: 0 bottom to 1 top."""
    n = 1.02
    c = np.floor(u / n)
    x = (u / n - c - .5) * n
    odd = c % 2 == 1
    y = (v - .56)
    m = np.where(odd, flake(x / .31, y / .31), sprig(x / .30, y / .32))
    m = np.maximum(m, (np.abs(v - .13) < .035).astype(float))
    st = np.abs((u * 9) % 1 - .5) * 2  # stitches: small Vs in rows
    row = .5 + .5 * np.cos(2 * np.pi * (v * 11 + st * .55))
    shade = (.80 + .26 * row) * (.72 + .55 * lum)
    return (BERRY * (1 - m[..., None]) + CREAM * m[..., None]) * shade[..., None]


for f in ('hero', 'hero_aim'):
    o, names = uvpos.raster(f)
    S = 1024
    im = np.asarray(Image.open(A / f'fig_{f}.jpg').convert('RGB')).astype('f4')
    P = o[..., :3]
    w = {n: o[..., 6 + i] for i, n in enumerate(names)}
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    L = im.mean(-1) / 255
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    if f == 'hero_aim':  # only her head and two fists: the fists put on mittens
        red = ss(.4, .6, w['foreR'] + w['foreL'])
    else:
        # the ring of the scarf: orange cloth and its cream leaves, at the height of the neck
        cz = -.02
        rad = np.hypot(x, z - cz)
        orange = ss(.42, .56, (r - b) / np.maximum(r, 1)) * ss(.62, .50, g / np.maximum(r, 1)) * (y > .40) * (y < .66)
        rim = ss(.20, .34, (r - b) / np.maximum(r, 1)) * ss(.72, .60, L) * (y > .43) * (y < .575) * (rad > .125)
        orange = np.maximum(orange, rim) * ss(.6, .3, w['head'] + w['earR'] + w['earL'])
        ring = grey_closing(orange, size=(41, 41)) * (y > .43) * (y < .63)
        ring = np.maximum(ring, orange)
        ring = np.where((r - b) / np.maximum(r, 1) < .10, np.minimum(ring, orange + (g > 190) * ring * grey_dilation(orange, size=(15, 15))), ring)
        ring = gaussian_filter(np.clip(ring, 0, 1), .8)
        ys = y[(orange > .8)]
        lo, hi = np.percentile(ys, 2), np.percentile(ys, 98)
        H = hi - lo
        ang = np.arctan2(x, -(z - cz))
        per = 2 * np.pi * .175 / H
        k = np.round(per / 2.04) * 2.04
        lum = np.clip((L - .25) / .35, 0, 1) * .6 + .2
        cloth = knit((ang / (2 * np.pi) + .5) * k + .51, (y - lo) / H, gaussian_filter(np.where(orange > .5, lum, .5), 3))
        im = im * (1 - ring[..., None]) + cloth * ring[..., None]
        # mittens and boots, plain wool with the light and dark of the skin under them
        boot = ss(.088, .080, y) * ss(.0, .05, w['footR'] + w['footL'] + w['legR'] + w['legL'])
        mit = ss(.45, .62, w['handR'] + w['handL'] + w['gripR'] + w['gripL'])
        red = np.clip(np.maximum(boot, mit), 0, 1)
    l0 = gaussian_filter(L, 1.2)
    ribs = 1 + .10 * np.cos(2 * np.pi * (y * 95)) * np.cos(2 * np.pi * np.arctan2(x, z) * 12)
    wool = np.array([176, 30, 48.]) * ((.45 + .75 * np.clip(l0, .3, 1)) * ribs)[..., None]
    im = im * (1 - red[..., None]) + wool * red[..., None]
    Image.fromarray(np.clip(im, 0, 255).astype('u1')).save(A / f'fig_{f}_natal.jpg', quality=90, subsampling=0)
