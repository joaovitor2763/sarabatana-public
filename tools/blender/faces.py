"""Cut Paina's expressions out of the drawings (tools/refs/hero_shut, _roar, _happy, _hurt) into a/face_hero.webp.

Each drawing is hero_front.png with only the face changed, so what differs from hero_front is the expression. The four faces
lie in a 2 x 2 sheet; the skin material in js/gfx.js lays one of them over the front of the head."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); X, Y, W, H = 330, 300, 344, 172  # the face in the drawing, in pixels
draw = lambda k: np.asarray(Image.open(os.path.join(ROOT, f'tools/refs/{k}.png')).convert('RGB')).astype(float)[Y:Y + H, X:X + W]
front = draw('hero_front'); sheet = Image.new('RGBA', (1024, 512))
for i, k in enumerate(('shut', 'roar', 'happy', 'hurt')):
    b = draw('hero_' + k); m = nd.binary_opening(np.abs(b - front).max(2) > 26); lab, n = nd.label(nd.binary_dilation(m, iterations=5)); keep = np.zeros_like(m)
    for j in range(1, n + 1):
        if ((lab == j) & m).sum() > 600: keep |= lab == j  # eyes and mouth, not specks
    a = nd.gaussian_filter(nd.binary_dilation(keep, iterations=2).astype(float), 2.2); a[-8:] = 0
    sheet.paste(Image.fromarray(np.dstack([b, a * 255]).astype(np.uint8)).resize((512, 256), Image.LANCZOS), (i % 2 * 512, i // 2 * 256))
sheet.save(os.path.join(ROOT, 'a/face_hero.webp'), quality=90, method=6)
