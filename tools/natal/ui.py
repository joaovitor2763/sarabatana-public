"""Christmas pictures of the menu, the HUD and the first-person hands. Drawings come from tools/refs/natal/ui; each is laid in the
box its everyday version fills, so nothing on the page moves. The hands keep their drawing: only the skin becomes red wool."""
import pathlib
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, binary_opening, gaussian_filter
from skimage.morphology import remove_small_holes, remove_small_objects
R = pathlib.Path(__file__).resolve().parents[2]
A, D = R / 'a', R / 'tools/refs/natal/ui'


# where each first-person drawing (at half size) shows a hand, and the round parts of the reed that must stay as they are
HANDS = {
    'fp_idle': ([[(268, 249), (270, 215), (293, 178), (330, 170), (364, 176), (380, 225), (380, 275), (346, 308), (338, 288), (320, 268), (295, 253)],
                 [(468, 297), (500, 280), (548, 286), (590, 330), (606, 380), (604, 414), (560, 412), (515, 428), (472, 455), (454, 488), (418, 465), (392, 410), (388, 360), (405, 332), (440, 335), (464, 372), (446, 330)]],
                [(500, 411, 35, 35), (460, 271, 36, 23)]),
    'fp_aim': ([[(298, 302), (300, 265), (323, 236), (350, 226), (382, 228), (374, 262), (360, 290), (350, 326), (335, 314), (315, 304)],
                [(400, 236), (420, 245), (422, 278), (410, 280)],
                [(316, 372), (326, 354), (348, 350), (368, 362), (366, 415), (342, 484), (326, 456), (310, 432), (309, 400)],
                [(382, 362), (410, 338), (458, 340), (494, 375), (510, 427), (484, 427), (456, 440), (430, 470), (425, 430), (405, 410), (380, 396)]],
               [(385, 466, 46, 46), (386, 331, 31, 22)]),
    'fp_load': ([[(455, 330), (480, 313), (530, 322), (566, 370), (570, 418), (530, 415), (490, 430), (455, 466), (428, 425), (420, 385), (430, 366), (458, 365)]],
                [(432, 346, 23, 25), (494, 294, 25, 21)]),
    'fp_dart': ([[(213, 402), (214, 365), (238, 313), (290, 283), (350, 295), (356, 370), (354, 405), (332, 412), (306, 448), (287, 425), (250, 405)]], []),
}


def box(im):
    return im.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox()


def save(im, name, q=88):
    im.save(A / f'{name}_natal.webp', quality=q, method=6)


for n in ('m_perks', 'm_icons', 'm_offer', 'm_nap', 'ui_face', 'm_board', 'm_ribbon', 'ui_logo'):
    old, new = Image.open(A / f'{n}.webp').convert('RGBA'), Image.open(D / f'{n}.png').convert('RGBA')
    b = box(old)
    new = new.crop(box(new)).resize((b[2] - b[0], b[3] - b[1]), Image.LANCZOS)
    out = Image.new('RGBA', old.size)
    out.paste(new, b[:2])
    save(out, n)
for n in ('load_p', 'load_l'):
    new = Image.open(D / f'{n}.png').convert('RGB')
    save(new.resize(Image.open(A / f'{n}.webp').size, Image.LANCZOS), n, 84)

# the three kinds of ammunition stand side by side on one drawing
sheet = Image.open(D / 'ammo.png').convert('RGBA')
al = np.asarray(sheet)[..., 3] > 40
cols = np.where(al.any(0))[0]
cuts = [cols[0]] + [int((cols[i] + cols[i + 1]) / 2) for i in np.argsort(np.diff(cols))[-2:][np.argsort(cols[np.argsort(np.diff(cols))[-2:]])]] + [cols[-1] + 1]
kinds = []
for i, n in enumerate(('ui_thorn', 'ui_frog', 'ui_fire')):
    c = sheet.crop((cuts[i], 0, cuts[i + 1], sheet.height))
    c = c.crop(box(c))
    kinds.append(c)
    s = 124 / max(c.size)
    c = c.resize((round(c.width * s), round(c.height * s)), Image.LANCZOS)
    o = Image.new('RGBA', (128, 128))
    o.paste(c, ((128 - c.width) // 2, (128 - c.height) // 2))
    save(o, n)

for n in ('fp_idle', 'fp_aim', 'fp_load', 'fp_dart'):
    im = np.asarray(Image.open(A / f'{n}.webp').convert('RGBA')).astype('f4')
    r, g, b, a = [im[..., i] for i in range(4)]
    # skin is pink: redder than the cream sleeve, less yellow than the reed. Only looked for where the drawing has a hand
    R_, G_, B_ = [gaussian_filter(im[..., i] * (a > 20), 1.2) + 1 for i in range(3)]
    where = Image.new('L', (768, 512))
    pen = ImageDraw.Draw(where)
    for poly in HANDS[n][0]:
        pen.polygon(poly, fill=255)
    for cx, cy, rx, ry in HANDS[n][1]:
        pen.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=0)
    where = np.asarray(where.resize((im.shape[1], im.shape[0]))) > 128
    skin = where & ((G_ - B_) / R_ < .30) & ((R_ - G_) / R_ < .66) & (a > 8)
    skin = remove_small_objects(remove_small_holes(binary_opening(skin, iterations=2), 3000), 1500)
    k = np.clip(gaussian_filter(binary_dilation(skin, iterations=2).astype('f4'), 1.5), 0, 1)
    l = (.3 * r + .59 * g + .11 * b) / 175
    y, x = np.mgrid[:im.shape[0], :im.shape[1]]
    rib = 1 + .055 * np.sin(x * .62 + np.sin(y * .62) * 1.3) * np.sin(y * .31)
    red = np.stack([188 * l ** 1.15, 34 * l ** 1.6, 50 * l ** 1.5], -1) * rib[..., None] + 10
    im[..., :3] = im[..., :3] * (1 - k[..., None]) + red * k[..., None]
    out = Image.fromarray(np.clip(im, 0, 255).astype('u1'))
    if n == 'fp_dart':  # the dart in her fingers is a snowball
        m = np.asarray(out).copy()
        dark = (x > 742) & (y < 760) & (m[..., 0] < 215)
        m[(x > 758) & (y > 600) & (y < 730)] = 0
        out = Image.fromarray(m)
        s = 178 / max(kinds[0].size)
        ball = kinds[0].resize((round(kinds[0].width * s), round(kinds[0].height * s)), Image.LANCZOS)
        out.alpha_composite(ball, (690 - ball.width // 2, 664 - ball.height // 2))
    save(out, n, 90)


# the two leaders as round badges, for their health bar, the map and the arrow that points to them
for n, (x, y, r), (c0, c1) in (('krampus', (512, 196, 196), ((214, 96, 70), (92, 26, 34))), ('breu', (512, 182, 180), ((150, 122, 206), (52, 36, 92)))):
    s = 224
    yy, xx = np.mgrid[:s * 2, :s * 2] / (s * 2.)
    t = np.clip(np.hypot(xx - .5, yy - .35) / .65, 0, 1)[..., None]
    pic = Image.fromarray((np.array(c0) * (1 - t) + np.array(c1) * t).astype(np.uint8)).convert('RGBA')
    a = Image.open(R / f'tools/refs/{n}.png').convert('RGBA')
    m = np.asarray(a).copy()
    m[..., 3] = np.clip((m[..., 3].astype(float) - 150) * 2.5, 0, 255)  # the figure without the glow round it
    face = Image.fromarray(m).crop((x - r, y - r, x + r, y + r)).resize((s * 2 - 44,) * 2, Image.LANCZOS)
    pic.alpha_composite(face, (22, 26))
    d = ImageDraw.Draw(pic)
    d.ellipse((14, 14, s * 2 - 14, s * 2 - 14), outline=(255, 244, 221), width=20)
    d.ellipse((4, 4, s * 2 - 4, s * 2 - 4), outline=(62, 36, 22), width=11)
    k = Image.new('L', pic.size)
    ImageDraw.Draw(k).ellipse((4, 4, s * 2 - 4, s * 2 - 4), fill=255)
    pic.putalpha(k)
    pic.resize((s, s), Image.LANCZOS).save(A / f'ui_{n}.webp', quality=90, method=6)
